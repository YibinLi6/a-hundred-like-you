"""What can we say about the people who are not in the records?

The files hold only people who sent back both forms, so the others can't be compared directly. What
can be compared: hospitals where many people are in the records and hospitals where few are, the same
hospital in years with more and with fewer replies, people who sent the form back but left questions
blank, and people who needed help with it. For each we ask whether people did better or worse than
others who started out alike.
"""
import numpy as np
import pandas as pd

from common import (CHOSEN_ON, COUNTED, LAST, TESTED_ON, answered, by_hospital, codes, in_parallel, interval, like_the_example,
                    match, points, question, questions, read_raw, records, resample_hospitals, write)
from faults import DIFFERENT_PATTERN, doubtful
from participation import england, places

JOINTS = ("knee", "hip")
KNEEL = "knee-kneel"
WORSE = [5, 10, 20]  # points, to try out


# --- who is missing, and since when ----------------------------------------------------------

def where_people_are_lost():
    """From everyone operated on to the rows in the files, first and repeat operations. All but the rows are NHS England's."""
    years = {year: {**england(year), "rows_in_the_files": sum(int((read_raw(joint)["Year"] == year).sum()) for joint in JOINTS)}
             for year in COUNTED}
    total = {step: sum(counts[step] for counts in years.values()) for step in years[LAST]}
    share = lambda number: points(number / total["operated"], 0)
    return years, {
        "never_filled_in_the_first_form": share(total["operated"] - total["filled_in_the_first_form"]),
        "filled_in_the_first_form_only": share(total["filled_in_the_first_form"] - total["returned_it"]),
        "sent_back_both_but_could_not_be_matched": share(total["returned_it"] - total["rows_in_the_files"]),
        "in_the_files": share(total["rows_in_the_files"])}


def seen():
    """Of 100 people with a first operation, how many are in the records, by year and in all."""
    first = lambda year: sum(england(year, f"Primary {joint.title()} Replacement")["operated"] for joint in JOINTS)
    here = lambda year: sum(int((records(joint)["Year"] == year).sum()) for joint in JOINTS)
    return {**{year: here(year) / first(year) for year in COUNTED}, "all": sum(map(here, COUNTED)) / sum(map(first, COUNTED))}


# --- how people did next to others who started out alike -------------------------------------

def gaps(question):
    """For each person: did it or not, less the share the page shows for people who started out alike. In points."""
    rows, yes = answered(question)
    use = ~doubtful(rows["Provider Code"], question["id"])
    rows, outcome, order = rows[use], yes[use].astype(float), question["traits"]
    coded = codes(rows, order, question)
    shown, _, _ = match(coded, outcome, coded, order, leave_one_out=True)
    return question["id"], pd.Series(100 * (outcome - shown), index=rows.index)


def all_gaps():
    """Each goal's gaps, and for each joint the mean over its twelve goals."""
    each = dict(in_parallel(gaps, questions(["goal"])))
    mean = lambda joint: pd.concat([gap for q, gap in each.items() if q.startswith(joint)], axis=1).mean(axis=1)
    return each, {joint: mean(joint).reindex(records(joint).index) for joint in JOINTS}


def usual_gap():
    return all_gaps()[1]


def compared(gap, joint, group):
    """How a group did next to people who started out alike, in points, with a range over hospitals."""
    group = group & gap.notna()
    drawn = resample_hospitals(np.column_stack([np.where(group, gap.fillna(0), 0), group]),
                               by_hospital(records(joint)["Provider Code"]))
    return {"people": int(group.sum()), "points": round(float(gap[group].mean()), 1), "range": interval(drawn[:, 0] / drawn[:, 1])}


def if_as_much_worse(each, unseen):
    """Everyone's figure for each goal, and what it would be if everybody we don't see had done as much worse than people
    who started out alike as those who had help with the second form. Nobody comes closer to not answering than they do."""
    found = {}
    for question in questions(["goal"]):
        rows, yes = answered(question)
        use = ~doubtful(rows["Provider Code"], question["id"])
        helped = each[question["id"]][(rows["Post-Op Q Assisted"] == "1")[use]]
        counted, worse = 100 * float(yes[use].mean()), -float(helped.mean())
        found[question["id"]] = {"counted": points(counted / 100, 0), "it_would_be": points((counted - unseen * worse) / 100, 0),
                                 "lower_by": round(unseen * worse, 1), "had_help": len(helped), "they_did_worse_by": round(worse, 1)}
    return found


# --- hospitals with many and with few people in the records ----------------------------------

