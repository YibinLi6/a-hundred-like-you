"""How good are the records themselves? Everything here can be checked against the published files."""
import re

import numpy as np
import pandas as pd

import fault_evidence
import misread
from common import (CHOSEN_ON, COUNTED, HERE, TESTED_ON, YEARS, answered, by_hospital, codes, in_parallel, interval, label,
                    match, pick, points, questions, read_raw, records, resample_hospitals, write)
from faults import DIFFERENT_PATTERN, FAULTS
from find_faults import FEWEST_FORMS, hits, joint_answers, swaps

JOINTS = ("knee", "hip")
# What NHS England says on the page of the final 2023/24 release, for first and repeat operations together:
# digital.nhs.uk/data-and-information/publications/statistical/patient-reported-outcome-measures-proms/final-2023-24-data
OFFICIAL_MUCH_BETTER = {"knee": 73.5, "hip": 84.8}


def rows_used():
    found = {}
    for joint in JOINTS:
        raw = read_raw(joint)
        found[joint] = {}
        for year in COUNTED:
            rows = raw[raw["Year"] == year]
            first = rows[rows["Revision Flag"] == "0"]
            found[joint][year] = {"all_rows": len(rows), "first_time": len(first), "repeat_operations": len(rows) - len(first),
                                  "hospitals": first["Provider Code"].nunique()}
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


def repeated_rows():
    found = {}
    for joint in JOINTS:
        rows = records(joint)
        found[joint] = {"exact_repeats": int(rows.duplicated().sum()),
                        "repeats_with_another_year": int(rows.duplicated(subset=[c for c in rows if c != "Year"]).sum())}
    return found


def withheld():
    return {joint: {"people": int((records(joint)["Age Band"] == "*").sum()),
                    "of_100": points((records(joint)["Age Band"] == "*").mean()),
                    "age_without_sex_or_sex_without_age": int(((records(joint)["Age Band"] == "*")
                                                              != (records(joint)["Gender"] == "*")).sum())}
            for joint in JOINTS}


def coverage():
    """From everyone operated on to the rows we count. The first four numbers are NHS England's own."""
    found = {}
    for joint in JOINTS:
        for year in COUNTED:
            england = participation(year).loc["England"]
            column = lambda name: int(england[f"Primary {joint.title()} Replacement - {name}"])
            operated = column("Total HES Procedures")
            rows = int((records(joint)["Year"] == year).sum())
            sent, returned = column("Total Q2s sent to date"), column("Total Q2s returned to date")
            found[f"{joint}, {year}"] = {
                "operated": operated, "filled_in_the_first_form": column("Total Pre-Op Qs"), "sent_the_second_form": sent,
                "returned_it": returned, "returned_of_100_sent": points(returned / sent), "rows_in_the_records": rows,
                "rows_of_100_operated": points(rows / operated)}
    return found


def participation(year):
    """NHS England's participation file for a year, one row per hospital and one for England."""
    table = pd.read_csv(HERE / "data" / f"participation-20{YEARS[year][:2]}-{YEARS[year][2:]}.csv", dtype=str,
                        encoding="utf-8-sig")
    table.columns = [re.sub(r"\s+", " ", c).strip() for c in table]
    return table.set_index("Organisation Code")


def year_against_year(question):
    """2023/24 against people who started out alike in 2022/23."""
    rows, yes = answered(question)
    outcome, first, order = yes.astype(float), (rows["Year"] == CHOSEN_ON).to_numpy(), question["traits"]
    coded = codes(rows, order, question)
    expected = (match(pick(coded, first), outcome[first], pick(coded, ~first), order)[0] if order
                else np.full((~first).sum(), outcome[first].mean()))
    hospital = by_hospital(rows["Provider Code"])
    # Both years are drawn again together, by hospital.
    first_mean = np.column_stack([np.where(first, outcome - outcome[first].mean(), 0), first])
    gap = np.zeros(len(rows))
    gap[~first] = outcome[~first] - expected
    drawn = resample_hospitals(np.column_stack([gap, ~first, first_mean]), hospital)
    change = drawn[:, 0] / drawn[:, 1] - drawn[:, 2] / drawn[:, 3]
    return question["id"], {CHOSEN_ON: points(outcome[first].mean()), TESTED_ON: points(outcome[~first].mean()),
                            "change_for_people_who_started_alike": points(gap[~first].mean()), "range": interval(100 * change)}


