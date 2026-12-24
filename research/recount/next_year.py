"""The test planned in research/NEXT-YEAR.md: do the figures from April 2022 to March 2025 hold for the year after?

    python research/recount/next_year.py            writes down the figures, and rehearses the test on the years we have
    python research/recount/next_year.py --test     the test. It needs knee2526.csv and hip2526.csv in data/raw

With --explained it goes on although the new files hold a code that no earlier one has, and --without knee-kneel leaves a
goal out whose question has changed. The plan says when that is allowed.

This file and its fingerprint in the plan are older than NHS England's final files for 2025/26. In the test the figures
come from results/next_year_figures.json. Nothing is counted again.
"""

import csv
import json
import sys

import numpy as np

import records
from records import ANSWERS, GOALS, JOINTS, NONE, RESULTS, YEARS, Question, give_or_take, groups_by_name, of100, save, wilson

NEW = "2526"
ENOUGH = 100  # the page shows no smaller group

# What counts as failed. The plan says why it is these numbers.
MOST_OFF = 2     # points, for a typical goal
LEAST_SKILL = 0  # for every goal
LEAST_HELD = 90  # of 100 people, all goals together


def figures(years):
    """Every figure of the 24 goals, for each group that a visitor can land in: [people, how many could, the figure that
    the page shows, the two numbers of its range]."""
    found = {}
    for goal in GOALS:
        q = Question(goal)
        learn = np.isin(q.people["file"], years)
        counts = {name: q.count(group & learn)[:2] for name, group in groups_by_name(q)}
        found[goal] = {name: [people, can, of100(can / people), *give_or_take(can, people)] for name, (people, can) in counts.items() if people >= ENOUGH}
    return found


def group_for(q, answers, shown):
    """The narrowest group for somebody who gave these answers. It goes through them in the order of the page, passes over
    what they skipped, and stops when too few people would be left."""
    names = ["any"] * len(q.traits)
    found = " ".join(names)
    for place, (trait, answer) in enumerate(zip(q.traits, answers)):
        if answer != NONE:
            names[place] = ANSWERS[trait][int(answer)]
            if " ".join(names) not in shown:
                break
            found = " ".join(names)
    return found


def tried(told, year):
    """Everybody operated on in `year` is told a figure from `told`. How near does it come to what they report?"""
    goals, held, everybody = {}, 0, 0
    for goal, shown in told.items():
        q = Question(goal)
        new = q.used & (q.people["file"] == year)
        kinds, kind = np.unique(np.array([q.about(trait) for trait in q.traits])[:, new], axis=1, return_inverse=True)
        names = [group_for(q, answers, shown) for answers in kinds.T]
        groups = dict(groups_by_name(q))
        rows = [(can / people, low, high, 100 * q.can[groups[name] & new].mean()) for name in names for people, can, _, low, high in [shown[name]]]
        figure, low, high, group_came = np.array(rows)[kind.reshape(-1)].T
        came, inside = q.can[new].astype(float), (low <= group_came) & (group_came <= high)
        people, can = shown[" ".join(["any"] * len(q.traits))][:2]
        off, chance = off_by(figure, came)
        goals[goal] = {"people": int(new.sum()), "off by": off, "chance alone": chance,
                       "skill": 100 * (1 - ((figure - came) ** 2).sum() / ((can / people - came) ** 2).sum()),
                       "the range held for, of 100": 100 * float(inside.mean()),
                       "everyone, told": 100 * can / people, "everyone, then": 100 * float(came.mean())}
        held, everybody = held + int(inside.sum()), everybody + len(inside)
    typical = {what: float(np.median([goal[what] for goal in goals.values()])) for what in ("off by", "chance alone", "skill")}
    worst = min(goals, key=lambda goal: goals[goal]["skill"])
    share = 100 * held / everybody
    failed = [says for says, is_so in ((f"a typical goal is more than {MOST_OFF} points off", typical["off by"] > MOST_OFF),
                                       (f"the skill of a goal is below {LEAST_SKILL}", goals[worst]["skill"] < LEAST_SKILL),
                                       (f"the range held for fewer than {LEAST_HELD} of 100", share < LEAST_HELD)) if is_so]
    return {"passed": not failed, "failed because": failed, "a typical goal": typical, "the lowest skill": {worst: goals[worst]["skill"]},
            "the range held for, of 100": share,
            "goals whose range held for fewer than 90 of 100": [goal for goal, row in goals.items() if row["the range held for, of 100"] < LEAST_HELD],
            "our example": example(told, year) if "knee-kneel" in told else None, "goals": goals}


