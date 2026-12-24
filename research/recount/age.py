"""The page does not ask for age, "because it changes little here". Does it?

NHS England gives age in bands of ten years, and blanks it out for one person in eight. We put the people of each figure
that the page can show into four groups by age, and look at how far the figure for their own age is from the one shown.
"every group at each age" has the counts themselves, so that a test can hold the page's own against them.
"""

import json
from itertools import product

import numpy as np

from records import GOALS, NONE, QUESTIONS, Question, page_groups, save, told, wilson

AGES = {"under 60": ["20 to 29", "30 to 39", "40 to 49", "50 to 59"], "60 to 69": ["60 to 69"], "70 to 79": ["70 to 79"],
        "80 or over": ["80 to 89", "90 to 120"]}


def age_of(p):
    """0 to 3 for the four groups, -1 where the file does not say."""
    return np.select([np.isin(p["age"], bands) for bands in AGES.values()], range(4), NONE)


def by_age(q, group):
    age, rows = age_of(q.people), {}
    for k, title in enumerate(AGES):
        n, can, _ = q.count(group & (age == k))
        low, high = wilson(can, n)
        rows[title] = {"people": n, "of 100": 100 * can / n, "range": [100 * low, 100 * high]}
    return rows


# The names that the catalogue gives to the answers. "any" is somebody who skipped the question.
ANSWERS = {"now": {answer: str(answer) for answer in range(5)}, "sex": {2: "woman", 1: "man"}, "conditions": {0: "0", 1: "1", 2: "2+"},
           **{trait: {1: "yes", 2: "no"} for trait in ("disability", "anxious", "long")}}


def every_group(q):
    """Each group a visitor can land in, whatever they tap or skip: { "0 yes woman": [[people, how many could], ...] }, for the
    four ages. None for fewer than 100 people. A group with nobody but these is left out."""
    age, found = age_of(q.people), {}
    for tapped in product(*({**ANSWERS[trait], NONE: "any"}.items() for trait in q.traits)):
        group = q.like(**{trait: value for trait, (value, _) in zip(q.traits, tapped) if value != NONE})
        counts = [q.count(group & (age == k))[:2] for k in range(len(AGES))]
        if max(people for people, _ in counts) >= 100:
            found[" ".join(name for _, name in tapped) or "any"] = [list(count) if count[0] >= 100 else None for count in counts]
    return found


out = {"age not given, of 100": {}}
kneel, night = Question("knee-kneel"), Question("knee-night")
out["the example"] = by_age(kneel, kneel.like(now=0, disability=1, sex=2))
out["the example's sleep"] = by_age(night, night.like(now=0, disability=1))
for q in (kneel, Question("hip-shop")):
    out["age not given, of 100"][q.joint] = 100 * float((age_of(q.people) == NONE).mean())

# Every figure that the page can show: how far is the one for the visitor's own age group?
cells, goals, room = [], {}, {"all four ages": 0, "their own age": 0, "visitors": 0}
for name in GOALS:
    q = Question(name)
    age, everybody = age_of(q.people), np.ones(len(q.used), dtype=bool)
    early, late = q.people["file"] != "2425", q.people["file"] == "2425"
    moved = np.full(len(q.used), np.nan)
    for key, who in page_groups(q, everybody).items():
        group = q.like(**dict(key))
        shown = q.can[group].mean()
        moved[who] = q.can[who] - shown
        shown_early = q.can[group & early].mean()
        sizes = np.array([(group & (age == k)).sum() for k in range(4)])
        room["visitors"] += int((age[who] != NONE).sum())
        room["all four ages"] += int((age[who] != NONE).sum()) if sizes.min() >= 100 else 0
        room["their own age"] += sum(int((age[who] == k).sum()) for k in range(4) if sizes[k] >= 100)
        for k in range(4):
            own, visitors = group & (age == k), int((age[who] == k).sum())
            if own.sum() < 100 or not visitors:
                continue
            row = [name, k, visitors, int(own.sum()), 100 * (q.can[own].mean() - shown)]
            # Found in the first two years, looked for in the third
            a, b = own & early, own & late
            row += [100 * (q.can[a].mean() - shown_early), 100 * (q.can[b].mean() - q.can[group & late].mean()), int(b.sum())] if a.sum() >= 100 and b.sum() >= 30 else [np.nan] * 3
            cells.append(row)
    goals[name] = {title: 100 * float(np.nanmean(moved[(age == k) & q.used])) for k, title in enumerate(AGES)}
