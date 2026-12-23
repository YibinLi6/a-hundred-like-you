"""How each question's traits were chosen, and how the matching did on a year it had not seen.

Choosing uses 2022/23 only. Testing uses 2023/24 only. The rule tested is the one on the page:
the narrowest group of at least 100 people that shares the visitor's answers. This was the first of
two tests. unseen_year.py is the second, and years_together.py says what the page counts now.
"""
import numpy as np

from common import (CHOSEN_ON, DRAWS, EXTRA_TRAITS, TESTED_ON, answered, by_hospital, catalogue, codes, in_parallel,
                    interval, label, listed, match, pick, points, resample_hospitals, tested_questions, write)

WORTH_IT = 0.002  # a trait must remove at least 0.2% of the error, and a question asks for at most three
MOST_TRAITS = 3
HALVES = 20


def error(outcome, share):
    """Brier score: the average squared gap between the share given and what each person said."""
    return float(np.mean((outcome - share) ** 2))


def candidates(question):
    traits = [t for t in catalogue()["traits"] if t != "now" or question["before"]]
    return traits + list(EXTRA_TRAITS)


def choose_order(coded, outcome, traits):
    """Add the trait that helps most, again and again, until the next one is not worth a question.

    Each person is compared with the others in the same year, never with themselves.
    """
    def score(order):
        share, _, _ = match(coded, outcome, coded, order, leave_one_out=True)
        return error(outcome, share)

    order, now_at = [], score([])
    everyone = now_at
    while len(order) < MOST_TRAITS:
        tried = {t: score(order + [t]) for t in traits if t not in order}
        best = min(tried, key=tried.get)
        if now_at - tried[best] < WORTH_IT * everyone:
            break
        order.append(best)
        now_at = tried[best]
    return order


def tenths(share, outcome):
    """Ten groups of about equal size by the share given. People given the same share stay together."""
    values, where, sizes = np.unique(share, return_inverse=True, return_counts=True)
    middle = (np.cumsum(sizes) - sizes / 2) / len(share)
    group = np.minimum((middle * 10).astype(int), 9)[where]
    rows = []
    for g in np.unique(group):
        here = group == g
        rows.append({"said": points(share[here].mean()), "happened": points(outcome[here].mean()),
                     "people": int(here.sum())})
    return rows


def gaps(rows):
    """The usual gap between said and happened, and the gap that chance alone would leave."""
    said, happened, people = (np.array([r[k] for r in rows], float) for k in ("said", "happened", "people"))
    chance = np.sqrt(2 / np.pi) * np.sqrt(said * (100 - said) / people)
    return round(float(np.average(abs(said - happened), weights=people)), 1), round(float(np.average(chance, weights=people)), 1)


def study(question):
    rows, yes = answered(question, (CHOSEN_ON, TESTED_ON))
    outcome = yes.astype(float)
    first = (rows["Year"] == CHOSEN_ON).to_numpy()
    traits = candidates(question)
    coded = codes(rows, traits, question)
    known, asked = pick(coded, first), pick(coded, ~first)
    learn, truth = outcome[first], outcome[~first]
    average = learn.mean()

    def tested(order):
        return match(known, learn, {t: asked[t] for t in order}, order)[0] if order else np.full(len(truth), average)

    found = choose_order(known, learn, traits)
    ours, theirs = tested(question["traits"]), tested(found)

    # Uncertainty: draw whole hospitals of the second year again and again.
    hospital = by_hospital(rows["Provider Code"][~first])
    losses = np.column_stack([(truth - average) ** 2, (truth - ours) ** 2, (truth - theirs) ** 2])
    drawn = resample_hospitals(losses, hospital)
    skill = 1 - losses.sum(axis=0) / losses[:, 0].sum()

    # Would another set of patients have led to another choice? Choose again on random halves.
    rng = np.random.default_rng(7)
    on_halves = []
    for _ in range(HALVES):
        half = rng.random(len(learn)) < 0.5
        order = choose_order(pick(known, half), learn[half], traits)
        on_halves.append((order, 1 - error(truth, tested(order)) / error(truth, average)))

    calibration = tenths(ours, truth)
    gap, by_chance = gaps(calibration)
    result = {
        "order": question["traits"],
        "order_found_here": found,
        "same_order": found == question["traits"],
        "people": {CHOSEN_ON: len(learn), TESTED_ON: len(truth)},
        "everyone": {CHOSEN_ON: points(average), TESTED_ON: points(truth.mean())},
        "skill": points(skill[1]),
        "skill_range": interval(100 * (1 - drawn[:, 1] / drawn[:, 0])),
        "skill_of_order_found_here": points(skill[2]),
        "difference": points(skill[2] - skill[1]),
        "difference_range": interval(100 * (drawn[:, 1] - drawn[:, 2]) / drawn[:, 0]),
        "skill_of_orders_from_random_halves": [points(min(s for _, s in on_halves)), points(max(s for _, s in on_halves))],
        "same_first_trait_in_halves": f"{sum(o[:1] == question['traits'][:1] for o, _ in on_halves)} of {HALVES}",
        "answers_run_from": points(np.percentile(ours, 5), 0),
        "answers_run_to": points(np.percentile(ours, 95), 0),
        "usual_gap": gap,
        "gap_chance_would_leave": by_chance,
        "tenths": calibration,
    }
    return question["id"], result


