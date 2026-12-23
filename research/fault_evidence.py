"""The evidence for each line of faults.py, and what leaving the faulty answers out changes.

Used by quality.py. Each function gives plain sentences with numbers counted from the records.
`swaps` is the table that find_faults.py makes.
"""
import numpy as np
import pandas as pd

from common import (CHOSEN_ON, COUNTED, LAST, TESTED_ON, codes, label, listed, match, not_answered, pick, points, question,
                    records, trait_bins)
from faults import FAULTS, doubtful
from find_faults import joint_answers
from misread import GOOD, NEARLY_ALL, WORST

# What the column for "much better" holds at NT3 and NT4: 1 for no complication, or one of these.
COMPLICATIONS = {"2": "Post-Op Q Allergy", "3": "Post-Op Q Urine", "4": "Post-Op Q Bleeding", "5": "Post-Op Q Wound"}
SUCCESS, RESULT = "Post-Op Q Sucess", "Post-Op Q Satisfaction"  # spelled like this in the files
NEARLY_PERFECT = 44  # of 48 points
JOINTS = ("knee", "hip")


def at(start, year=None):
    """Rows of the hospitals whose codes begin like this, as a function of the joint."""
    def rows(joint):
        here = records(joint)["Provider Code"].str.startswith(start)
        return here & (records(joint)["Year"] == year) if year else here
    return rows


def elsewhere(joint):
    """Hospitals where neither the worries nor the overall answers are in doubt."""
    return ~at(("NT3", "NT4", "RGR", "RRJ"))(joint)


def in_100(mask, digits=0):
    return f"{100 * mask.mean():.{digits}f} in 100"


def score_after(joint):
    return pd.to_numeric(records(joint)[f"{joint.title()} Replacement Post-Op Q Score"], errors="coerce")


def swapped_knee(swaps):
    answers = joint_answers("knee", "Post-Op")
    fine = answers["giveway"].notna() & ((answers.drop(columns="giveway") >= GOOD).sum(axis=1) >= NEARLY_ALL)
    worst = answers["giveway"] == WORST
    group = {year: worst[fine & at("NVC", year)("knee")] for year in COUNTED}
    trust, others = worst[fine & at("RCB")("knee")], worst[fine & ~at(("NVC", "RCB"))("knee")]
    fits = swaps.query("joint == 'knee' and field == 'giveway'").set_index(["when", "who", "year"])["swapped"]
    return [
        f"Take people who are fine in at least {NEARLY_ALL} of the other eleven answers. Hardly any of them say that the knee "
        f"feels all the time as if it might give way: {in_100(others, 2)} elsewhere. At NVC it is "
        + listed(f"{100 * said.mean():.0f} in {year}" for year, said in group.items())
        + f". At RCB it is {int(trust.sum())} of {len(trust)} people.",
        "The answers from NVC fit best if they are the wrong way round on "
        + listed(f"{fits['after', 'NVC', year]} in 100 forms of {year}" for year in COUNTED)
        + f", and those from RCB on {fits['after', 'RCB', LAST]} in 100 of {LAST}.",
        f"In {LAST} it is the same at NVC before the operation, on {fits['before', 'NVC', LAST]} in 100 forms. In the years "
        "before, those answers look sound.",
    ]


def swapped_hip(swaps):
    five = swaps.query("joint == 'hip' and field in ['sudden', 'night', 'stand', 'limp', 'work']")
    then, later = five[five["year"] == CHOSEN_ON], five[(five["year"] != CHOSEN_ON) & (five["who"] == "NVC")]
    group, single = then[then["who"] == "NVC"], then[(then["kind"] == "hospital") & (then["when"] == "before")]
    single = single[single["who"].str.startswith("NVC")]
    worst = single.groupby("who")["swapped"].mean().nlargest(4).index
    before, after = group[group["when"] == "before"]["swapped"], group[group["when"] == "after"]["swapped"]
    at_worst = single[single["who"].isin(worst)]["swapped"]
    return [
        f"In {CHOSEN_ON} the answers from before the operation fit best if they are the wrong way round on {before.min()} to "
        f"{before.max()} in 100 forms, and those from after it on about {after.mean():.0f} in 100.",
        f"It is strongest at {listed(sorted(worst))}, with {at_worst.min()} to {at_worst.max()} in 100.",
        f"In {listed(y for y in COUNTED if y != CHOSEN_ON)} there is no sign of it: the best fit is {later['swapped'].max()} "
        "in 100 at most. The other seven questions about the hip look sound in all years.",
    ]


def complications(place):
    """Forms at a place with something in the column for much better.

    Gives how many report a complication, for how many of these the column holds its number, and how
    many forms with all four complications left blank hold a 1.
    """
    some = fits = ones = 0
    for joint in JOINTS:
        rows = records(joint)[place(joint) & (records(joint)[SUCCESS] != "9")]
        ticked = pd.DataFrame({number: rows[column] == "1" for number, column in COMPLICATIONS.items()})
        said = ticked.any(axis=1)
        some += int(said.sum())
        fits += int(sum((ticked[number] & (rows[SUCCESS] == number)).sum() for number in COMPLICATIONS))
        ones += int((rows[SUCCESS] == "1")[(rows[list(COMPLICATIONS.values())] == "9").all(axis=1)].sum())
    return some, fits, ones


