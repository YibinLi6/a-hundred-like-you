"""Do hospitals differ beyond chance once their patients are matched, and by how much?

Each person gets the share the page would show them. Added up over a hospital's patients, that is
what we would expect there. The gap between that and what its patients reported has two parts:
chance, which we can work out, and a true difference, which is what is left (a random-effects
estimate).

This also writes hospital_limits.json: for each hospital and question, the range within which its
own figure is no surprise. Answers we think were recorded wrongly (faults.py) are not used here.
Run way_of_asking.py first: which figures may be lower because of the form is taken from its result.
"""
import warnings

import numpy as np
from scipy import optimize, stats
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_predict

from against_model import everything_known
from common import (COUNTED, DRAWS, LAST, OFFERED, REGIONS, OneLine, answered, before_the_last, codes, in_parallel, match,
                    points, questions, result, write)
from faults import DIFFERENT_PATTERN, doubtful

LIMITS = 0.998  # higher or lower is said only outside the range chance gives 998 times in 1,000
SMALLEST = 10  # hospitals with fewer answers say nothing about the spread
BOTH_TIMES = 50  # answers a hospital needs in the last year, and before it, to compare the two


def true_spread(gap, chance_variance):
    """Standard deviation of the true differences between hospitals, with its 95% range.

    Paule-Mandel estimate: the spread at which the gaps are exactly as large as they should be.
    The range comes from the same quantity (the Q-profile method).
    """
    def q(variance):
        weight = 1 / (chance_variance + variance)
        return np.sum(weight * (gap - np.sum(weight * gap) / weight.sum()) ** 2)

    def solve(target):
        return 0.0 if q(0) <= target else np.sqrt(optimize.brentq(lambda v: q(v) - target, 0, 1))

    freedom = len(gap) - 1
    high, low = stats.chi2.ppf([0.025, 0.975], freedom)
    return solve(freedom), [solve(low), solve(high)]


def by_desk(desk, outcome, expected):
    """For each hospital: code, answers, how many said yes, how many we expected, and the variance by chance."""
    code, where = np.unique(desk, return_inverse=True)
    total = lambda values: np.bincount(where, values, minlength=len(code))
    return code, total(np.ones(len(where))), total(outcome), total(expected), total(expected * (1 - expected))


def spread_given(desk, outcome, expected):
    _, people, seen, hoped, variance = by_desk(desk, outcome, expected)
    big = people >= SMALLEST
    spread, reach = true_spread(((seen - hoped) / people)[big], (variance / people ** 2)[big])
    return points(spread), [points(v) for v in reach], int(big.sum())


def one_year_to_the_next(first, desk, outcome, expected):
    """Does a hospital that did better than expected in the years before the last do so again in the last?"""
    gaps = []
    for time in (first, ~first):
        code, people, seen, hoped, _ = by_desk(desk[time], outcome[time], expected[time])
        gaps.append({c: (s - h) / n for c, n, s, h in zip(code, people, seen, hoped) if n >= BOTH_TIMES})
    both = sorted(gaps[0].keys() & gaps[1].keys())
    then, now = (np.array([g[c] for c in both]) for g in gaps)
    top_then, top_now = (g >= np.quantile(g, 0.75) for g in (then, now))
    return {"hospitals": len(both), "correlation": round(float(np.corrcoef(then, now)[0, 1]), 2),
            "top_quarter_again": points(top_now[top_then].mean(), 0)}


def league_table(desk, outcome, expected):
    """If hospitals were put in a list, how much of their differences would be chance, and how sure is a place in it?

    We draw the true value of every hospital many times from what its answers and the spread of all
    hospitals allow. Each draw makes a list. A hospital's places are the middle 95% of those it gets.
    """
    _, people, seen, hoped, variance = by_desk(desk, outcome, expected)
    big = people >= SMALLEST
    gap, chance = ((seen - hoped) / people)[big], (variance / people ** 2)[big]
    true = true_spread(gap, chance)[0] ** 2
    known, middle = true / (true + chance), np.average(gap, weights=1 / (true + chance))
    drawn = np.random.default_rng(2026).normal(middle + known * (gap - middle), np.sqrt(known * chance), (DRAWS, len(gap)))
    low, high = np.percentile(drawn.argsort(axis=1).argsort(axis=1), [2.5, 97.5], axis=0)
    return {"of_100_due_to_chance": points(chance.mean() / (true + chance.mean()), 0),
            "a_hospital_could_be_on_any_of_100_places": points(np.median(high - low) / len(gap), 0)}