name, k, visitors, people, gap, before, after, _ = (np.array(column) for column in zip(*cells))
out["visitors whose own age group is in the count"] = int(visitors.sum())
out["the figure for their own age is so far from the one shown, of 100 visitors"] = {
    f"{points} points or more": 100 * float(visitors[abs(gap) >= points].sum() / visitors.sum()) for points in (3, 5, 10)}
found = ~np.isnan(before) & (abs(before) >= 5)
out["5 points or more in the first two years"] = {
    "of 100 visitors": 100 * float(visitors[found].sum() / visitors[~np.isnan(before)].sum()), "gap then": float(np.average(abs(before[found]), weights=visitors[found])),
    "gap in the third year, same direction": float(np.average((np.sign(before) * after)[found], weights=visitors[found]))}
out["next to what the page shows, points"] = goals
# If the four ages stood below the figure, each only with 100 people or more
out["of 100 visitors, how many would find"] = {title: 100 * room[title] / room["visitors"] for title in ("all four ages", "their own age")}

# People of 80 or over who can't do their shopping now
shop = Question("hip-shop")
out["hip-shop, cannot now"] = {"the page's figures": {}, "80 or over": {}}
old, cannot = age_of(shop.people) == 3, shop.used & (shop.now == 0)
shares = np.full(len(shop.used), np.nan)
for key, who in page_groups(shop, np.ones(len(shop.used), dtype=bool)).items():
    shares[who] = shop.can[shop.like(**dict(key))].mean()
out["hip-shop, cannot now"] = {"people of 80 or over": int((cannot & old).sum()), "the page shows them, on average": 100 * float(shares[cannot & old].mean()),
                               "it was": 100 * float(shop.can[cannot & old].mean())}


# What asking would add: told from the two years before, how much closer to what people of 2024/25 reported?
def skill(q, traits, values):
    """Brier's score next to telling everyone the average of the years before."""
    learn, new = q.used & (q.people["file"] != "2425"), q.used & (q.people["file"] == "2425")
    given = np.array([values(t) for t in traits])
    kinds, kind = np.unique(given[:, new], axis=1, return_inverse=True)
    shares = []
    for column in kinds.T:
        group = learn
        for value, answers in zip(column, given):
            if value == NONE:
                continue
            narrower = group & (answers == value)
            if narrower.sum() < 100:
                break
            group = narrower
        shares.append(q.can[group].mean())
    error = ((np.array(shares)[kind.reshape(-1)] - q.can[new]) ** 2).mean()
    return 100 * (1 - error / ((q.can[learn].mean() - q.can[new]) ** 2).mean())


adds = {}
for goal in GOALS:
    q = Question(goal)
    age = age_of(q.people)
    values = lambda trait: age if trait == "age" else q.about(trait)
    without = skill(q, q.traits, values)
    adds[goal] = {"now": without, "age last": skill(q, q.traits + ["age"], values), "age second": skill(q, q.traits[:1] + ["age"] + q.traits[1:], values)}
out["skill on 2024/25"] = {title: float(np.median([row[title] for row in adds.values()])) for title in ("now", "age last", "age second")}
out["skill that age adds, at most"] = {title: max(((g, row[title] - row["now"]) for g, row in adds.items()), key=lambda pair: pair[1]) for title in ("age last", "age second")}
out["every group at each age"] = {name: every_group(Question(name)) for name in QUESTIONS}
save("age", out, short=True)

if __name__ == "__main__":
    print(json.dumps(out, indent=1, default=lambda x: x.item()))
