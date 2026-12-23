"""How good are the records themselves? Everything here can be checked against the published files."""
import numpy as np
import pandas as pd

import fault_evidence
import misread
from common import (COUNTED, HERE, LAST, TESTED_ON, YEARS, OneLine, answered, codes, fingerprint, label, match, pick, points,
                    question, questions, read_raw, records, spelled, write)
from faults import DIFFERENT_PATTERN, FAULTS
from find_faults import FEWEST_FORMS, hits, joint_answers, swaps
from participation import england

JOINTS = ("knee", "hip")
# Of 100 people who said how the operation went, how many said "much better", first and repeat operations together. This is
# from the pages of the final releases: digital.nhs.uk/data-and-information/publications/statistical/
# patient-reported-outcome-measures-proms/final-2023-24-data, and final-2024-25-data for the last year.
OFFICIAL_MUCH_BETTER = {TESTED_ON: {"knee": 73.5, "hip": 84.8}, LAST: {"knee": 72.8, "hip": 85.8}}


def rows_used():
    found = {}
    for joint in JOINTS:
        raw = read_raw(joint)
        found[joint] = {}
        for year in COUNTED:
            rows = raw[raw["Year"] == year]
            first = rows[rows["Revision Flag"] == "0"]
            operated = england(year, f"Primary {joint.title()} Replacement")["operated"]
            found[joint][year] = {"all_rows": len(rows), "first_time": len(first), "repeat_operations": len(rows) - len(first),
                                  "hospitals": first["Provider Code"].nunique(), "first_operations_in_england": operated,
                                  "of_100_in_the_records": points(len(first) / operated)}
    return found


def missing_answers():
    """Blank answers, out of 100, for every question and for what the page asks about the person."""
    about = {"disability": "Pre-Op Q Disability", "anxious": "Pre-Op Q Anxiety", "long": "Pre-Op Q Symptom Period",
             "living alone": "Pre-Op Q Living Arrangements"}
    found = {}
    for q in questions():
        rows = records(q["joint"])
        found[q["id"]] = {"after": points((~rows[q["after"]].isin(q["levels"])).mean())}
        if q["before"]:
            found[q["id"]]["before"] = points((~rows[q["before"]].isin(q["levels"])).mean())
    for joint in JOINTS:
        found[f"{joint}, about the person"] = {name: points((records(joint)[column] == "9").mean())
                                               for name, column in about.items()}
    return found


def published_scores():
    """Do the twelve answers add up to the score in the file?"""
    found = {}
    for joint in JOINTS:
        for when, name in (("Pre-Op", "before"), ("Post-Op", "after")):
            answers = joint_answers(joint, when)
            score = pd.to_numeric(records(joint)[f"{joint.title()} Replacement {when} Q Score"], errors="coerce")
            full = answers.notna().all(axis=1)
            found[f"{joint}, {name}"] = {
                "all_twelve_answered": int(full.sum()), "add_up_to_the_score": int((answers.sum(axis=1) == score)[full].sum()),
                "some_blank": int((~full).sum()), "of_these_without_a_score": int(score[~full].isna().sum())}
    return found


def in_two_years(rows):
    """Which rows are also in the file of another year.

    Everything is compared that a patient or a hospital wrote. Age and sex may be hidden in one year and not in the
    other, and the scores that NHS England predicts are worked out anew each year.
    """
    form = fingerprint(rows, [c for c in rows if c not in ("Year", "Age Band", "Gender") and "Predicted" not in c])
    return rows["Year"].groupby(form).transform("nunique") > 1


def repeated_rows():
    found = {}
    for joint in JOINTS:
        rows = records(joint)
        twice = rows[in_two_years(rows)]
        found[joint] = {"twice_in_one_year": int(rows.duplicated().sum()), "in_the_files_of_two_years": len(twice) // 2,
                        "years": sorted(twice["Year"].unique()), "hospitals": twice["Provider Code"].nunique()}
    return found


