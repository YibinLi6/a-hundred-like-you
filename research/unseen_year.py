"""The figures on the page, tested on 2024/25: a year nobody here had looked at.

What is tested, and when it would have failed, was written down in unseen-year.md before anybody opened the answers. The
catalogue of that moment is kept in data/, so the test stays what it was when the catalogue changes later.

    python research/unseen_year.py            the test
    python research/unseen_year.py rehearse   the same one year earlier, where the results are known

The rehearsal learns from 2022/23, tests on 2023/24, and must give what rule.py and against_model.py give.

After the test we searched the new year for answers that were recorded wrongly. As the plan says, the test is also given
without the ones we found. That part was added later, and the test itself is as it was.
"""
import hashlib
import json
import sys

import numpy as np

from against_model import ABOUT_PERSON, CONDITIONS, full_models
from common import (CHOSEN_ON, HERE, RAW, TESTED_ON, UNSEEN, YEARS, answered, by_hospital, codes, in_parallel,
                    interval, label, listed, match, pick, points, records, resample_hospitals, result, write)
from faults import recommended_leave_out
from rule import gaps, tenths

FIXED = HERE / "data" / "catalogue-tested-on-2024-25.json"
TOO_FAR = 3  # the test has failed if a typical goal is off by more points than this, or if any goal's skill is below 0


def goals():
    """The goals, with their traits and what is left out, as they were when the test was fixed."""
    return [q for q in json.loads(FIXED.read_text(encoding="utf-8"))["questions"] if q["kind"] == "goal"]


# --- before the test -------------------------------------------------------------------------

def check_files():
    """Stop unless the catalogue and the records are the very files that the plan names."""
    plan = (HERE / "unseen-year.md").read_text(encoding="utf-8")
    for path, digits in ((FIXED, 12), (RAW / "hip2425.csv", 64), (RAW / "knee2425.csv", 64)):
        if hashlib.sha256(path.read_bytes()).hexdigest()[:digits] not in plan:
            sys.exit(f"{path} is not the file that unseen-year.md names.")


def check_writing(new):
    """Stop if a column we need is written in a way the earlier years never used. Shows no counts of ordinary answers."""
    strange = []
    for joint in ("knee", "hip"):
        rows = records(joint, tuple(YEARS))
        is_new = (rows["Year"] == new).to_numpy()
        answers = [c for c in rows if c.startswith(f"{joint.title()} Replacement P") and not c.endswith("Score")]
        for column in answers + ABOUT_PERSON + CONDITIONS + ["Gender", "Age Band"]:
            unknown = set(rows[column][is_new]) - set(rows[column][~is_new])
            strange += [f"{joint}, {column}: {sorted(unknown)[:10]}"] if unknown else []
    if strange:
        sys.exit("The new year has values that the earlier years never had:\n    " + "\n    ".join(strange))


# --- the test --------------------------------------------------------------------------------

def study(task):
    """Tell everybody in the new year what the page would say from the known years. Then look at what they reported."""
    question, known_years, new = task
    rows, yes = answered(question, (*known_years, new))
    outcome, known = yes.astype(float), (rows["Year"] != new).to_numpy()
    learn, truth, order = outcome[known], outcome[~known], question["traits"]
    average = learn.mean()
    coded = codes(rows, order, question)
    shown = match(pick(coded, known), learn, pick(coded, ~known), order)[0]
    told = {"ours": shown, **full_models(question, known_years, new)}

    losses = np.column_stack([(truth - average) ** 2] + [(truth - share) ** 2 for share in told.values()])
    drawn = resample_hospitals(losses, by_hospital(rows["Provider Code"][~known]))
    skill = dict(zip(told, 1 - losses[:, 1:].sum(axis=0) / losses[:, 0].sum()))
    groups = tenths(shown, truth)
    off_by, by_chance = gaps(groups)
    return question["id"], {
        "people": {" and ".join(known_years): len(learn), new: len(truth)},
        "everyone": {" and ".join(known_years): points(average), new: points(truth.mean())},
        "off_by": off_by,
        "chance_would_leave": by_chance,
        "skill": points(skill["ours"]),
        "skill_range": interval(100 * (1 - drawn[:, 1] / drawn[:, 0])),
        "skill_below_0": bool(skill["ours"] < 0),
        "skill_of_full_models": {name: points(s) for name, s in skill.items() if name != "ours"},
        "answers_run_from": points(np.percentile(shown, 5), 0),
        "answers_run_to": points(np.percentile(shown, 95), 0),
        "tenths": groups,
    }