def rates():
    """For each hospital and year, out of 100: people in the files, first forms filled in, and second forms returned.

    A few hospitals fill in forms for people operated on elsewhere, which would give more than 100 in 100. Those are
    left blank, and so are second forms where the file does not really count what was sent (see participation.py).
    """
    known = places()
    rows = pd.concat([read_raw(joint)[["Provider Code", "Year"]] for joint in JOINTS]).value_counts().rename_axis(["desk", "year"])
    of_100 = lambda part, whole: (100 * part / whole.where(whole > 0)).where(lambda v: (v > 0) & (v <= 100))
    return pd.DataFrame({"in_the_files": of_100(rows.reindex(known.index), known["operated"]),
                         "first_form": of_100(known["filled_in_the_first_form"], known["operated"]),
                         "returned": known["returned_of_100"]})


def without_means(values, groups):
    """Take out the mean of every group, for several groupings at once."""
    values = pd.Series(values, dtype=float).reset_index(drop=True)
    for _ in range(50 if len(groups) > 1 else 1):
        for group in groups:
            values = values - values.groupby(group).transform("mean")
    return values.to_numpy()


def slope(rate, outcome, desk, groups):
    """By how many points the outcome differs where the rate is 10 in 100 higher, within the groups."""
    x, y = (without_means(v, groups) for v in (rate, outcome))
    sums = np.column_stack([x * y, x * x])
    drawn, total = resample_hospitals(sums, by_hospital(desk)), sums.sum(axis=0)
    return {"points": round(float(10 * total[0] / total[1]), 1), "range": interval(10 * drawn[:, 0] / drawn[:, 1])}


def many_against_few(rows, outcome, rate):
    """People in four equal groups by the rate of their hospital in that year, and what 10 more in 100 go with."""
    use = np.isfinite(rate) & np.isfinite(outcome) & ~rows["Provider Code"].isin(DIFFERENT_PATTERN).to_numpy()
    rate, outcome, desk, year = rate[use], outcome[use], rows["Provider Code"][use].to_numpy(), rows["Year"][use].to_numpy()
    group = pd.qcut(rate, 4, labels=False)
    lowest, highest = group == 0, group == 3
    columns = np.column_stack([outcome * highest, highest, outcome * lowest, lowest])
    difference = lambda t: t[..., 0] / t[..., 1] - t[..., 2] / t[..., 3]
    drawn = difference(resample_hospitals(columns, by_hospital(desk)))
    return {
        "four_groups": [{"of_100": round(float(rate[group == g].mean())), "people": int((group == g).sum()),
                         "points": round(float(outcome[group == g].mean()), 1)} for g in range(4)],
        "highest_less_lowest": {"points": round(float(difference(columns.sum(axis=0))), 1), "range": interval(drawn)},
        "10_more_in_100": {"one_hospital_against_another": slope(rate, outcome, desk, [year]),
                           "same_hospital_from_year_to_year": slope(rate, outcome, desk, [year, desk])}}


def by_rates(each, usual):
    """The same three rates for kneeling, for our example, and for the goals of each joint together."""
    knees, could = answered(question(KNEEL))
    like = like_the_example(knees, question(KNEEL))
    subjects = {"kneeling": (knees, each[KNEEL].to_numpy()), "our_example": (knees[like], 100.0 * could[like]),
                **{f"all_{joint}_goals": (records(joint), usual[joint].to_numpy()) for joint in JOINTS}}
    known, found = rates(), {}
    for rate in known:
        found[rate] = {}
        for name, (rows, outcome) in subjects.items():
            at = pd.MultiIndex.from_frame(rows[["Provider Code", "Year"]]).map(known[rate]).to_numpy(float)
            found[rate][name] = many_against_few(rows, outcome, at)
    return found


