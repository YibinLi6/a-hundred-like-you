"""Which range should the page print beside a figure, so that it holds in the year after?

The page knows two things about a figure: how many people it is counted from, and how many of them could. From these it
takes Wilson's 95% range, and prints it with whole numbers rounded outward. That covers chance only. Here are two ways to
make room for the change from one year to the next:
  wider     so many points more on each side, before rounding
  variance  the square of so many points added to the variance, as if fewer people had been asked
Chosen on people of 2023/24, who are told the figures of 2022/23: the smallest step that holds for 95 of 100 of them.
Then tried on people of 2024/25, who are told the figures of both years before. And once on the same people with the
figures of 2022/23 alone, because our visitors have their operation years after most of the people we count.

It holds if the exact share of the later year lies between the two printed numbers. We count people, not figures: every
person of the later year is a visitor who is shown one figure for each question.
"""

import json
from math import erf, sqrt

import numpy as np

from records import GOALS, QUESTIONS, Question, page_groups, save

Z = 1.959963984540054
PAIRS = {"chosen: 2023/24 told from 2022/23": (["2223"], "2324"),
         "tried: 2024/25 told from both years before": (["2223", "2324"], "2425"),
         "two years on: 2024/25 told from 2022/23": (["2223"], "2425")}
STEPS = {"wider": [0, 0.5, 1, 1.5, 2, 2.5], "variance": [0, 0.8, 1, 1.1, 1.2, 1.3, 1.5, 2]}
ALL_YEARS = ["2223", "2324", "2425"]


def wilson_of(can, people, added=0.0):
    """The middle of Wilson's range and half its width. `added`: points of movement that go into the variance."""
    p, n = can / people, np.asarray(people, dtype=float)
    n = n / (1 + (added / 100) ** 2 * n / np.maximum(p * (1 - p), 1 / n))
    return (p + Z * Z / (2 * n)) / (1 + Z * Z / n), Z / (1 + Z * Z / n) * np.sqrt(p * (1 - p) / n + Z * Z / (4 * n * n))


def printed(can, people, way="wider", points=0.0):
    """The two whole numbers beside a figure."""
    middle, half = wilson_of(can, people, points if way == "variance" else 0)
    more = points if way == "wider" else 0
    # The small number keeps a whole number whole that the computer holds as 11.999999
    return (np.maximum(0, np.floor(100 * (middle - half) - more + 1e-9)), np.minimum(100, np.ceil(100 * (middle + half) + more - 1e-9)))


def figures(learned, year=None):
    """Every figure that the page would show from the years `learned`, and what came in `year`."""
    rows = []
    for name in QUESTIONS:
        q = Question(name)
        learn, new = np.isin(q.people["file"], learned), q.people["file"] == year
        everyone, everyone_new = q.count(q.used & learn), q.count(q.used & new)
        for key, who in page_groups(q, learn).items():
            group = q.like(**dict(key))
            told, came = q.count(group & learn), q.count(group & new)
            visitors = int(new[who].sum()) if year else len(who)
            if visitors:
                rows.append((name, len(key), told[0], told[1], came[0], came[1], visitors, everyone[1] / everyone[0],
                             everyone_new[1] / max(everyone_new[0], 1), everyone[0], everyone_new[0]))
    names = ["name", "asked", "people", "can", "people then", "can then", "visitors", "everyone", "everyone then", "all", "all then"]
    return {title: np.array(column) for title, column in zip(names, zip(*rows))}


def of(f, which):
    return {title: column[which] for title, column in f.items()}


def holds(f, way="wider", points=0.0):
    low, high = printed(f["can"], f["people"], way, points)
    then = 100 * f["can then"] / f["people then"]
    return 100 * float(np.average((low <= then) & (then <= high), weights=f["visitors"]))