def summary(results):
    """The typical goal, and whether the test has failed by the rule in the plan."""
    middle = lambda key: round(np.median([key(r) for r in results.values()]), 1)
    off_by = middle(lambda r: r["off_by"])
    return {
        "typical_goal": {
            "off_by": off_by,
            "chance_would_leave": middle(lambda r: r["chance_would_leave"]),
            "skill": middle(lambda r: r["skill"]),
            "skill_of_better_full_model": middle(lambda r: max(r["skill_of_full_models"].values())),
        },
        "failed": bool(off_by > TOO_FAR or any(r["skill_below_0"] for r in results.values())),
    }


def run(known_years, new):
    return dict(in_parallel(study, [(question, known_years, new) for question in goals()]))


def without_the_faults_found_later(results, known_years, new):
    """The same test without the answers that turned out to be recorded wrongly when we searched the new year."""
    found = {q["id"]: sorted(set(recommended_leave_out(q["id"])) - set(q["leaveOut"])) for q in goals()}
    again = [({**q, "leaveOut": q["leaveOut"] + found[q["id"]]}, known_years, new) for q in goals() if found[q["id"]]]
    changed = dict(in_parallel(study, again))
    return {"left_out_too": {q: codes for q, codes in found.items() if codes}, **summary({**results, **changed}), "goals": changed}


def main(known_years=(CHOSEN_ON, TESTED_ON), new=UNSEEN):
    check_files()
    check_writing(new)
    results = run(known_years, new)
    total = summary(results)
    typical = total["typical_goal"]
    furthest = sorted(results, key=lambda q: -results[q]["off_by"])[:3]
    weakest = min(results, key=lambda q: results[q]["skill"])
    return write(
        "unseen_year",
        "The page's figures, counted from 2022/23 and 2023/24, tested on everybody in 2024/25. The test was fixed in "
        "unseen-year.md before anybody opened the answers of that year.",
        how_to_read={
            "off_by": "People in ten groups by the figure shown: how far it usually was from what a group reported, in points.",
            "skill": "How much closer the figure comes to what people reported than giving everyone the average of the two "
                     "earlier years. 0 is no better, 100 would be perfect foresight.",
            "failed": f"True if the typical goal is off by more than {TOO_FAR} points, or if any goal's skill is below 0.",
        },
        in_plain_words=[
            f"For a typical goal the figure was {typical['off_by']} points off. Chance alone would leave "
            f"{typical['chance_would_leave']}.",
            "Furthest off: " + listed(label(q, f"{results[q]['off_by']} points") for q in furthest) + ".",
            f"The lowest skill of any goal is {results[weakest]['skill']}, for {label(weakest)}.",
        ],
        catalogue_sha256=hashlib.sha256(FIXED.read_bytes()).hexdigest(),
        **total,
        goals=results,
        without_the_faults_found_later=without_the_faults_found_later(results, known_years, new),
    )


# --- the rehearsal ---------------------------------------------------------------------------

def rehearse():
    """The same test one year earlier must give the figures that rule.py and against_model.py have given."""
    results = run((CHOSEN_ON,), TESTED_ON)
    rule, model = result("rule")["questions"], result("against_model")
    typical = summary(results)["typical_goal"]
    pairs = [("typical goal", typical["skill"], model["typical_goal"]["ours"]),
             ("typical goal", typical["skill_of_better_full_model"], model["typical_goal"]["best_full_model"])]
    for q, r in results.items():
        pairs += [(q, r["off_by"], rule[q]["usual_gap"]), (q, r["chance_would_leave"], rule[q]["gap_chance_would_leave"])]
        pairs += [(q, r[k], rule[q][k]) for k in ("people", "everyone", "skill", "skill_range", "tenths",
                                                  "answers_run_from", "answers_run_to")]
        pairs += [(q, s, model["questions"][q]["skill"][name]) for name, s in r["skill_of_full_models"].items()]
    different = [f"{name}: {here} here, {there} there" for name, here, there in pairs if here != there]
    return "\n".join(different) or (f"All {len(pairs)} figures for the {len(results)} goals are the same as in rule.json and "
                                    "against_model.json.")


if __name__ == "__main__":
    print(rehearse() if sys.argv[1:] == ["rehearse"] else main())
