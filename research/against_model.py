"""How much would a full statistical model gain over counting people who match on three answers?

Both learn from 2022/23 and are tested on 2023/24. The full models see everything the person said
before the operation, their age, sex and region.
"""
import warnings
from functools import lru_cache

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression, LogisticRegressionCV

from common import (CHOSEN_ON, REGIONS, TESTED_ON, answered, by_hospital, codes, in_parallel, interval, label, listed,
                    match, pick, points, records, regions, resample_hospitals, tested_questions, trait_bins, write)

# scikit-learn announces what later versions will change. We use the version in requirements.txt.
warnings.filterwarnings("ignore", category=FutureWarning, module="sklearn")

CONDITIONS = ["Arthritis", "Heart Disease", "High Bp", "Stroke", "Circulation", "Lung Disease", "Diabetes",
              "Kidney Disease", "Nervous System", "Liver Disease", "Cancer", "Depression"]
ABOUT_PERSON = ["Pre-Op Q Mobility", "Pre-Op Q Self-Care", "Pre-Op Q Activity", "Pre-Op Q Discomfort",
                "Pre-Op Q Anxiety", "Pre-Op Q Disability", "Pre-Op Q Living Arrangements", "Pre-Op Q Previous Surgery",
                "Pre-Op Q Symptom Period", "Pre-Op Q Assisted"]
# These hospitals came into our register after both tests. The tests go on without knowing their region.
ADDED_AFTER_THE_TESTS = {"NN804", "NT318", "NT344", "NT3X3", "NT431", "RAN", "RH5"}


@lru_cache
def everything_known(joint, years, taught_by, in_a_test=False):
    """All that was known before the operation in these years: as yes/no columns, and as plain numbers.

    Whoever left out their general health gets the average of the years that a model is taught by.
    """
    rows = records(joint, years)
    items = [c for c in rows if c.startswith(f"{joint.title()} Replacement Pre-Op Q") and not c.endswith("Score")]
    choices = rows[items + ABOUT_PERSON + ["Gender"]].copy()
    # Very few people are under 50 or over 90, so they join the next band.
    choices["Age"] = rows["Age Band"].replace({"20 to 29": "40 to 49", "30 to 39": "40 to 49", "90 to 120": "80 to 89"})
    desks = rows["Provider Code"]
    choices["Region"] = desks.mask(in_a_test & desks.isin(ADDED_AFTER_THE_TESTS)).map(regions())
    ticked = (rows[CONDITIONS] == "1").astype(float)
    health = pd.to_numeric(rows["Pre-Op Q EQ VAS"], errors="coerce").where(lambda s: s <= 100)

    switches = pd.get_dummies(choices, dtype=float).join(ticked)
    average = health[rows["Year"].isin(taught_by)].mean()
    switches["health"], switches["health missing"] = (health.fillna(average) / 100, health.isna().astype(float))

    numbers = choices.drop(columns=["Age", "Region"]).apply(pd.to_numeric, errors="coerce").replace(9, np.nan).join(ticked)
    numbers["Age"] = pd.to_numeric(choices["Age"].str[:2], errors="coerce")
    numbers["health"] = health
    for region in REGIONS.values():
        numbers[region] = (choices["Region"] == region).astype(float)
    return switches, numbers


def full_models(question, taught_by, tested_on):
    """Teach two full models with some years. Return what they would tell everybody in another year."""
    years = (*taught_by, tested_on)
    rows, outcome = answered(question, years)
    first = rows["Year"].isin(taught_by).to_numpy()
    switches, numbers = (known.loc[rows.index].to_numpy()
                         for known in everything_known(question["joint"], years, taught_by, in_a_test=True))
    linear = LogisticRegressionCV(Cs=[0.003, 0.01, 0.03, 0.1, 0.3], cv=4, scoring="neg_brier_score", max_iter=2000)
    trees = HistGradientBoostingClassifier(learning_rate=0.04, max_iter=500, max_leaf_nodes=8, min_samples_leaf=80,
                                           l2_regularization=10, early_stopping=True, random_state=0)
    return {name: model.fit(known[first], outcome[first]).predict_proba(known[~first])[:, 1]
            for name, model, known in (("logistic regression", linear, switches), ("boosted trees", trees, numbers))}


