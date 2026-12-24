"""How wide must the range beside a figure be, so that it holds in a later year?

The page says "12 of 100" and beside it "Give or take: 10 to 15". For chance alone a narrower range would do, the 95% interval
of Wilson. But figures also move a little from one year to the next. So the page makes the range wider on each side. By how much
was chosen on the people of 2023/24, who are told the figures of 2022/23: the smallest half point with which it holds for 95 of
100 of them. Then it was tried on the people of 2024/25, who are told the figures of both years before.

A range holds if what people like the visitor reported in the later year lies between the two whole numbers that the page shows.
Everybody in the later year is a visitor, once for each question. When this was written we had all seen 2024/25 (unseen_year.py).
The choice itself uses only the two years before.
"""
import numpy as np

from common import (CHOSEN_ON, COUNTED, MINIMUM, OneLine, TESTED_ON, UNSEEN, answered, codes, in_parallel, label, listed,
                    match, not_answered, pick, points, question, questions, wilson, write)

AIM = 95  # of 100 people
STEPS = (0, 0.5, 1, 1.5, 2, 2.5)  # points on each side
SELDOM = 90  # where it holds for fewer than this many of 100 people, we look for the reason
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


def main():
    told = {trial: dict(in_parallel(study, [(q, known_years, later) for q in questions()])) for trial, (known_years, later) in TRIALS.items()}
    goals = [q["id"] for q in questions(["goal"])]
    together = {trial: [np.concatenate(part) for part in zip(*(told[trial][q] for q in goals))] for trial in TRIALS}
    of_100 = lambda some, wider: OneLine({trial: points(held(some[trial], wider), 0) for trial in TRIALS})

    wider = next(step for step in STEPS if 100 * held(together["chosen"], step) >= AIM)
    best, alone = of_100(together, wider), of_100(together, 0)
    by_size = {}
    for least, most in SIZES:
        some = {trial: [part[(all_of[1] >= least) & (all_of[1] < most)] for part in all_of] for trial, all_of in together.items()}
        by_size[f"{least:,} or more" if most == np.inf else f"{least:,} to {most - 1:,}"] = of_100(some, wider)
    by_question = {q["id"]: of_100({trial: told[trial][q["id"]] for trial in TRIALS}, wider) for q in questions()}
    seldom = sorted((q for q in goals if by_question[q]["tried"] < SELDOM), key=lambda q: by_question[q]["tried"])
    everyone = {q: each_year(q) for q in seldom}
    falling = [q for q in seldom if list(everyone[q].values()) == sorted(everyone[q].values(), reverse=True)]
    return write(
        "ranges",
        "How often the range beside a figure held in a later year, and how much wider than for chance alone it is made for that.",
        how_to_read={
            "held": "Of 100 people in the later year, for how many the share that came out among people like them lies between "
                    "the two numbers of the range.",
            "chosen": f"People of {TESTED_ON}, told the figures of {CHOSEN_ON}. The width was chosen on them.",
            "tried": f"People of {UNSEEN}, told the figures of both years before.",
            "two_years_on": f"The same people, told the figures of {CHOSEN_ON} alone.",
        },
        in_plain_words=[
            f"The page shows the range for chance alone, made {wider:g} points wider on each side. That is the smallest half "
            f"point with which it held for at least {AIM} of 100 people in {TESTED_ON}.",
            f"In {UNSEEN} it held for {best['tried']} of 100 people. The one for chance alone held for {alone['tried']}.",
            "It held least often for " + listed(label(q, f"{by_question[q]['tried']} of 100") for q in seldom) + "."
            + (" Of everyone both went down each year, and the page says so there." if len(falling) == len(seldom) == 2 else ""),
        ],
        points_wider=wider,
        held=best,
        held_if_so_many_points_wider={f"{step:g}": of_100(together, step) for step in STEPS},
        held_by_people_behind_the_figure=by_size,
        held_by_question=by_question,
        held_seldom_and_went_down_each_year={q: {"held": by_question[q]["tried"], "of_100_of_everyone": everyone[q]} for q in falling},
    )


if __name__ == "__main__":
    print(main())
