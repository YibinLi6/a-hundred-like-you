"""How wide must the range beside a figure be, so that it holds in a later year?

The page says "12 of 100" and beside it "Give or take a few: 9 to 16". For chance alone a narrower range would do, the 95%
interval of Wilson. But figures also move from one year to the next, and some goals more than others. So the page makes the range
wider on each side, and each question has a width of its own: the smallest half point with which the range held for at least 95 of
100 people in both later years that we have. The people of 2023/24 are told the figures of 2022/23 ("chosen"), and the people of
2024/25 those of both years before ("tried"). No question gets less than LEAST, which all goals together need.

A range holds if what people like the visitor reported in the later year lies between the two whole numbers that the page shows.
Everybody in the later year is a visitor, once for each question. Both years were used to choose, so how often the range holds
there is no test. Only a year that nobody has seen can be one: NEXT-YEAR.md.
"""
import numpy as np

from common import (CHOSEN_ON, COUNTED, MINIMUM, OneLine, TESTED_ON, UNSEEN, answered, codes, in_parallel, label, listed,
                    match, not_answered, pick, points, question, questions, wilson, write)

AIM = 95  # of 100 people
STEP = 0.5  # points on each side
LEAST = 1.5  # points, for every question: what all goals together need in the first of the two years. main() looks whether that is so
WIDEST = 10  # points. Who needs more than this has no figure that can be told a year ahead
CHOOSING = ("chosen", "tried")
SIZES = ((MINIMUM, 300), (300, 1000), (1000, 3000), (3000, np.inf))  # people
TRIALS = {"chosen": ((CHOSEN_ON,), TESTED_ON), "tried": ((CHOSEN_ON, TESTED_ON), UNSEEN), "two_years_on": ((CHOSEN_ON,), UNSEEN)}


def reported_by_the_same(asked, truth, steps, order):
    """For each visitor: how many of all who are like them in what the page used could do it in the later year."""
    answers = np.array([asked[t] for t in order])
    given = np.array([np.full(len(truth), True) if not_answered(t) is None else asked[t] != not_answered(t) for t in order])
    used = np.where(given & (given.cumsum(axis=0) <= steps), answers, -1)  # -1: any answer will do
    shares = np.zeros(len(truth))
    for group in np.unique(used, axis=1).T:
        alike = ((answers == group[:, None]) | (group[:, None] == -1)).all(axis=0)
        shares[(used == group[:, None]).all(axis=0)] = truth[alike].mean()
    return shares


def study(task):
    """Tell everybody in the later year a figure from the known years: the figure, how many people it is from, and what came."""
    asked_about, known_years, later = task
    rows, yes = answered(asked_about, (*known_years, later))
    outcome, known, order = yes.astype(float), (rows["Year"] != later).to_numpy(), asked_about["traits"]
    learn, truth = outcome[known], outcome[~known]
    if not order:
        return asked_about["id"], tuple(np.full(len(truth), x) for x in (learn.mean(), len(learn), truth.mean()))
    coded = codes(rows, order, asked_about)
    asked = pick(coded, ~known)
    share, steps, people = match(pick(coded, known), learn, asked, order)
    return asked_about["id"], (share, people, reported_by_the_same(asked, truth, steps, order))


def each_year(question_id):
    """Of 100 of everyone, how many it was in each year."""
    rows, yes = answered(question(question_id))
    return OneLine({year: points(yes[(rows["Year"] == year).to_numpy()].mean(), 0) for year in COUNTED})


def held(told, wider):
    """Of these people, for how many the range holds if it is so many points wider on each side."""
    share, people, came = told
    low, high = wilson(share * people, people)
    low, high = np.maximum(0, low - wider / 100), np.minimum(1, high + wider / 100)
    return ((np.floor(low * 100) <= 100 * came) & (100 * came <= np.ceil(high * 100))).mean()


def width_for(told, least=LEAST, trials=CHOOSING):
    """The smallest half point, from `least` on, with which the range held for enough people in each of these trials."""
    for wider in np.arange(least, WIDEST + STEP, STEP):
        if all(100 * held(told[trial], wider) >= AIM for trial in trials):
            return float(wider)
    raise ValueError(f"Not even {WIDEST} points on each side are enough.")


