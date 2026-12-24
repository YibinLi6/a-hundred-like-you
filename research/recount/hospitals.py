"""What a hospital's own desk says ("28 of 100 here, 26 to 31 usual for people who started out alike"), counted again
for all 256 of them, and whether chance is all that such a range leaves out.

What is usual: every patient of the hospital gets the figure that the page would show them, counted from everybody
across England, and the average of these is usual. The limits are the ends of a binomial with that chance and as many
people as answered there. The build puts the desks' files into dist/, so `npm run build` has to run first for step 1.

1. Does every desk show what we count?
2. How many figures should chance alone put outside the limits, and how many are?
3. How far apart are hospitals once chance is taken out, and what would a list of them be worth?
4. "People who started out alike" are alike in three answers. What if they are alike in everything on the first form?
5. Does a hospital that stood out in the first two years stand out on the same side in the third?
"""

import json
import sys
from collections import Counter
from math import floor, lgamma, log

import numpy as np

from records import CONDITIONS, EQ5D, GOALS, NONE, OXFORD, QUESTIONS, ROOT, Question, save, told_everyone

FACT = np.array([lgamma(k + 1) for k in range(20000)])


def nearest(share):
    return floor(100 * share + 0.5)


def shown(hits, n):
    """The desks say 0 for "under 1 of 100", and only then."""
    return np.where(100 * hits < n, 0, np.floor(100 * hits / n + 0.5)).astype(int)


def chances(n, p):
    k = np.arange(n + 1)
    return np.exp(FACT[n] - FACT[k] - FACT[n - k] + k * log(p) + (n - k) * log(1 - p))


def limits(chance, level):
    below, n = np.cumsum(chance), len(chance) - 1
    tail = (1 - level) / 2
    return nearest(np.searchsorted(below, tail) / n), nearest(np.searchsorted(below, 1 - tail) / n)


PLACES = ["inside", "outside", "far"]


def place(number, narrow, wide):
    """Where a printed number stands: the pages compare whole numbers. 0 inside, 1 outside, 2 far outside."""
    return np.where((narrow[0] <= number) & (number <= narrow[1]), 0, np.where((wide[0] <= number) & (number <= wide[1]), 1, 2))


def label(hits, people, p):
    """The place of one hospital's figure, its two limits, and how often chance alone does each of the three."""
    likely = chances(people, p)
    narrow, wide = limits(likely, 0.95), limits(likely, 0.998)
    alone = np.bincount(place(shown(np.arange(people + 1), people), narrow, wide), weights=likely, minlength=3)
    return PLACES[int(place(shown(hits, people), narrow, wide))], narrow, alone


def expected(q, years=None):
    """What the page would show each person."""
    learn = np.ones(len(q.used), dtype=bool) if years is None else np.isin(q.people["file"], years)
    share = np.full(len(q.used), np.nan)
    who = np.flatnonzero(q.used)
    share[who] = told_everyone(q, who, learn) if q.traits else (q.used & learn & q.can).sum() / (q.used & learn).sum()
    return share


def everything_on_the_form(q):
    """All answers from before the operation, with age and sex, each answer a column of its own."""
    p = q.people
    asked = [p["before " + item] for item in OXFORD[q.joint] + EQ5D +
             ["Disability", "Living Arrangements", "Assisted", "Symptom Period", "Previous Surgery"]]
    asked += [p[item] for item in CONDITIONS + ["Arthritis"]] + [p["sex"], np.unique(p["age"], return_inverse=True)[1]]
    columns = [np.ones(len(p["sex"]))]
    for answers in asked:
        columns += [(answers == a).astype(float) for a in np.unique(answers)[1:]]
    return np.array(columns).T


def logistic(x, y, rounds=6, hold=3.0):
    """Logistic regression with a small penalty, by Newton's method."""
    weights = np.zeros(x.shape[1])
    weights[0] = np.log(y.mean() / (1 - y.mean()))
    penalty = np.full(x.shape[1], hold)
    penalty[0] = 0
    for _ in range(rounds):
        p = 1 / (1 + np.exp(-x @ weights))
        slope = x.T @ (y - p) - penalty * weights
        weights += np.linalg.solve((x * (p * (1 - p))[:, None]).T @ x + np.diag(penalty), slope)
    return weights


def by_hospital(q, share, among):
    """For each hospital: people, how many could, what is usual, and what chance does to the share."""
    codes, at = np.unique(q.people["code"], return_inverse=True)
    use = q.used & among
    n, can, usual, chance = (np.bincount(at[use], weights=w, minlength=len(codes))
                             for w in (np.ones(use.sum()), q.can[use], share[use], share[use] * (1 - share[use])))
    keep = n >= 30
    n, can = n[keep].astype(int), can[keep].astype(int)
    return codes[keep], n, can, usual[keep] / n, chance[keep] / n ** 2


def true_spread(gap, chance):
    """How far hospitals are apart beyond chance: the estimate of Paule and Mandel, by halving."""
    low, high = 0.0, 0.25
    for _ in range(60):
        middle = (low + high) / 2
        w = 1 / (chance + middle)
        centre = (w * gap).sum() / w.sum()
        low, high = (middle, high) if (w * (gap - centre) ** 2).sum() > len(gap) - 1 else (low, middle)
    return np.sqrt(low)


