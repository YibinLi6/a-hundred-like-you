"""Why the page counts three years together, and how the years differ.

For each question: the figure in every year, and how people did next to others who started out alike
in the years before. For the goals also: told from which years do the figures for the last year come
out best? The rule itself was tested before the years were put together (rule.py, unseen_year.py).
"""
import numpy as np

from common import (CHOSEN_ON, COUNTED, LAST, OneLine, TESTED_ON, answered, by_hospital, codes, in_parallel, interval, label,
                    listed, match, pick, points, questions, records, resample_hospitals, spelled, write)
from rule import gaps, tenths

TOLD_FROM = {"both_years_before": (CHOSEN_ON, TESTED_ON), "the_year_before": (TESTED_ON,), "the_first_year": (CHOSEN_ON,)}


def on_the_page(coded, outcome, order):
    """What the page shows, counted from all years: for everyone, and the range that nine in ten people are shown."""
    shown = match(coded, outcome, coded, order)[0] if order else np.full(len(outcome), outcome.mean())
    return OneLine(people=len(outcome), everyone=points(outcome.mean()), everyone_rounded=points(outcome.mean(), 0),
                   answers_run_from=points(np.percentile(shown, 5), 0), answers_run_to=points(np.percentile(shown, 95), 0))


def next_to_the_years_before(year, rows, coded, outcome, order):
    """How people did in a year next to people who started out alike in the years before it. Points, with a range over hospitals."""
    now = (rows["Year"] == year).to_numpy()
    before = rows["Year"].isin(COUNTED[:COUNTED.index(year)]).to_numpy()
    gap, told = np.zeros(len(rows)), outcome[before].mean()
    if order:
        told = match(pick(coded, before), outcome[before], pick(coded, now), order)[0]
    gap[now] = outcome[now] - told
    # Both times are drawn again together, by hospital.
    around = np.where(before, outcome - outcome[before].mean(), 0)
    drawn = resample_hospitals(np.column_stack([gap, now, around, before]), by_hospital(rows["Provider Code"]))
    return {"points": points(gap[now].mean()), "range": interval(100 * (drawn[:, 0] / drawn[:, 1] - drawn[:, 2] / drawn[:, 3]))}


def told_from(years, rows, coded, outcome, order):
    """How well the figures for the last year come out when they are counted from these years."""
    known, asked = rows["Year"].isin(years).to_numpy(), (rows["Year"] == LAST).to_numpy()
    all_before = rows["Year"].isin(COUNTED[:-1]).to_numpy()
    shown, _, people = match(pick(coded, known), outcome[known], pick(coded, asked), order)
    truth, average = outcome[asked], outcome[all_before].mean()
    return {"off_by": gaps(tenths(shown, truth))[0],
            "skill": points(1 - ((truth - shown) ** 2).sum() / ((truth - average) ** 2).sum()),
            "people_behind_a_typical_figure": int(np.median(people))}


def study(question):
    rows, yes = answered(question)
    outcome, order = yes.astype(float), question["traits"]
    coded = codes(rows, order, question)
    result = {"on_the_page": on_the_page(coded, outcome, order),
              "everyone": {year: points(outcome[(rows["Year"] == year).to_numpy()].mean()) for year in COUNTED},
              "next_to_the_years_before": {year: next_to_the_years_before(year, rows, coded, outcome, order)
                                           for year in COUNTED[1:]}}
    if question["kind"] == "goal":
        result[f"figures_for_{LAST}_told_from"] = {name: told_from(years, rows, coded, outcome, order)
                                                   for name, years in TOLD_FROM.items()}
    return question["id"], result


def main():
    results = dict(in_parallel(study, questions()))
    goals = {q["id"]: results[q["id"]] for q in questions(["goal"])}
    middle_of = lambda name, key: float(np.median([r[f"figures_for_{LAST}_told_from"][name][key] for r in goals.values()]))
    typical = {name: {**{key: round(middle_of(name, key), 1) for key in ("off_by", "skill")},
                      "people_behind_a_typical_figure": round(middle_of(name, "people_behind_a_typical_figure"))}
               for name in TOLD_FROM}
    both, last, first = (typical[name] for name in TOLD_FROM)
    before = {year: {q: r["next_to_the_years_before"][year] for q, r in goals.items()} for year in COUNTED[1:]}
    lower = {year: [q for q in found if found[q]["range"][1] < 0] for year, found in before.items()}
    middle = {year: float(np.median([r["points"] for r in found.values()])) for year, found in before.items()}
    most = sorted(lower[LAST], key=lambda q: before[LAST][q]["points"])[:3]
    operations = {year: sum(int((records(joint)["Year"] == year).sum()) for joint in ("knee", "hip")) for year in COUNTED}
    return write(
        "years_together",
        "The three years next to each other, and why the page counts them together.",
        how_to_read={
            "on_the_page": "Counted from all three years: how many of 100 people did it, and the figures that nine in ten "
                           "people are shown, from the lowest to the highest.",
            "next_to_the_years_before": "How many more (or, with a minus, fewer) of 100 people did it than people who had "
                                        "started out alike in the years before. The range is the middle 95% when whole "
                                        "hospitals are drawn again.",
            f"figures_for_{LAST}_told_from": f"How the page's figures for {LAST} come out when they are counted from both years "
                                             "before it, or from only one of them.",
        },
        in_plain_words=[
            "We count first operations: " + listed(f"{count:,} of {year}" for year, count in operations.items()) + ".",
            f"Counted from both years before, the figures for {LAST} were {both['off_by']} points off for a typical goal. "
            f"Counted from {TESTED_ON} alone it was {last['off_by']}, and from {CHOSEN_ON} alone {first['off_by']}. So older "
            f"years do no harm, and each figure rests on more people: {both['people_behind_a_typical_figure']:,.0f} for a "
            f"typical one instead of {last['people_behind_a_typical_figure']:,.0f}.",
            "Next to people who had started out alike in the years before, people did a little worse: by "
            f"{-middle[TESTED_ON]:.1f} points for a typical goal in {TESTED_ON} and by {-middle[LAST]:.1f} in {LAST}. In "
            f"{LAST} the change is beyond chance for {spelled(len(lower[LAST]))} of the {len(goals)} goals, most of all for "
            + listed(label(q, f"{-before[LAST][q]['points']} points") for q in most) + ".",
        ],
        typical_goal=typical, first_operations=operations, questions=results,
    )


if __name__ == "__main__":
    print(main())