def of_100(share):
    """A share as the page writes it: 0 is fewer than 1, and 100 is more than 99. A figure inside its limits then looks so."""
    return 0 if share < .01 else 100 if share > .99 else int(np.floor(100 * share + .5))


def limits(desk, outcome, expected):
    """For each hospital with enough answers: people, its share, the share expected, and the limits."""
    found = {}
    for code, people, seen, hoped, _ in zip(*by_desk(desk, outcome, expected)):
        if people < OFFERED:
            continue
        low, high = stats.binom.interval(LIMITS, people, hoped / people)
        verdict = ["lower"] if seen < low else ["higher"] if seen > high else []
        found[code] = [int(5 * round(people / 5)), *(of_100(n / people) for n in (seen, hoped, low, high)), *verdict]
    return found


def study(question):
    warnings.filterwarnings("ignore")
    rows, yes = answered(question)
    sound = ~doubtful(rows["Provider Code"], question["id"])
    rows, outcome, order = rows[sound], yes[sound].astype(float), question["traits"]
    desk = rows["Provider Code"].to_numpy()
    coded = codes(rows, order, question)
    shown, _, _ = match(coded, outcome, coded, order, leave_one_out=True)

    known = everything_known(question["joint"], COUNTED, COUNTED)[0].loc[rows.index]
    known = known.drop(columns=[f"Region_{region}" for region in REGIONS.values()])
    model = LogisticRegression(C=0.03, solver="newton-cholesky")  # quick with many rows and few columns
    full = cross_val_predict(model, known.to_numpy(), outcome, cv=5, method="predict_proba")[:, 1]

    spread, reach, hospitals_used = spread_given(desk, outcome, shown)
    per_hospital = limits(desk, outcome, shown)
    verdicts = [row[5] if len(row) > 5 else "" for code, row in per_hospital.items() if code not in DIFFERENT_PATTERN]
    return question["id"], {
        "hospitals": hospitals_used,
        "between_hospitals": spread,
        "between_hospitals_range": reach,
        "from_own_starting_point": points(shown.std()),
        "between_hospitals_before_matching": spread_given(desk, outcome, np.full(len(outcome), outcome.mean()))[0],
        "between_hospitals_after_full_adjustment": spread_given(desk, outcome, full)[0],
        "in_a_league_table": league_table(desk, outcome, shown),
        "one_year_to_the_next": one_year_to_the_next(before_the_last(rows), desk, outcome, shown),
        "outside_limits": {"hospitals": len(verdicts), "lower": verdicts.count("lower"),
                           "higher": verdicts.count("higher"),
                           "expected_by_chance": round(len(verdicts) * (1 - LIMITS), 1)},
    }, per_hospital


def write_limits(studied):
    desks, asking = {}, result("way_of_asking")
    for question_id, _, per_hospital in studied:
        for code, row in per_hospital.items():
            desks.setdefault(code, {})[question_id] = row
    return write(
        "hospital_limits",
        "For each hospital and question: its own figure, what we would expect for its patients, and the limits outside "
        "which chance alone hardly explains the difference.",
        fields=["people, to the nearest 5", "share", "expected for its patients", "lower limit", "upper limit",
                "higher or lower, only if outside the limits"],
        how_to_read="Shares are out of 100. 0 is fewer than 1, and 100 is more than 99. The limits are where chance alone "
                    "would put the figure 998 times in 1,000 (binomial). Questions with fewer than 30 answers there, and "
                    "answers we think were recorded wrongly, are left out.",
        do_not_compare=DIFFERENT_PATTERN,
        maybe_lower_because_of_the_form={
            "what": "For these questions a lower figure at these hospitals may come from the form and not from how it went. "
                    "At least half of their forms seem to have been collected in another way than at most hospitals, and "
                    "where that is so, people report this less often. See way_of_asking.json.",
            "questions": asking["beyond_chance"], "hospitals": asking["mostly_the_other_way"]},
        hospitals={code: OneLine(desks[code]) for code in sorted(desks)},
    )