def withheld():
    return {joint: {"people": int((records(joint)["Age Band"] == "*").sum()),
                    "of_100": points((records(joint)["Age Band"] == "*").mean()),
                    "age_without_sex_or_sex_without_age": int(((records(joint)["Age Band"] == "*")
                                                              != (records(joint)["Gender"] == "*")).sum())}
            for joint in JOINTS}


def against_nhs_england(year):
    """NHS England publishes how many people's joint score improved. We count the same thing."""
    start, end = YEARS[year][:2], YEARS[year][2:]
    table = pd.read_csv(HERE / "data" / f"key-facts-20{start}-{end}-england.csv", dtype=str)
    found = {}
    for joint in JOINTS:
        official = table[(table["Procedure"] == f"{joint.title()} Replacement Primary")
                         & (table["Measure"] == f"Oxford {joint.title()} Score")].iloc[0]
        rows = records(joint)[records(joint)["Year"] == year]
        before, after = (pd.to_numeric(rows[f"{joint.title()} Replacement {when} Q Score"], errors="coerce")
                         for when in ("Pre-Op", "Post-Op"))
        gain = (after - before).dropna()
        every = read_raw(joint)
        told = every[(every["Year"] == year) & (every["Post-Op Q Sucess"] != "9")]["Post-Op Q Sucess"]
        found[joint] = {
            "official": {"people": int(official["Total"]), "improved": float(official["% Improved"].strip("%")),
                         "the_same": float(official["% Unchanged"].strip("%")), "worse": float(official["% Worsened"].strip("%")),
                         "much_better_with_repeat_operations": OFFICIAL_MUCH_BETTER[year][joint]},
            "our_count": {"people": len(gain), "improved": points((gain > 0).mean()), "the_same": points((gain == 0).mean()),
                          "worse": points((gain < 0).mean()), "much_better_with_repeat_operations": points((told == "1").mean())}}
    return found


def different_pattern():
    """At RRJ: how often one form gives the same answer twelve times, and how often two forms agree."""
    found = {}
    for joint in JOINTS:
        desk = records(joint)["Provider Code"]
        there = desk.isin(DIFFERENT_PATTERN)
        after, before = joint_answers(joint, "Post-Op"), joint_answers(joint, "Pre-Op")
        full = after.notna().all(axis=1)
        flat = full & (after.nunique(axis=1) == 1)
        not_best = flat & (after.iloc[:, 0] < 4)
        both = pd.concat([before, after], axis=1)
        twins = both.assign(desk=desk).duplicated(keep=False) & both.notna().all(axis=1)
        found[joint] = {
            "forms_there": int(there.sum()),
            "same_answer_twelve_times_of_100": {"there": points(flat[there & full].mean()),
                                                "elsewhere": points(flat[~there & full].mean())},
            "the_same_but_not_the_best_of_100": {"there": points(not_best[there & full].mean(), 2),
                                                 "elsewhere": points(not_best[~there & full].mean(), 2)},
            "all_24_answers_like_another_form_at_the_hospital": {"there": int(twins[there].sum()),
                                                                 "elsewhere": int(twins[~there].sum())},
        }
    return found


def not_explained(found):
    """What else the search for swapped answers has brought up, and how far a figure would move without those hospitals."""
    known = lambda r: any(r.who.startswith(tuple(f["desks"])) and f"{r.joint}-{r.field}" in f["questions"] for f in FAULTS) \
        or r.who in DIFFERENT_PATTERN
    others = [r for r in found.itertuples() if not known(r)]
    lines = [f"{label(f'{r.joint}-{r.field}')}, {r.when} the operation, codes starting with {r.who}, {r.year}: about "
             f"{r.swapped} in 100 of {r.forms:,} forms" for r in others]
    moves = []
    for question_id in {f"{r.joint}-{r.field}" for r in others}:
        q = question(question_id)
        rows, yes = answered(q)
        coded, outcome = codes(rows, q["traits"], q), yes.astype(float)
        odd = tuple(r.who for r in others if f"{r.joint}-{r.field}" == question_id)
        stay = ~rows["Provider Code"].str.startswith(odd).to_numpy()
        moves.append(abs(outcome[stay].mean() - outcome.mean()))
        if q["traits"]:
            now, then = (match(pick(coded, use), outcome[use], coded, q["traits"])[0] for use in (np.ones(len(rows), bool), stay))
            moves.append(abs(then - now).max())
    return lines, points(max(moves, default=0))