def of_100(some, wider):
    """For how many of 100 people the range holds in each trial. `wider` is one number, or for each trial one for every person."""
    return OneLine({trial: points(held(some[trial], wider[trial] if isinstance(wider, dict) else wider), 0) for trial in TRIALS})


def main():
    told = {trial: dict(in_parallel(study, [(q, known_years, later) for q in questions()])) for trial, (known_years, later) in TRIALS.items()}
    by_question = {q["id"]: {trial: told[trial][q["id"]] for trial in TRIALS} for q in questions()}
    goals = [q["id"] for q in questions(["goal"])]
    together = {trial: [np.concatenate(part) for part in zip(*(told[trial][q] for q in goals))] for trial in TRIALS}
    if width_for(together, 0, CHOOSING[:1]) != LEAST:
        raise SystemExit("All goals together need another width than LEAST. Change it here and in shared/count/widths.js.")
    width = {q: width_for(some) for q, some in by_question.items()}
    own = {trial: np.concatenate([np.full(len(told[trial][q][0]), width[q]) for q in goals]) for trial in TRIALS}
    best, one_for_all, alone = (of_100(together, wider) for wider in (own, LEAST, 0))
    by_size = {}
    for least, most in SIZES:
        which = {trial: (people >= least) & (people < most) for trial, (_, people, _) in together.items()}
        some = {trial: [part[which[trial]] for part in parts] for trial, parts in together.items()}
        by_size[f"{least:,} or more" if most == np.inf else f"{least:,} to {most - 1:,}"] = of_100(some, {trial: own[trial][which[trial]] for trial in own})
    wider = sorted((q for q in by_question if width[q] > LEAST), key=lambda q: -width[q])
    everyone = {q: each_year(q) for q in goals if width[q] > LEAST}
    falling = [q for q in everyone if list(everyone[q].values()) == sorted(set(everyone[q].values()), reverse=True)]
    return write(
        "ranges",
        "How much wider than for chance alone the range beside each figure is made, so that it holds in a later year.",
        how_to_read={
            "points_wider": "So many points on each side, before the two numbers are rounded outwards.",
            "held": "Of 100 people in the later year, for how many the share that came out among people like them lies between "
                    "the two numbers of the range.",
            "chosen": f"People of {TESTED_ON}, told the figures of {CHOSEN_ON}.",
            "tried": f"People of {UNSEEN}, told the figures of both years before. The widths were chosen on these and on the ones above.",
            "two_years_on": f"The same people, told the figures of {CHOSEN_ON} alone. No width was chosen on that.",
        },
        in_plain_words=[
            f"The page shows the range for chance alone, made wider on each side: for each question by the smallest half point with "
            f"which it held for at least {AIM} of 100 people in {TESTED_ON} and in {UNSEEN}, and never by less than {LEAST:g} points.",
            f"{len(wider)} of {len(width)} questions need more than {LEAST:g}: " + listed(label(q, f"{width[q]:g} points") for q in wider) + ".",
            f"With these widths it held for {best['chosen']} of 100 people in {TESTED_ON} and for {best['tried']} in {UNSEEN}, over all goals. "
            f"That is no test, because the widths were chosen on both years. With {LEAST:g} points for every goal it was "
            f"{one_for_all['chosen']} and {one_for_all['tried']}, and for chance alone {alone['chosen']} and {alone['tried']}.",
            "Of everyone, " + listed(label(q) for q in falling) + " went down each year, and the page says there that the range is wider for that.",
        ],
        held_for_at_least=AIM,
        least_points_wider=LEAST,
        points_wider=OneLine(width),
        held=best,
        held_if_so_many_points_wider={f"{step:g}": of_100(together, step) for step in np.arange(0, max(width.values()) + STEP, STEP)},
        held_by_people_behind_the_figure=by_size,
        held_by_question={q: of_100(some, width[q]) for q, some in by_question.items()},
        held_by_question_if_all_were_as_wide={q: of_100(some, LEAST) for q, some in by_question.items() if q in wider},
        wider_and_went_down_each_year={q: {"points_wider": width[q], "of_100_of_everyone": everyone[q]} for q in falling},
    )


if __name__ == "__main__":
    print(main())
