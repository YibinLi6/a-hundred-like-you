"""What can we say about the people who did not answer?

The files hold only people who sent back both forms, so the others can't be compared directly.
What can be compared: people who sent the form back but left questions blank, people who needed
help with it, hospitals with many and with few replies, and two years with very different numbers
of replies. For each we ask whether people did better or worse than others who started out alike.
"""
import numpy as np
import pandas as pd

from common import (CHOSEN_ON, COUNTED, OFFERED, TESTED_ON, answered, by_hospital, codes, in_parallel, interval, match,
                    points, questions, records, resample_hospitals, write)
from faults import DIFFERENT_PATTERN, doubtful
from quality import coverage, participation

JOINTS = ("knee", "hip")


def gaps(question):
    """For each person: did it or not, less the share the page shows for people who started out alike."""
    rows, yes = answered(question)
    use = ~doubtful(rows["Provider Code"], question["id"])
    rows, outcome, order = rows[use], yes[use].astype(float), question["traits"]
    coded = codes(rows, order, question)
    shown, _, _ = match(coded, outcome, coded, order, leave_one_out=True)
    return question["joint"], pd.Series(100 * (outcome - shown), index=rows.index, name=question["id"])


def usual_gap():
    """Each person's gap averaged over the twelve goals of their joint, by joint."""
    found = in_parallel(gaps, questions(["goal"]))
    return {joint: pd.concat([g for j, g in found if j == joint], axis=1).mean(axis=1).reindex(records(joint).index)
            for joint in JOINTS}


def compared(gap, joint, group):
    """How a group did next to people who started out alike, in points, with a range over hospitals."""
    group = group & gap.notna()
    drawn = resample_hospitals(np.column_stack([np.where(group, gap.fillna(0), 0), group]),
                               by_hospital(records(joint)["Provider Code"]))
    return {"people": int(group.sum()), "points": round(float(gap[group].mean()), 1), "range": interval(drawn[:, 0] / drawn[:, 1])}


def by_replies(gap):
    """Hospitals in four groups by how many of the people operated on there are in the records."""
    places = []
    for joint in JOINTS:
        for year in COUNTED:
            rows = records(joint)
            use = (rows["Year"] == year) & ~rows["Provider Code"].isin(DIFFERENT_PATTERN) & gap[joint].notna()
            place = gap[joint][use].groupby(rows["Provider Code"][use]).agg(["mean", "size"])
            operated = participation(year)[f"Primary {joint.title()} Replacement - Total HES Procedures"]
            place["seen"] = 100 * place["size"] / pd.to_numeric(operated, errors="coerce").reindex(place.index)
            places.append(place.assign(kind=f"{joint} {year}", desk=place.index))
    places = pd.concat(places)
    # A few hospitals fill in forms for people operated on elsewhere, which would give more than 100 in 100.
    places = places[(places["size"] >= OFFERED) & (places["seen"] <= 100)]

    groups = []
    for _, part in places.groupby(pd.qcut(places["seen"], 4, labels=False)):
        groups.append({"in_the_records_of_100": [round(part["seen"].min()), round(part["seen"].max())],
                       "hospitals": len(part), "people": int(part["size"].sum()),
                       "points": round(float(np.average(part["mean"], weights=part["size"])), 1)})

    # The slope within each joint and year, so that differences between those don't count.
    centred = places[["seen", "mean"]] - places.groupby("kind")[["seen", "mean"]].transform("mean")
    size = places["size"].to_numpy()
    sums = np.column_stack([size * centred["seen"] * centred["mean"], size * centred["seen"] ** 2])
    drawn = resample_hospitals(sums, by_hospital(places["desk"]))
    return {"four_groups": groups,
            "points_for_10_more_in_100": {"points": round(float(10 * sums[:, 0].sum() / sums[:, 1].sum()), 1),
                                          "range": interval(10 * drawn[:, 0] / drawn[:, 1])}}


def main():
    gap = usual_gap()
    cover = coverage()
    blank = {j: compared(gap[j], j, (records(j)[["Post-Op Q Satisfaction", "Post-Op Q Sucess"]] == "9").any(axis=1)) for j in JOINTS}
    helped = {j: compared(gap[j], j, records(j)["Post-Op Q Assisted"] == "1") for j in JOINTS}
    helped_before = {j: compared(gap[j], j, records(j)["Pre-Op Q Assisted"] == "1") for j in JOINTS}
    later = {j: compared(gap[j], j, records(j)["Year"] == TESTED_ON)["points"]
             - compared(gap[j], j, records(j)["Year"] == CHOSEN_ON)["points"] for j in JOINTS}
    replies = by_replies(gap)

    total = lambda key, years=COUNTED: sum(cover[f"{j}, {y}"][key] for j in JOINTS for y in years)
    seen = {y: total("rows_in_the_records", [y]) / total("operated", [y]) for y in COUNTED}
    returned = {y: total("returned_it", [y]) / total("sent_the_second_form", [y]) for y in COUNTED}
    unseen = 1 - total("rows_in_the_records") / total("operated")
    slope = replies["points_for_10_more_in_100"]

    return write(
        "who_answers",
        "What we can and can't say about people who did not answer. Points are out of 100, averaged over the twelve goals of "
        "a joint, next to people who started out alike.",
        in_plain_words=[
            f"We see {points(seen[CHOSEN_ON], 0)} in 100 of the people who had a first operation in {CHOSEN_ON}, and "
            f"{points(seen[TESTED_ON], 0)} in 100 in {TESTED_ON}. Some never got a form, some did not send it back, and some "
            "forms could not be matched to a hospital record.",
            "The files hold only people who sent back both forms. So nobody can check from these files how the others did.",
            f"There is a hint that they did a little worse. People who sent the second form back but left out how they rate "
            f"the result did worse than people who started out alike, by {abs(blank['knee']['points'])} points for knees and "
            f"{abs(blank['hip']['points'])} for hips.",
            f"There is no sign that few replies make a hospital look better. Where 10 more in 100 people are in the records, "
            f"results are {abs(slope['points'])} points {'better' if slope['points'] > 0 else 'worse'} "
            f"(range {slope['range'][0]} to {slope['range'][1]}).",
            f"Replies fell from {points(returned[CHOSEN_ON], 0)} to {points(returned[TESTED_ON], 0)} in 100 people asked. Results "
            f"for people who started out alike fell by {abs(np.mean(list(later.values()))):.1f} points. So losing many replies "
            "did not move the figures much.",
            f"If the people we don't see did 10 points worse than the ones we see, the figure for everyone would be about "
            f"{10 * unseen:.0f} points lower than ours.",
        ],
        from_operation_to_answer={
            "note": f"In {TESTED_ON} the records hold more people than NHS England's own table counts as having returned the "
                    "second form. We don't know why.",
            "what": "First operations. The first four numbers are NHS England's own.", **cover},
        left_the_overall_questions_blank=blank,
        had_help_with_the_second_form=helped,
        had_help_with_the_first_form=helped_before,
        hospitals_with_more_and_fewer_replies=replies,
        change_from_one_year_to_the_next={
            "returned_of_100_asked": {y: points(returned[y]) for y in COUNTED},
            "points": {j: round(v, 1) for j, v in later.items()}},
        what_if={"of_100_operated_we_do_not_see": points(unseen, 0),
                 "if_they_did_this_many_points_worse": [5, 10, 20],
                 "the_figure_for_everyone_would_be_lower_by": [round(worse * unseen, 1) for worse in (5, 10, 20)]},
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