def main():
    each, usual = all_gaps()
    years, lost = where_people_are_lost()
    share = seen()
    left_blank = lambda joint: (records(joint)[["Post-Op Q Satisfaction", "Post-Op Q Sucess"]] == "9").any(axis=1)
    blank = {j: compared(usual[j], j, left_blank(j)) for j in JOINTS}
    helped = {j: compared(usual[j], j, records(j)["Post-Op Q Assisted"] == "1") for j in JOINTS}
    helped_before = {j: compared(usual[j], j, records(j)["Pre-Op Q Assisted"] == "1") for j in JOINTS}
    in_year = {year: {j: compared(usual[j], j, records(j)["Year"] == year)["points"] for j in JOINTS} for year in COUNTED}
    step = lambda first, then: {j: round(in_year[then][j] - in_year[first][j], 1) for j in JOINTS}
    rate = by_rates(each, usual)
    known = places().dropna(subset=["returned_of_100"]).groupby(level="year")[["returned_it", "sent_the_second_form"]].sum()
    returned = known["returned_it"] / known["sent_the_second_form"]
    unseen, fell = 1 - share["all"], step(CHOSEN_ON, TESTED_ON)
    supposed = if_as_much_worse(each, unseen)
    typical, kneel = float(np.median([goal["lower_by"] for goal in supposed.values()])), supposed[KNEEL]

    few, *_, many = rate["in_the_files"]["our_example"]["four_groups"]
    same = rate["returned"]["kneeling"]["10_more_in_100"]["same_hospital_from_year_to_year"]
    return write(
        "who_answers",
        "What we can and can't say about people who are not in the records. Points are out of 100, next to people who started "
        "out alike.",
        in_plain_words=[
            f"Of 100 people with a first operation, {points(share['all'], 0)} are in the records.",
            f"Of 100 people operated on, first and repeat, about {lost['never_filled_in_the_first_form']} never filled in the "
            f"first form, before the operation. {lost['filled_in_the_first_form_only']} filled it in, but no second one came "
            f"back. {lost['sent_back_both_but_could_not_be_matched']} sent back both, but these could not be matched to a "
            f"hospital record. {lost['in_the_files']} are in the files. So how it went can have kept at most "
            f"{lost['filled_in_the_first_form_only']} of 100 silent. The others were lost before the operation, or when the "
            "forms were matched.",
            f"Where more people are in the records, the figures are not lower. In our example it is {few['points']:.0f} of 100 "
            f"at hospitals where we see about {few['of_100']} of 100 people, and {many['points']:.0f} where we see about "
            f"{many['of_100']}.",
            "When the same hospital got more forms back in another year, its figures hardly moved. For 10 more of 100 people "
            f"who replied, the one for kneeling moved by {same['points']} points (range {same['range'][0]} to "
            f"{same['range'][1]}).",
            "There is a hint that the others did a little worse. People who sent the second form back but left out how they "
            f"rate the result did worse than people who started out alike, by {abs(blank['knee']['points']):g} points for "
            f"knees and {abs(blank['hip']['points']):g} for hips.",
            f"Replies fell from {points(returned[CHOSEN_ON], 0)} to {points(returned[TESTED_ON], 0)} in 100 people asked, from "
            f"{CHOSEN_ON} to {TESTED_ON}. Results for people who started out alike fell by {abs(fell['knee']):g} points for "
            f"knees and {abs(fell['hip']):g} for hips.",
            f"People who had help with the second form did worse than people who started out alike, too, by "
            f"{abs(helped['knee']['points']):g} points for knees and {abs(helped['hip']['points']):g} for hips. If everybody we "
            f"don't see had done that much worse, everyone's figure would be about {typical:.0f} points lower for a typical "
            f"goal. For kneeling it would be {kneel['it_would_be']:.0f} of 100, and not {kneel['counted']:.0f}.",
            f"If the people we don't see did 10 points worse than the ones we see, the figure for everyone would be about "
            f"{10 * unseen:.0f} points lower than ours.",
        ],
        of_100_people_operated_on={"what": "First and repeat operations, all three years.", **lost},
        from_operation_to_answer={
            "what": "First and repeat operations, knees and hips. The first four numbers are NHS England's own.", **years},
        in_the_records_of_100_first_operations={year: points(value) for year, value in share.items()},
        left_the_overall_questions_blank=blank,
        had_help_with_the_second_form=helped,
        had_help_with_the_first_form=helped_before,
        hospitals_with_many_and_with_few={
            "what": "The rate is worked out for each hospital in each year, out of 100: people in the files of those operated on, "
                    "first forms filled in by those operated on, and second forms returned by those asked, where the file counts "
                    "both. People are in four groups of equal size, from the lowest rate to the highest. Points are next to people "
                    "who started out alike. For our example, women with a disability who could not kneel, they are the figure "
                    "itself.", **rate},
        change_from_one_year_to_the_next={
            "returned_of_100_asked": {year: points(value, 0) for year, value in returned.items()}, "points": fell,
            "points_a_year_later": step(TESTED_ON, LAST)},
        what_if={"of_100_operated_we_do_not_see": points(unseen, 0), "if_they_did_this_many_points_worse": WORSE,
                 "the_figure_for_everyone_would_be_lower_by": [round(worse * unseen, 1) for worse in WORSE]},
        if_everybody_we_do_not_see_had_done_as_much_worse_as_those_who_had_help={
            "what": "Everyone's figure for each goal, of 100, and what it would be then. A supposition, and not a limit: nobody "
                    "knows how the others did.", "a_typical_goal_is_lower_by": round(typical, 1), **supposed},
        what_others_found=[
            {"finding": "In 2009/10, people under 55, people who were not white, people from the poorest areas and people who "
                        "needed help with the first form sent the second one back less often.",
             "source": "Hutchings and others, Health and Quality of Life Outcomes, 2012",
             "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC3344679/"},
            {"finding": "In 19 Dutch hospitals, people who did not answer had had more complications.",
             "source": "Journal of Arthroplasty, 2025", "url": "https://pubmed.ncbi.nlm.nih.gov/38969293/"},
            {"finding": "One British hospital reached many of the people who had not answered. They were as satisfied as the "
                        "others.",
             "source": "Bone and Joint Open, 2022", "url": "https://pubmed.ncbi.nlm.nih.gov/35357243/"},
        ],
    )


if __name__ == "__main__":
    print(main())