def number_of_a_complication(_):
    then, now, nt4 = (complications(at(*place)) for place in (("NT3", CHOSEN_ON), ("NT3", TESTED_ON), ("NT4", TESTED_ON)))
    last, usual = complications(at(("NT3", "NT4"), LAST)), complications(elsewhere)
    blank = lambda joint: (records(joint)[list(COMPLICATIONS.values())] == "9").all(axis=1) & (records(joint)[SUCCESS] != "9")
    forms = sum(int((blank(j) & (at("NT3")(j) | at("NT4", TESTED_ON)(j))).sum()) for j in JOINTS)
    goes_with = lambda place: -score_after("knee")[place("knee")].corr(
        pd.to_numeric(records("knee")[SUCCESS]).where(lambda v: v <= 5)[place("knee")])
    share = lambda found: f"{100 * found[1] / found[0]:.0f} in 100"
    return [
        "Where the answer to \"much better\" should be, the column holds 1 if no complication was reported, 2 for a drug "
        "reaction, 3 for trouble passing water, 4 for bleeding and 5 for the wound. Read as an answer, 1 means much better "
        "and 5 much worse.",
        f"At NT3 in {CHOSEN_ON} it holds the number of the complication for {then[1]} of the {then[0]} people who reported "
        f"one. In {TESTED_ON} it does for {share(now)} at NT3 and {share(nt4)} at NT4. Elsewhere the two agree for "
        f"{share(usual)}, by coincidence, and in {LAST} for {share(last)} at NT3 and NT4.",
        f"Of the {forms:,} forms there with all four complications left blank, {then[2] + now[2] + nt4[2]:,} hold a 1.",
        f"At NT3 in {CHOSEN_ON} the column hardly goes with how the knee was: the correlation with the score is "
        f"{goes_with(at('NT3', CHOSEN_ON)):.2f}. Elsewhere it is {goes_with(elsewhere):.2f}.",
    ]


def blank_and_yes(place):
    """Of the answers about the four complications: how many are blank, and how many of the others are a yes."""
    values = pd.concat([records(j).loc[place(j), list(COMPLICATIONS.values())].stack() for j in JOINTS])
    return f"{in_100(values == '9')} answers are blank and {in_100(values[values != '9'] == '1')} of the others are a yes"


def blank_noes(_):
    return [f"{name} in {year}: {blank_and_yes(at(start, year))}." for name, start, year in
            (("NT3", "NT3", CHOSEN_ON), ("NT3", "NT3", TESTED_ON), ("NT4", "NT4", TESTED_ON), ("NT3 and NT4", ("NT3", "NT4"), LAST))
            ] + [f"Elsewhere {blank_and_yes(elsewhere)}."]


def drug_reactions(_):
    lines = []
    for joint in JOINTS:
        told = records(joint)["Post-Op Q Allergy"].loc[lambda v: v != "9"]
        here, others = told[at("RGR")(joint)[told.index]], told[elsewhere(joint)[told.index]]
        by_year = [100 * (told[at("RGR", year)(joint)[told.index]] == "1").mean() for year in COUNTED]
        lines.append(f"{joint.title()}: {in_100(here == '1')} of the {len(here)} people there report a reaction to a drug, "
                     f"{min(by_year):.0f} to {max(by_year):.0f} in each year. Elsewhere it is {in_100(others == '1')}.")
    return lines


def nearly_perfect_and_little_better(_):
    lines = []
    for joint in JOINTS:
        perfect = score_after(joint) >= NEARLY_PERFECT
        here, others = (records(joint)[perfect & place(joint)] for place in (at("RRJ"), elsewhere))
        said = lambda rows, column, values: in_100(rows[column][rows[column] != "9"].isin(values))
        last = here["Year"] == LAST
        lines.append(
            f"{joint.title()}: {len(here):,} people there have a nearly perfect score ({NEARLY_PERFECT} or more of 48). Up to "
            f"{TESTED_ON} only {said(here[~last], SUCCESS, ['1'])} of them are down as much better, and in {LAST} "
            f"{said(here[last], SUCCESS, ['1'])}, against {said(others, SUCCESS, ['1'])} elsewhere. "
            f"{said(here, RESULT, ['1', '2'])} call the result excellent or very good, against "
            f"{said(others, RESULT, ['1', '2'])} elsewhere.")
    return lines


EVIDENCE = [swapped_knee, swapped_hip, number_of_a_complication, blank_noes, drug_reactions, nearly_perfect_and_little_better]


def effect(question_id):
    """The figure with every answer and without the faulty ones, for everyone and for a visitor."""
    q = question(question_id)
    rows, order = records(q["joint"]), q["traits"]
    rows = rows[rows[q["after"]].isin(q["levels"])]
    yes, sound = rows[q["after"]].isin(q["counted"]).to_numpy(float), ~doubtful(rows["Provider Code"], question_id)
    result = {"with_every_answer": points(yes.mean()), "without_the_faulty": points(yes[sound].mean()),
              "answers_left_out": int((~sound).sum())}
    if order:
        coded = codes(rows, order, q)
        every, without = match(coded, yes, coded, order)[0], match(pick(coded, sound), yes[sound], coded, order)[0]
        gave_all = np.all([coded[t] != not_answered(t) for t in order], axis=0)
        most = np.argmax(np.where(gave_all, abs(without - every), 0))
        result["largest_change_for_a_visitor"] = {
            **{t: trait_bins(t)[coded[t][most]] for t in order},
            "from": points(every[most], 0), "to": points(without[most], 0)}
    return result


def study(swaps):
    found = []
    for fault, evidence in zip(FAULTS, EVIDENCE):
        out = all(set(fault["desks"]) <= set(question(q)["leaveOut"]) for q in fault["questions"])
        found.append({
            "name": fault["name"], "where": fault["where"], "what": fault["what"], "desks_starting_with": fault["desks"],
            "evidence": evidence(swaps), "left_out_by_the_page": out,
            "what_to_do": f"The page {'leaves' if out else 'does not yet leave'} these hospitals out for "
                          f"{listed(label(q) for q in fault['questions'])}."})
    return found, {q: effect(q) for q in dict.fromkeys(q for fault in FAULTS for q in fault["questions"])}