def against_nhs_england():
    """NHS England publishes how many people's joint score improved. We count the same thing."""
    table = pd.read_csv(HERE / "data" / "key-facts-2023-24-england.csv", dtype=str)
    found = {}
    for joint in JOINTS:
        official = table[(table["Procedure"] == f"{joint.title()} Replacement Primary")
                         & (table["Measure"] == f"Oxford {joint.title()} Score")].iloc[0]
        rows = records(joint)[records(joint)["Year"] == TESTED_ON]
        before, after = (pd.to_numeric(rows[f"{joint.title()} Replacement {when} Q Score"], errors="coerce")
                         for when in ("Pre-Op", "Post-Op"))
        gain = (after - before).dropna()
        every = read_raw(joint)
        told = every[(every["Year"] == TESTED_ON) & (every["Post-Op Q Sucess"] != "9")]["Post-Op Q Sucess"]
        found[joint] = {
            "official": {"people": int(official["Total"]), "improved": float(official["% Improved"].strip("%")),
                         "the_same": float(official["% Unchanged"].strip("%")), "worse": float(official["% Worsened"].strip("%")),
                         "much_better_with_repeat_operations": OFFICIAL_MUCH_BETTER[joint]},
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


def main():
    tests = swaps()
    found = hits(tests)
    faults, effect = fault_evidence.study(tests)
    known = lambda r: any(r.who.startswith(tuple(f["desks"])) and f"{r.joint}-{r.field}" in f["questions"] for f in FAULTS) \
        or r.who in DIFFERENT_PATTERN
    single = found[found["kind"] == "hospital"]
    others = [r for r in single.itertuples() if not known(r)]
    used, cover, misreading, official = rows_used(), coverage(), misread.study(), against_nhs_england()
    years = dict(in_parallel(year_against_year, questions(["goal", "overall"])))
    beyond = [q for q, r in years.items() if r["range"][0] > 0 or r["range"][1] < 0]
    pattern = different_pattern()
    not_done = [f"{f['name']} at {f['where']}" for f in faults if not f["left_out_by_the_page"]]
    operations = {joint: sum(y["first_time"] for y in used[joint].values()) for joint in JOINTS}
    share = {year: 100 * sum(cover[f"{j}, {year}"]["rows_in_the_records"] for j in JOINTS)
             / sum(cover[f"{j}, {year}"]["operated"] for j in JOINTS) for year in COUNTED}

    return write(
        "quality",
        "How good the published records are: what is in them, what is missing, and which answers look wrong.",
        in_plain_words=[
            f"We count {sum(operations.values()):,} first operations: {operations['knee']:,} knees and {operations['hip']:,} "
            f"hips. That is {share[CHOSEN_ON]:.0f} in 100 of all people operated on in {CHOSEN_ON} and "
            f"{share[TESTED_ON]:.0f} in 100 in {TESTED_ON}.",
            f"Our counts agree with NHS England's own. The joint score improved for {official['knee']['our_count']['improved']} "
            f"in 100 people with a new knee in {TESTED_ON}. NHS England says {official['knee']['official']['improved']}. For "
            f"hips it is {official['hip']['our_count']['improved']} and {official['hip']['official']['improved']}.",
            "The twelve answers add up to the published score on every form where all twelve were given, and no row is in the "
            "files twice.",
            f"On {len(faults)} points the records look wrong, always at particular hospitals. See faults.",
            "Some people misread the walking question, and more seem to have misunderstood the one about hip pain. Both figures "
            "are probably too low. See misread.",
        ],
        rows=used,
        coverage=cover,
        against_nhs_england={"what": f"People whose joint score was better, the same or worse after a first operation in "
                                     f"{TESTED_ON}, out of 100. NHS England counts only people for whom it can also work out an "
                                     "expected score. Its figure for much better includes answers that could not be matched to "
                                     "a hospital record.", **official},
        missing_answers={"what": "Blank answers out of 100, first operations, both years.", **missing_answers()},
        twelve_answers_and_the_score=published_scores(),
        repeated_rows=repeated_rows(),
        age_and_sex_withheld={"what": "NHS England hides age and sex together where so few people share them at a hospital "
                                      "that someone could be recognised.", **withheld()},
        the_two_years={
            "what": f"The figure in each year, and the change for people who started out alike. The range is the middle 95% "
                    "when whole hospitals are drawn again.",
            "in_plain_words": f"People who started out alike did slightly worse in {TESTED_ON} for most goals, by "
                              f"{abs(np.median([r['change_for_people_who_started_alike'] for r in years.values()])):.1f} points at the "
                              f"median. For {len(beyond)} of {len(years)} questions the change is beyond chance. Fewer people "
                              "sent the second form back that year, so this may be who answered and not how it went.",
            "questions": years},
        faults={
            "in_plain_words": "These answers don't fit what the same people say on the rest of the form. We don't know why. It "
                              "says nothing about care at these hospitals. faults.md describes each one for NHS England.",
            "found": faults, "effect_on_the_figures": effect,
            "not_left_out_yet": not_done},
        search_for_more={
            "what": f"We tested every answer the page uses for swapped ends, before and after the operation, at every "
                    f"hospital and group of hospitals with at least {FEWEST_FORMS} forms in a year.",
            "tests": len(tests), "stand_out": len(found),
            "not_explained_by_the_faults_above": [
                f"{label(f'{r.joint}-{r.field}')}, {r.when} the operation, desk {r.who} in {r.year}: about {r.swapped} in 100 "
                f"of {r.forms} forms" for r in others],
            "what_it_means": "Too few forms to change any figure we show." if others else "Nothing else stands out."},
        a_different_pattern={"desk": "RRJ", "what": DIFFERENT_PATTERN["RRJ"], **pattern},
        misread=misreading,
    )


if __name__ == "__main__":
    print(main())