def main():
    studied = in_parallel(study, questions())
    results = {q: r for q, r, _ in studied}
    goals = {q["id"]: results[q["id"]] for q in questions(["goal"])}
    middle = lambda key: float(np.median([key(r) for r in goals.values()]))
    counted, lower, higher = (sum(r["outside_limits"][k] for r in results.values()) for k in ("hospitals", "lower", "higher"))
    hospital, person = middle(lambda r: r["between_hospitals"]), middle(lambda r: r["from_own_starting_point"])
    after_all = middle(lambda r: r["between_hospitals_after_full_adjustment"])
    again = middle(lambda r: r["one_year_to_the_next"]["top_quarter_again"])
    by_chance, places = (middle(lambda r: r["in_a_league_table"][k])
                         for k in ("of_100_due_to_chance", "a_hospital_could_be_on_any_of_100_places"))
    smaller = sum(r["between_hospitals"] < r["from_own_starting_point"] for r in goals.values())

    write_limits(studied)
    return write(
        "hospitals",
        "How much hospitals differ once their patients are matched, next to how much people differ by where they start.",
        how_to_read={
            "between_hospitals": "Standard deviation of the true differences between hospitals, in points out of 100, "
                                 "with chance taken out. About two in three hospitals lie within this distance of what "
                                 "we would expect for their patients.",
            "from_own_starting_point": "Standard deviation of the shares the page shows to different people.",
            "between_hospitals_after_full_adjustment": "The same spread when patients are matched on everything they "
                                                       "said before the operation, their age and sex.",
            "in_a_league_table": "If hospitals were put in a list by this gap: how much of the variance between them is "
                                 "chance, and on how many of 100 places a typical hospital could stand (the middle 95%).",
            "one_year_to_the_next": f"Correlation of a hospital's gap in the years before {LAST} with its gap in {LAST}, where "
                                    "0 is pure luck and 1 the same every year. And of the best quarter of hospitals before, "
                                    "how many in 100 were in the best quarter again. Luck alone gives 25.",
            "outside_limits": "Hospitals whose own figure lies outside the range chance gives 998 times in 1,000.",
        },
        in_plain_words=[
            f"Hospitals do differ beyond chance. For a typical goal the true spread is about {hospital:.0f} points out "
            "of 100.",
            f"Where a person starts matters more: about {person:.0f} points for a typical goal. It matters more than "
            f"the hospital for {'every one' if smaller == len(goals) else smaller} of the {len(goals)} goals.",
            f"Part of the hospital spread is patients we did not match on. With everything we know about them it is "
            f"{after_all:.1f} points instead of {hospital:.1f}.",
            f"Of the best quarter of hospitals in the years before {LAST}, about {again:.0f} in 100 were in the best quarter "
            f"again in {LAST}. Luck alone would give 25.",
            f"Of {counted:,} hospital figures, {lower} are lower and {higher} higher than the limits allow. Chance alone "
            f"would give about {counted * (1 - LIMITS):.0f}.",
        ],
        why_we_do_not_rank=f"A league table would tell people little and be unfair. For a typical goal, {by_chance:.0f} in 100 "
                           "of the differences in it would be chance. In a list of 100 hospitals, a typical one could stand on "
                           f"any of {places:.0f} places. What is left after matching is not only care. It is also who chose to "
                           "answer, how the form was filled in, and differences between patients that three questions do not "
                           "catch. So a desk shows its own figure next to what we would expect for its patients. It says so "
                           "when chance alone hardly explains the difference, and it never says better or worse.",
        typical_goal={"between_hospitals": hospital, "from_own_starting_point": person,
                      "between_hospitals_after_full_adjustment": round(after_all, 1), "top_quarter_again": again,
                      "of_100_due_to_chance": by_chance, "a_hospital_could_be_on_any_of_100_places": places},
        questions=results,
    )


if __name__ == "__main__":
    print(main())
