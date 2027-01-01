"""How much wider than for chance alone must the range beside each figure be, so that it holds in a later year?

On 24 December every range was Wilson's, one and a half points wider on each side (range_rule.py). Over all goals that held, but
for some goals it didn't. So since 1 January 2027 each question has a width of its own: the smallest half point, and never less
than one and a half, with which the range held for at least 95 of 100 people of 2023/24, told the figures of 2022/23, and for
at least 95 of 100 people of 2024/25, told the figures of both years before.

Here each figure is asked first how wide its own range would have to be. The width of a question is then the one that is enough
for 95 of 100 of the people who are shown its figures. That is no test: both years were used to choose.

It also writes down the figures of research/NEXT-YEAR.md once more, with these ranges: results/next_year_figures_wider.json.
"""

import json
import math

import numpy as np

from records import GOALS, QUESTIONS, RESULTS, Question, page_groups, save, wilson

PAIRS = {"2023/24, told from 2022/23": (["2223"], "2324"), "2024/25, told from both years before": (["2223", "2324"], "2425")}
LEAST, AIM = 1.5, 95


def printed(can, people, wider):
    """The two whole numbers that stand beside a figure, if its range is so many points wider on each side."""
    low, high = (100 * end for end in wilson(can, people))
    return max(0, math.floor(low - wider + 1e-9)), min(100, math.ceil(high + wider - 1e-9))  # 11.999999 is a 12 to the computer


def halves_needed(can, people, came):
    """With how many half points on each side the range reaches `came`, the share of 100 of a later year."""
    halves = 0
    while not (ends := printed(can, people, halves / 2))[0] <= came <= ends[1]:
        halves += 1
    return halves


def shown(q, learned, year):
    """Each figure that the page shows from the years `learned`: how many people of `year` see it, and the half points it needs."""
    learn, new = np.isin(q.people["file"], learned), q.people["file"] == year
    found = []
    for key, who in page_groups(q, learn).items():
        visitors = int(new[who].sum())
        if visitors:
            group = q.like(**dict(key))
            (people, can, _), (people_then, can_then, _) = q.count(group & learn), q.count(group & new)
            found.append((visitors, halves_needed(can, people, 100 * can_then / people_then)))
    return np.array(found).T


def held(figures, wider):
    visitors, needed = figures
    return 100 * float(visitors[needed <= 2 * wider].sum() / visitors.sum())


seen = {name: [shown(Question(name), *pair) for pair in PAIRS.values()] for name in QUESTIONS}
steps = [LEAST + half / 2 for half in range(40)]
WIDER = {name: next(step for step in steps if all(held(figures, step) >= AIM for figures in pairs)) for name, pairs in seen.items()}


def give_or_take(name, can, people):
    """The range that stands beside a figure of this question on the page."""
    return printed(can, people, WIDER[name])


def over_all_goals(widths):
    """For how many of 100 people the range holds over all goals, in each of the two years."""
    found = {}
    for place, title in enumerate(PAIRS):
        people = sum(seen[name][place][0].sum() for name in GOALS)
        found[title] = float(sum(held(seen[name][place], widths[name]) * seen[name][place][0].sum() for name in GOALS) / people)
    return found


out = {
    "points wider on each side": WIDER,
    "held for, of 100 people": {name: {title: held(figures, WIDER[name]) for title, figures in zip(PAIRS, pairs)} for name, pairs in seen.items()},
    "held for, of 100 people, all goals": over_all_goals(WIDER),
    "if each had one and a half points": over_all_goals(dict.fromkeys(WIDER, LEAST)),
}

if __name__ == "__main__":
    save("widths", out)
    told = json.loads((RESULTS / "next_year_figures.json").read_text(encoding="utf-8"))
    wide = {goal: {name: [people, can, figure, *give_or_take(goal, can, people)] for name, (people, can, figure, _, _) in groups.items()}
            for goal, groups in told.items()}
    save("next_year_figures_wider", wide, short=True)
    ours = json.loads((RESULTS.parents[1] / "results" / "ranges.json").read_text(encoding="utf-8"))["points_wider"]
    print("More than one and a half points:", {name: wider for name, wider in WIDER.items() if wider > LEAST})
    print("Held for, of 100 people, all goals:", {title: round(share, 1) for title, share in out["held for, of 100 people, all goals"].items()})
    print("Another width in research/results/ranges.json:", {name: (ours.get(name), wider) for name, wider in WIDER.items() if ours.get(name) != wider} or "none")