desks = {}
for path in (ROOT / "dist" / "local").glob("desks-*/*/own.json"):
    own = json.loads(path.read_text(encoding="utf-8"))
    desks[own["code"]] = own["figures"], json.loads((path.parent / "usual.json").read_text(encoding="utf-8"))["figures"]

if not desks:
    sys.exit("Run `npm run build` first. This script holds the pages of the 256 hospitals against the files.")

draw = np.random.default_rng(20261224)
same, differ, found, by_chance, spread, full = Counter(), [], Counter(), np.zeros(3), {}, Counter()
wigan, far_at, far_about, again, moved = {}, Counter(), Counter(), Counter(), []
for name in QUESTIONS:
    q = Question(name)
    everybody = np.ones(len(q.used), dtype=bool)
    share = expected(q)
    codes, n, can, usual, chance = by_hospital(q, share, everybody)
    labels = []
    for code, people, hits, p in zip(codes, n, can, usual):
        stands, narrow, alone = label(hits, people, p)
        ours = (int(shown(hits, people)), nearest(p), *narrow, stands)
        labels.append(stands)
        found[stands] += 1
        by_chance += alone
        if stands == "far":
            far_at[str(code)] += 1
            far_about["a goal" if name in GOALS else "a problem or a verdict"] += 1
        if code == "RRF":
            wigan[name] = dict(zip(("of 100", "usual", "low", "high", "where"), ours), people=int(people))
        if code in desks and name in desks[code][1]:
            own, beside = desks[code][0][name], desks[code][1][name]
            theirs = (own["of100"], beside["usual"], beside["low"], beside["high"], beside["where"])
            same["figures"] += 1
            for title, a, b in zip(("the hospital's figure", "what is usual", "lower limit", "upper limit", "where it stands"), ours, theirs):
                same[title] += a == b
                same[title + ", at most 1 apart"] += a == b or (title != "where it stands" and abs(a - b) == 1)
    if name not in GOALS:
        continue

    gap = can / n - usual
    tau = true_spread(gap, chance)
    spread[name] = {"hospitals": len(n), "apart beyond chance, points": 100 * tau,
                    "chance at a typical hospital, points": 100 * float(np.median(np.sqrt(chance))),
                    "of 100 parts of the differences, chance": 100 * float(1 - tau ** 2 / np.mean(gap ** 2)),
                    "apart by where people start, points": 100 * float(share[q.used].std())}
    # How sure is a hospital's place in a list? Draw every true gap many times, given what we saw
    trust = tau ** 2 / (tau ** 2 + chance)
    drawn = trust * gap + np.sqrt(trust * chance) * draw.standard_normal((2000, len(n)))
    places = drawn.argsort(1).argsort(1) * 100 / (len(n) - 1)
    low, high = np.quantile(places, [0.025, 0.975], axis=0)
    spread[name]["places a typical hospital could stand on, of 100"] = float(np.median(high - low))

    # Alike in everything on the first form, in age and in sex
    x = everything_on_the_form(q)
    weights = logistic(x[q.used], q.can[q.used].astype(float))
    alike = 1 / (1 + np.exp(-x @ weights))
    usual_full = by_hospital(q, alike, everybody)[3]
    for people, hits, p, before in zip(n, can, usual_full, labels):
        full[before, label(hits, people, p)[0]] += 1
    moved += list(100 * abs(usual_full - usual))

    # The first two years, then the third
    years = q.people["file"]
    third = {code: hits / people - p for code, people, hits, p in zip(*by_hospital(q, share, years == "2425")[:4])}
    for code, people, hits, p in zip(*by_hospital(q, share, years != "2425")[:4]):
        if code in third:
            stood = label(hits, people, p)[0]
            again[stood, "same side"] += np.sign(hits / people - p) == np.sign(third[code])
            again[stood, "all"] += 1

kneel = Question("knee-kneel")
like_the_example = kneel.like(now=0, disability=1, sex=2) & (kneel.people["code"] == "RRF")
out = {
    "desks": len(desks), "the same as on the desks": dict(same), "Wigan": wigan,
    "people like the example at Wigan, and how many could kneel": [int(like_the_example.sum()), int((like_the_example & kneel.can).sum())],
    "figures": sum(found.values()),
    "found, of 100 figures": {t: 100 * found[t] / sum(found.values()) for t in PLACES},
    "chance alone, of 100 figures": {t: 100 * float(v) / sum(found.values()) for t, v in zip(PLACES, by_chance)},
    "hospitals with a figure that is far outside": len(far_at), "far outside, about what": dict(far_about),
    "a typical goal": {k: float(np.median([row[k] for row in spread.values()])) for k in spread["knee-kneel"]}, "goals": spread,
    "goals only: alike in three answers, then in the whole first form, age and sex": {f"{a}, then {b}": full[a, b] for a in PLACES for b in PLACES},
    "what is usual then moves by, points": {"typical": float(np.median(moved)), "one in ten by more than": float(np.quantile(moved, 0.9))},
    "from the first two years to the third, on the same side of usual, of 100": {t: 100 * again[t, "same side"] / again[t, "all"] for t in PLACES},
    "how many were followed": {t: again[t, "all"] for t in PLACES},
}
save("hospitals", out)

if __name__ == "__main__":
    for key, value in out.items():
        if key not in ("Wigan", "goals"):
            print(f"{key}: {json.dumps(value, default=lambda x: x.item())}")
    print("Wigan:", {k: v for k, v in wigan.items() if k in ("knee-kneel", "knee-pain", "knee-urine", "hip-pain")})