def parts(f):
    goal = np.isin(f["name"], list(GOALS))
    knee, better = np.char.startswith(f["name"], "knee"), np.char.endswith(f["name"], "better")
    size = {f"{a:,} to {b - 1:,} people": goal & (f["people"] >= a) & (f["people"] < b) for a, b in ((100, 300), (300, 1000), (1000, 3000))}
    return {"all goals": goal, "knee": goal & knee, "hip": goal & ~knee, **size, "3,000 people or more": goal & (f["people"] >= 3000),
            "much better": better, "pleased with the result": np.char.endswith(f["name"], "result"),
            "problems": ~goal & ~better & ~np.char.endswith(f["name"], "result"),
            **{name: f["name"] == name for name in ("knee-kneel", "knee-pain")}}


def nearest(share):
    return np.floor(100 * share + 0.5)


seen = {title: figures(*pair) for title, pair in PAIRS.items()}
goals = {title: of(f, np.isin(f["name"], list(GOALS))) for title, f in seen.items()}
first, second, further = PAIRS

out = {"held for, of 100 visitors": {way: {str(step): {title: holds(f, way, step) for title, f in goals.items()} for step in steps}
                                     for way, steps in STEPS.items()}}
chosen = {way: next(step for step in steps if holds(goals[first], way, step) >= 95) for way, steps in STEPS.items()}
out["chosen on the first pair"] = chosen
RULE = chosen["wider"]
out["now, and with the rule"] = {title: {part: {"visitors": int(f["visitors"][which].sum()), "now": holds(of(f, which)), "rule": holds(of(f, which), "wider", RULE)}
                                         for part, which in parts(f).items()} for title, f in seen.items()}

# How sure is that? People who are asked the same question are shown the same few figures, so it is the goals that are drawn again
draw = np.random.default_rng(20261224)
times = draw.multinomial(len(GOALS), np.full(len(GOALS), 1 / len(GOALS)), size=10000)
sure = {}
for title, f in goals.items():
    each = [of(f, f["name"] == name) for name in GOALS]
    visitors = np.array([rows["visitors"].sum() for rows in each])
    held = np.array([holds(rows, "wider", RULE) for rows in each]) * visitors
    sure[title] = np.quantile((times @ held) / (times @ visitors), [0.025, 0.975]).tolist()
out["with the rule it held for, of 100 visitors, when the goals are drawn again"] = sure

# How far figures move from one year to the next once chance is taken out, and the gap between a group and everyone
def chance_of_gap(share, everyone, people, all_people):
    """The group is a part of everyone, so only the rest of them can move the gap."""
    part = people / all_people
    rest = (everyone - part * share) / (1 - part)
    return (1 - part) ** 2 * (share * (1 - share) / people + rest * (1 - rest) / (all_people - people))


for title, f in goals.items():
    b = of(f, (f["people"] >= 1000) & (f["people then"] >= 500) & (f["asked"] > 0))
    w, p, then = b["visitors"], b["can"] / b["people"], b["can then"] / b["people then"]
    chance = p * (1 - p) * (1 / b["people"] + 1 / b["people then"])
    gap = (then - b["everyone then"]) - (p - b["everyone"])
    chance_gap = chance_of_gap(p, b["everyone"], b["people"], b["all"]) + chance_of_gap(then, b["everyone then"], b["people then"], b["all then"])
    out.setdefault("moved beyond chance, points", {})[title] = {
        "the figure": 100 * sqrt(max(np.average((then - p) ** 2 - chance, weights=w), 0)),
        "the figure, up or down": 100 * float(np.average(then - p, weights=w)),
        "its distance from everyone": 100 * sqrt(max(np.average(gap ** 2 - chance_gap, weights=w), 0))}

# What the page would print today
now = figures(ALL_YEARS)
examples = {"the example, 1,258 of 10,068": (1258, 10068), "everyone and kneeling, 19,150 of 64,676": (19150, 64676)}
examples |= {f"{can} of {people:,}": (can, people) for can, people in
             ((50, 100), (12, 100), (2, 100), (0, 100), (98, 100), (100, 100), (150, 300), (500, 1000), (1500, 3000))}