def main():
    tests = swaps()
    found = hits(tests)
    faults, effect = fault_evidence.study(tests)
    others, most = not_explained(found)
    used, misreading = rows_used(), misread.study()
    official, year_before = against_nhs_england(LAST), against_nhs_england(TESTED_ON)
    twice = repeated_rows()
    not_done = [f"{f['name']} at {f['where']}" for f in faults if not f["left_out_by_the_page"]]
    operations = {joint: sum(y["first_time"] for y in used[joint].values()) for joint in JOINTS}
    in_england = sum(y["first_operations_in_england"] for joint in JOINTS for y in used[joint].values())

    return write(
        "quality",
        "How good the published records are: what is in them, what is missing, and which answers look wrong.",
        in_plain_words=[
            f"We count {sum(operations.values()):,} first operations in three years: {operations['knee']:,} knees and "
            f"{operations['hip']:,} hips. That is {points(sum(operations.values()) / in_england, 0)} in 100 of all people "
            "operated on.",
            "Our counts agree with NHS England's own. The joint score improved for "
            f"{official['knee']['our_count']['improved']} in 100 people with a new knee in {LAST}. NHS England says "
            f"{official['knee']['official']['improved']}. For hips it is {official['hip']['our_count']['improved']} and "
            f"{official['hip']['official']['improved']}.",
            "The twelve answers add up to the published score on every form where all twelve were given.",
            f"{sum(t['in_the_files_of_two_years'] for t in twice.values())} first operations are in the files of two years and "
            "count twice. That is too few to change a figure.",
            f"On {spelled(len(faults))} points the records look wrong, always at particular hospitals. See faults.",
            "Some people misread the walking question, and more seem to have misunderstood the one about hip pain. Both "
            "figures are probably too low. See misread.",
        ],
        rows=used,
        against_nhs_england={"what": f"People whose joint score was better, the same or worse after a first operation in "
                                     f"{LAST}, out of 100. NHS England counts only people for whom it can also work out an "
                                     "expected score. Its figure for much better includes answers that could not be matched to "
                                     "a hospital record.",
                             "year": LAST, **official, "the_year_before": {"year": TESTED_ON, **year_before}},
        missing_answers={"what": "Blank answers out of 100, first operations, all years.", **missing_answers()},
        twelve_answers_and_the_score=published_scores(),
        repeated_rows={"what": "First operations that are in the files twice. Numbers are compared as numbers, because 2022/23 "
                               "writes 48.000 and the later years write 48.", **twice},
        age_and_sex_withheld={"what": "NHS England hides age and sex together where so few people share them at a hospital "
                                      "that someone could be recognised.", **withheld()},
        faults={
            "in_plain_words": "These answers don't fit what the same people say on the rest of the form. We don't know why. It "
                              "says nothing about care at these hospitals. faults.md describes each one for NHS England.",
            "found": faults, "effect_on_the_figures": effect,
            "not_left_out_yet": not_done},
        search_for_more={
            "what": f"We tested every answer the page uses for swapped ends, before and after the operation, at every "
                    f"hospital and group of hospitals with at least {FEWEST_FORMS} forms in a year.",
            "tests": len(tests), "stand_out": len(found),
            "not_explained_by_the_faults_above": others,
            "leaving_them_out_would_move_no_figure_by_more_than": most},
        a_different_pattern={"desk": "RRJ", "what": DIFFERENT_PATTERN["RRJ"], **pattern_by_joint(different_pattern())},
        misread=misreading,
    )


def pattern_by_joint(pattern):
    """Each measure on one line."""
    return {joint: {name: OneLine(value) if isinstance(value, dict) else value for name, value in found.items()}
            for joint, found in pattern.items()}


if __name__ == "__main__":
    print(main())