def study(question):
    rows, yes = answered(question, (CHOSEN_ON, TESTED_ON))
    outcome, first = yes.astype(float), (rows["Year"] == CHOSEN_ON).to_numpy()
    learn, truth, order = outcome[first], outcome[~first], question["traits"]
    average = np.full(len(truth), learn.mean())
    coded = codes(rows, order, question)
    share = {"ours": match(pick(coded, first), learn, pick(coded, ~first), order)[0] if order else average}
    if order:
        same = np.column_stack([np.eye(len(trait_bins(t)))[coded[t]] for t in order])
        model = LogisticRegression(C=1.0, max_iter=2000).fit(same[first], learn)
        share["same three answers"] = model.predict_proba(same[~first])[:, 1]
    share |= full_models(question, (CHOSEN_ON,), TESTED_ON)

    names = list(share)
    losses = np.column_stack([(truth - average) ** 2] + [(truth - share[n]) ** 2 for n in names])
    drawn = resample_hospitals(losses, by_hospital(rows["Provider Code"][~first]))
    skill = {n: 1 - losses[:, i + 1].sum() / losses[:, 0].sum() for i, n in enumerate(names)}
    best = max(("logistic regression", "boosted trees"), key=skill.get)
    ours, theirs = names.index("ours") + 1, names.index(best) + 1
    apart = abs(share[best] - share["ours"])
    return question["id"], {
        "skill": {n: points(s) for n, s in skill.items()},
        "best_model": best,
        "gain": points(skill[best] - skill["ours"]),
        "gain_range": interval(100 * (drawn[:, ours] - drawn[:, theirs]) / drawn[:, 0]),
        "usual_difference_in_share": points(apart.mean()),
        "people_10_points_apart": points(np.mean(apart >= 0.10), 0),
        "people_20_points_apart": points(np.mean(apart >= 0.20), 0),
        "furthest_tenth_apart": points(np.percentile(apart, 90)),
    }


def main():
    results = dict(in_parallel(study, tested_questions()))
    goals = {q["id"]: results[q["id"]] for q in tested_questions(["goal"])}
    middle = lambda key: round(np.median([key(r) for r in goals.values()]), 1)
    typical = {
        "ours": middle(lambda r: r["skill"]["ours"]),
        "same_three_answers": middle(lambda r: r["skill"]["same three answers"]),
        "best_full_model": middle(lambda r: r["skill"][r["best_model"]]),
        "gain": middle(lambda r: r["gain"]),
        "usual_difference_in_share": middle(lambda r: r["usual_difference_in_share"]),
        "people_10_points_apart": middle(lambda r: r["people_10_points_apart"]),
    }
    most = sorted(goals, key=lambda q: -goals[q]["gain"])[:3]
    apart = sorted(goals, key=lambda q: -goals[q]["people_10_points_apart"])
    return write(
        "against_model",
        "What a full statistical model gains over counting people who match on up to three answers. Both learn from "
        "2022/23 and are tested on 2023/24.",
        how_to_read={
            "skill": "How much closer the share comes to what people reported than giving everyone the average, "
                     "out of 100.",
            "same three answers": "A logistic regression on the same traits as our rule.",
            "logistic regression, boosted trees": "Two full models. They see all twelve joint answers, the general "
                                                  "health answers, twelve conditions, age, sex and region.",
            "gain": "Skill of the better full model less ours, with the middle 95% when whole hospitals are drawn again.",
            "people_10_points_apart": "Out of 100 people, how many would get a share at least 10 points away from ours.",
        },
        in_plain_words=[
            f"For a typical goal, our rule has skill {typical['ours']} out of 100 and the better full model "
            f"{typical['best_full_model']}.",
            "In points of skill, the full model gains most for " + listed(label(q, goals[q]["gain"]) for q in most) + ".",
            f"The two usually agree to within a few points. The typical difference is "
            f"{typical['usual_difference_in_share']:.0f} points. "
            f"For {label(apart[0])}, {goals[apart[0]]['people_10_points_apart']} in 100 people would get an answer at "
            "least 10 points away from ours.",
            "That is the price of a rule anyone can check. Each of our answers is a count of real people.",
        ],
        typical_goal=typical,
        questions=results,
    )


if __name__ == "__main__":
    print(main())
