"""Is the range beside each figure ("Give or take: 11 to 14") the right one?

It is Wilson's 95% range: it is right if everybody's answer falls like a coin of its own, with the same chance in every
hospital and every year. This looks at both:
1. People of one hospital are alike. How much wider is the range when whole hospitals are the unit?
2. Figures move from one year to the next. How often did the figure of 2024/25 fall inside the range counted from the two
   years before? Once for each group, as the project counts it, and once for each visitor: most visitors are in the big
   groups, where the range is narrowest.
"""

from math import erf, sqrt

import numpy as np

from records import GOALS, NONE, YEARS, Question, save, told, wilson


def hospital_factor(q, group):
    """How many times wider the range gets when hospitals and not people are drawn (cluster-robust, by provider code)."""
    _, place = np.unique(q.people["code"][group], return_inverse=True)
    y = q.can[group].astype(float)
    p, n, many = y.mean(), len(y), place.max() + 1
    if p in (0, 1) or many < 2:
        return 1.0
    rest = np.bincount(place, weights=y - p)
    return float(np.sqrt(many / (many - 1) * (rest ** 2).sum() / (n * p * (1 - p))))


def normal(x):
    return (1 + erf(x / sqrt(2))) / 2


def page_groups(q, learn):
    """Every different figure that the page can show for this goal, with the people who are shown it."""
    given = np.array([q.about(trait) for trait in q.traits])[:, q.used]
    kinds, kind = np.unique(given, axis=1, return_inverse=True)
    kind = kind.reshape(-1)
    place = np.flatnonzero(q.used)
    groups = {}
    for k in range(kinds.shape[1]):
        steps = [(t, v) for t, v in zip(q.traits, kinds[:, k]) if v != NONE]
        _, _, used = told(q, kinds[:, k], learn)
        groups.setdefault(tuple(steps[:used]), []).append(place[kind == k])
    return {key: np.concatenate(who) for key, who in groups.items()}


out = {}

# The example
q = Question("knee-kneel")
example = q.like(now=0, disability=1, sex=2)
n, can, _ = q.count(example)
p, factor = can / n, hospital_factor(q, example)
low, high = wilson(can, n)
wide = wilson(can / factor ** 2, n / factor ** 2)
years = [(lambda c: 100 * c[1] / c[0])(q.count(example & (q.people["file"] == y))) for y in YEARS]
out["the example"] = {"of 100": 100 * p, "range, as on the page": [100 * low, 100 * high],
                      "times wider with hospitals as the unit": factor,
                      "range with hospitals as the unit": [100 * wide[0], 100 * wide[1]], "of 100 in each year": years}

# Every figure the page can show: how much wider with hospitals as the unit
factors, visitors, sizes = [], [], []
for name in GOALS:
    q = Question(name)
    everybody = np.ones(len(q.used), dtype=bool)
    for key, who in page_groups(q, everybody).items():
        group = q.like(**dict(key))
        factors.append(hospital_factor(q, group))
        visitors.append(len(who))
        sizes.append(int(group.sum()))
factors, visitors, sizes = map(np.array, (factors, visitors, sizes))
order = np.argsort(factors)
half = np.searchsorted(np.cumsum(visitors[order]), visitors.sum() / 2)
out["hospitals as the unit"] = {
    "figures the page can show": len(factors), "median, each figure once": float(np.median(factors)),
    "median, each visitor once": float(factors[order][half]),
    "by size of group": {f"{a:,} to {b:,}": float(np.average(factors[(sizes >= a) & (sizes < b)],
                                                          weights=visitors[(sizes >= a) & (sizes < b)]))
                         for a, b in ((100, 300), (300, 1000), (1000, 3000), (3000, 10 ** 5))}}

# From one year to the next
def pair(learned, year):
    """For every figure the page would have shown from the years `learned`: did the figure of `year` fall inside?"""
    held = []
    for name in GOALS:
        q = Question(name)
        learn, new = np.isin(q.people["file"], learned), q.people["file"] == year
        for key, who in page_groups(q, learn).items():
            group = q.like(**dict(key))
            n1, c1, _ = q.count(group & learn)
            n2, c2, _ = q.count(group & new)
            if n2 < 30 or n1 < 100:
                continue
            p1, p2 = c1 / n1, c2 / n2
            low, high = wilson(c1, n1)
            # What chance alone does: the new year has an error of its own, and the range only covers the old one
            spread = np.sqrt(max(p1 * (1 - p1), 1e-9) * (1 / n1 + 1 / n2))
            down, up = np.floor(100 * low) / 100, np.ceil(100 * high) / 100
            row = {"knee": name.startswith("knee"), "people": n1, "visitors": int(new[who].sum()), "gap": 100 * (p2 - p1),
                   "spread": 100 * spread, "new": n2}
            for title, (a, b) in {"exact": (low, high), "as printed": (down, up), "a point more": (down - 0.01, up + 0.01),
                                  "two points more": (down - 0.02, up + 0.02)}.items():
                row[title] = a <= p2 <= b
                row[title + ", chance"] = normal((b - p1) / spread) - normal((a - p1) / spread)
            held.append(row)
    return {key: np.array([row[key] for row in held]) for key in held[0]}


def summary(h, which):
    w = h["visitors"][which]
    order = np.argsort(abs(h["gap"][which]))
    typical = abs(h["gap"][which])[order][np.searchsorted(np.cumsum(w[order]), w.sum() / 2)]
    return {"figures": int(which.sum()), "visitors": int(w.sum()), "typical move, points": float(typical),
            **{title: {"held for, of 100 visitors": 100 * float(np.average(h[title][which], weights=w)),
                       "chance alone": 100 * float(np.average(h[title + ", chance"][which], weights=w)),
                       "held for, of 100 figures": 100 * float(h[title][which].mean())}
               for title in ("exact", "as printed", "a point more", "two points more")}}


for title, learned, year in (("2023/24 inside the range from 2022/23", ["2223"], "2324"),
                             ("2024/25 inside the range from both years before", ["2223", "2324"], "2425")):
    h = pair(learned, year)
    everything = np.ones(len(h["people"]), dtype=bool)
    big = (h["people"] >= 1000) & (h["new"] >= 500)
    extra = np.average(h["gap"][big] ** 2 - h["spread"][big] ** 2, weights=h["visitors"][big])
    out[title] = {"all": summary(h, everything), "knee": summary(h, h["knee"]), "hip": summary(h, ~h["knee"]),
                  "groups under 1,000": summary(h, h["people"] < 1000), "groups of 3,000 or more": summary(h, h["people"] >= 3000),
                  "movement beyond chance, points (standard deviation)": float(np.sqrt(max(extra, 0)))}

save("ranges", out)

if __name__ == "__main__":
    e = out["the example"]
    print("the example:", {k: np.round(v, 2).tolist() for k, v in e.items()})
    print("hospitals as the unit:", {k: v if isinstance(v, int) else np.round(v, 2) if not isinstance(v, dict) else
                                     {a: round(b, 2) for a, b in v.items()} for k, v in out["hospitals as the unit"].items()})
    for title in list(out)[2:]:
        print(title, "| movement beyond chance", round(out[title]["movement beyond chance, points (standard deviation)"], 2))
        for part, r in out[title].items():
            if isinstance(r, dict):
                print(f"  {part:26} {r['visitors']:7,} visitors, moved {r['typical move, points']:.1f} |", " | ".join(
                    f"{t}: {r[t]['held for, of 100 visitors']:.0f} (chance {r[t]['chance alone']:.0f})"
                    for t in ("exact", "as printed", "a point more", "two points more")))