def off_by(told, came):
    """Ten groups by the figure shown, and how far it was from what each reported. Next to it what chance alone would leave.
    Whoever was told the same stays in the same group."""
    _, which, many = np.unique(told, return_inverse=True, return_counts=True)
    tenth = np.floor(10 * (np.cumsum(many) - many / 2) / len(told)).astype(int)[which]
    groups = [tenth == t for t in np.unique(tenth)]
    sizes = [group.sum() for group in groups]
    gaps = [abs(told[group].mean() - came[group].mean()) for group in groups]
    chance = [np.sqrt(2 / np.pi) * np.sqrt((told[group] * (1 - told[group])).sum()) / group.sum() for group in groups]
    return 100 * float(np.average(gaps, weights=sizes)), 100 * float(np.average(chance, weights=sizes))


def example(told, year):
    """Women with a disability who could not kneel before the operation."""
    q = Question("knee-kneel")
    people, can, _ = q.count(q.like(now=0, disability=1, sex=2) & (q.people["file"] == year))
    _, _, figure, low, high = told["knee-kneel"]["0 yes woman"]
    return {"told": figure, "range": [low, high], "people then": people, "of 100 then": 100 * can / people, "of 100 then, by chance": [100 * end for end in wilson(can, people)]}


def surprises(year, earlier):
    """Columns that are new or gone, and codes that no earlier file has. What they mean has to be clear before the test."""
    found = []
    for joint in JOINTS:
        now, *before = [values_in(joint, each) for each in (year, *earlier)]
        found += [f"{joint}: the column {name}" for name in sorted(set(now) ^ set(before[0]))]
        for name in set(now) & set(before[0]) - {"Year"}:
            known = set().union(*(file[name] for file in before))
            if len(known) <= 20:  # codes, and no scores or hospitals
                found += [f"{joint}: {value} in {name}" for value in sorted(now[name] - known)]
    return sorted(found)


def values_in(joint, year):
    with open(records.RAW / f"{joint}{year}.csv", encoding="utf-8-sig", newline="") as handle:
        names, *rows = csv.reader(handle)
    return dict(zip(names, map(set, zip(*rows))))


def tell(title, result):
    print(title, json.dumps({what: value for what, value in result.items() if what != "goals"}, indent=1), sep="\n")


if __name__ == "__main__" and "--test" in sys.argv:
    new_to_us = surprises(NEW, YEARS)
    if new_to_us and "--explained" not in sys.argv:
        sys.exit("Not tested yet. These files hold what no earlier one has:\n" + "\n".join(new_to_us) + "\nresearch/NEXT-YEAR.md says what to do now.")
    told = json.loads((RESULTS / "next_year_figures.json").read_text(encoding="utf-8"))
    without = [goal for goal in told if goal in sys.argv]
    if ("--without" in sys.argv) != bool(without):
        sys.exit("--without takes the names of goals, such as knee-kneel.")
    YEARS.append(NEW)  # before the first file is read
    result = {"new in these files": new_to_us, "goals left out": without, **tried({goal: shown for goal, shown in told.items() if goal not in without}, NEW)}
    save("next_year", result)
    tell("2025/26", result)
elif __name__ == "__main__":
    save("next_year_figures", figures(YEARS), short=True)
    rehearsed = {"2023/24, told from 2022/23": tried(figures(["2223"]), "2324"), "2024/25, told from both years before": tried(figures(["2223", "2324"]), "2425")}
    save("next_year_rehearsal", {**rehearsed, "new in the files of 2024/25": surprises("2425", ["2223", "2324"])})
    for title, result in rehearsed.items():
        tell(title, result)