out["what the page would print"] = {title: {"now": [int(x) for x in printed(*pair)], "rule": [int(x) for x in printed(*pair, "wider", RULE)]}
                                    for title, pair in examples.items()}
goal = of(now, np.isin(now["name"], list(GOALS)))
p = goal["can"] / goal["people"]
inside = {}
for moved in (1.1, 1.5):  # from one year to the next, and over two years
    spread = np.sqrt(p * (1 - p) / goal["people"] + (moved / 100) ** 2 + 1e-12)
    for title, step in (("now", 0), ("rule", RULE)):
        low, high = printed(goal["can"], goal["people"], "wider", step)
        z = np.array([(high / 100 - p) / spread, (low / 100 - p) / spread]) / sqrt(2)
        chance = (np.vectorize(erf)(z[0]) - np.vectorize(erf)(z[1])) / 2
        inside[f"{title}, if figures move by {moved}"] = 100 * float(np.average(chance, weights=goal["visitors"]))
out["figures of today: how often the true chance is inside, of 100 visitors"] = inside

# "People like you 12, everyone 30": when do they differ? If everyone's number lies outside the printed range
differ = {}
for title, f in goals.items():
    f = of(f, f["asked"] > 0)
    p, then = f["can"] / f["people"], f["can then"] / f["people then"]
    low, high = printed(f["can"], f["people"], "wider", RULE)
    apart = np.maximum(low - nearest(f["everyone"]), nearest(f["everyone"]) - high)
    same_side = np.sign(then - f["everyone then"]) == np.sign(p - f["everyone"])
    shown, w = abs(nearest(p) - nearest(f["everyone"])), f["visitors"]
    later = 100 * abs(then - f["everyone then"])
    said = apart > 0
    # "Much the same as for everyone" is said now if both are at most 2 apart and the exact range is at most 10 either way
    middle, half = wilson_of(f["can"], f["people"])
    much = (shown <= 2) & (p - (middle - half) <= 0.1) & (middle + half - p <= 0.1)
    tight = 100 * (np.minimum(1, middle + half + RULE / 100) - np.maximum(0, middle - half - RULE / 100)) <= 10
    differ[title] = {
        "outside the range: of 100 visitors": 100 * float(np.average(said, weights=w)),
        "of these on the same side then, of 100": 100 * float(np.average(same_side[said], weights=w[said])),
        "outside by one point only, on the same side then, of 100": 100 * float(np.average(same_side[apart == 1], weights=w[apart == 1])),
        "by how many points they were apart, then on the same side, of 100": {
            str(k): 100 * float(np.average(same_side[shown == k], weights=w[shown == k])) for k in range(1, 8)},
        "said now to be much the same, of 100 visitors": 100 * float(w[much].sum() / w.sum()),
        "of these with a widened range of 10 points at most": 100 * float(w[much & tight].sum() / w[much].sum()),
        "these were more than 5 apart then, of 100": 100 * float(np.average(later[much & tight] > 5, weights=w[much & tight])),
        "the others were more than 5 apart then, of 100": 100 * float(np.average(later[much & ~tight] > 5, weights=w[much & ~tight]))}
out["like you and everyone"] = differ
out["how far apart they have to be"] = {}
for people in (100, 300, 1000, 3000, 10000, 30000):
    ends = [printed(round(share * people), people, "wider", RULE) for share in (0.1, 0.5, 0.9)]
    out["how far apart they have to be"][f"{people:,}"] = {
        f"{share} of 100": [int(share - low) + 1, int(high - share) + 1] for share, (low, high) in zip((10, 50, 90), ends)}

# The two figures that fall, for everyone, year by year
out["everyone, year by year, of 100"] = {}
for name in ("knee-kneel", "knee-pain", "knee-night"):
    q = Question(name)
    counts = [q.count(q.used & (q.people["file"] == year)) for year in ALL_YEARS]
    out["everyone, year by year, of 100"][name] = [100 * can / n for n, can, _ in counts]

save("range_rule", out)

if __name__ == "__main__":
    print(json.dumps(out, indent=1, default=lambda x: x.item()))