def main():
    results = dict(in_parallel(study, tested_questions()))
    goals = {q["id"]: results[q["id"]] for q in tested_questions(["goal"])}
    strong = sorted(goals, key=lambda q: -goals[q]["skill"])[:3]
    others = max(results[q["id"]]["skill"] for q in tested_questions(["overall", "worry"]))
    worries = [q["id"] for q in tested_questions(["worry"])]
    unmatched = [q for q in worries if not results[q]["order"]]
    differ = [q for q in results if not results[q]["same_order"]]
    usual, chance = (np.median([r[k] for r in goals.values()]) for k in ("usual_gap", "gap_chance_would_leave"))
    about_60 = [t for r in goals.values() for t in r["tenths"] if 55 <= t["said"] <= 65]
    said, happened = (np.average([t[k] for t in about_60], weights=[t["people"] for t in about_60])
                      for k in ("said", "happened"))

    return write(
        "rule",
        "How the traits for each question were chosen on 2022/23, and how the matching did on 2023/24, "
        "which it had not seen.",
        how_to_read={
            "skill": "How much closer the matched answer comes to what people went on to report than giving everyone "
                     "the average. 0 is no better than the average, 100 would be perfect foresight.",
            "range": f"Middle 95% when whole hospitals of the test year are drawn again {DRAWS:,} times.",
            "difference": "Skill of the order this script finds, less the skill of the order in the catalogue.",
            "tenths": "People of the test year sorted by the share the page would have given them. 'said' is that "
                      "share, 'happened' is what they reported, both out of 100.",
        },
        in_plain_words=[
            "Matching helps most for " + listed(label(q, f"skill {goals[q]['skill']}") for q in strong) + ".",
            f"For pain, matching hardly helps: skill {goals['knee-pain']['skill']} for knees and "
            f"{goals['hip-pain']['skill']} for hips. People who start out alike can end up with very different pain.",
            f"It helps even less for the two questions about the result as a whole and for the worries: skill {others:.1f} at "
            f"most. For {len(unmatched)} of the {len(worries)} worries nothing people said before the operation helped enough, "
            "so everyone gets the same figure.",
            f"Where the page would have said about {said:.0f} in 100, {happened:.0f} in 100 reported it. The usual "
            f"gap for a goal is {usual:.1f} points. Chance alone would leave about {chance:.1f}.",
            "Even the best of these describes a group. It is not a forecast for one person.",
        ],
        orders={
            "how": f"Traits are added one at a time, the most useful first, until the next one removes less than "
                   f"{100 * WORTH_IT:g}% of the error or there are {MOST_TRAITS}.",
            "questions": len(results), "same_as_catalogue": len(results) - len(differ), "different": differ,
            "different_and_better_beyond_chance": [q for q in differ if results[q]["difference_range"][0] > 0],
            "largest_difference_in_skill": max(results[q]["difference"] for q in differ) if differ else 0,
        },
        questions=results,
    )


if __name__ == "__main__":
    print(main())
