"""Does it matter how a hospital collects the second form?

At most hospitals about half of the second forms come back. At some, NHS England's participation file
has exactly as many down as sent as came back, so they must count in another way. Their forms differ
too: hardly any question is left blank, and the health score from 0 to 100 is more often a number
like 73. That is what one would expect of a form on a screen, but the files don't say how a form was
filled in. Here such places have "the other way".

We compare what people report there with people who started out alike at the usual places. Then we
follow the hospitals that changed to the other way. Used by hospital_spread.py and watch_out.py.
"""
import numpy as np
import pandas as pd

from common import (CHOSEN_ON, COUNTED, LAST, answered, before_the_last, by_hospital, codes, in_parallel, interval, label,
                    like_the_example, listed, match, pick, points, questions, records, resample_hospitals, write)
from faults import DIFFERENT_PATTERN, doubtful
from find_faults import joint_answers
from participation import places

JOINTS = ("knee", "hip")
FEWEST = 15  # forms a hospital needs in the first and in the last year to be followed
CLEAR = 3.1  # standard errors; with 24 goals, chance alone passes this for any of them in one of 20 studies
CHANGED = ("NT2", "NT4", "NTP", "NVC")  # private groups in which hospitals changed to the other way


def other_way(rows):
    """For each form: 1 if its hospital had the other way that year, 0 for the usual way, blank if we can't tell."""
    known = places()
    way = known["all_back"].astype(float).where(known["all_back"] | known["returned_of_100"].notna())
    return pd.MultiIndex.from_frame(rows[["Provider Code", "Year"]]).map(way).to_numpy(float)


def where():
    """How many places have the other way in each year, which ones, and how many of the forms come from them."""
    known, found = places(), {}
    for year in COUNTED:
        here = known.xs(year, level="year")
        way = np.concatenate([other_way(records(joint))[records(joint)["Year"] == year] for joint in JOINTS])
        found[year] = {"hospitals": int(here["all_back"].sum()), "of": int(here["sent_the_second_form"].ge(20).sum()),
                       "of_100_forms": points(np.mean(way == 1), 0), "codes": sorted(here.index[here["all_back"]])}
    return found


def mostly_the_other_way():
    """Hospitals where at least half of the forms we count were collected the other way."""
    both = [records(joint) for joint in JOINTS]
    forms = pd.concat([pd.DataFrame({"desk": rows["Provider Code"], "other": other_way(rows) == 1}) for rows in both])
    share = forms.groupby("desk")["other"].mean()
    return sorted(share.index[share >= .5])


def signs():
    """How the second forms look where the way is the usual one, and where it is the other."""
    parts = []
    for joint in JOINTS:
        rows, answers = records(joint), joint_answers(joint, "Post-Op")
        score = pd.to_numeric(rows["Post-Op Q EQ VAS"], errors="coerce").where(lambda v: v <= 100)
        parts.append(pd.DataFrame({"way": other_way(rows), "nhs": rows["Provider Code"].str.startswith("R"),
                                   "blank": answers.isna().any(axis=1) | score.isna(),
                                   "uneven": (score % 5 != 0).astype(float).where(score.notna())}))
    forms, found = pd.concat(parts), {}
    for name, who in (("everywhere", forms["way"].notna()), ("nhs_trusts", forms["nhs"]), ("private_hospitals", ~forms["nhs"])):
        found[name] = {kind: {"forms": len(here), "with_a_blank_of_100": points(here["blank"].mean()),
                              "health_score_not_a_multiple_of_5_of_100": points(here["uneven"].mean())}
                       for way, kind in enumerate(("usual_way", "other_way")) for here in [forms[who & (forms["way"] == way)]]}
    return found


# --- goal by goal ----------------------------------------------------------------------------

def next_to_alike(gap, way, nhs):
    """How people did next to others who started out alike, by the way of their hospital. Points."""
    mean = lambda who: round(float(gap[who].mean()), 1)
    return {name: {"usual_way": mean(who & (way == 0)), "other_way": mean(who & (way == 1))}
            for name, who in (("nhs_trusts", nhs), ("private_hospitals", ~nhs))}


def changed_less_others(rows, gap, way):
    """Hospitals that changed from the usual way to the other: how much more did they move than those that kept it?"""
    forms = pd.DataFrame({"desk": rows["Provider Code"], "year": rows["Year"], "gap": gap, "way": way}).dropna()
    each = forms.groupby(["desk", "year"]).agg(gap=("gap", "mean"), way=("way", "first"), forms=("gap", "size"))
    each = each[each["forms"] >= FEWEST].unstack("year")
    first, last = (each.xs(year, axis=1, level="year") for year in (CHOSEN_ON, LAST))
    both = (first["way"] == 0) & last["way"].notna()
    first, last = first[both], last[both]
    change, weight = (last["gap"] - first["gap"]).to_numpy(), (1 / (1 / first["forms"] + 1 / last["forms"])).to_numpy()
    new = (last["way"] == 1).to_numpy()
    columns = np.column_stack([change * weight * new, weight * new, change * weight * ~new, weight * ~new])
    difference = lambda t: t[..., 0] / t[..., 1] - t[..., 2] / t[..., 3]
    drawn, points_ = difference(resample_hospitals(columns, np.arange(len(new)))), float(difference(columns.sum(axis=0)))
    return {"changed": int(new.sum()), "kept_the_usual_way": int((~new).sum()), "points": round(points_, 1),
            "range": interval(drawn), "standard_errors": round(points_ / float(drawn.std()), 1)}


def last_year(rows, gap):
    """How people who started out alike did in the last year, less the years before."""
    first = before_the_last(rows)
    columns = np.column_stack([gap * ~first, ~first, gap * first, first])
    difference = lambda t: t[..., 0] / t[..., 1] - t[..., 2] / t[..., 3]
    drawn = difference(resample_hospitals(columns, by_hospital(rows["Provider Code"])))
    return {"points": round(float(difference(columns.sum(axis=0))), 1), "range": interval(drawn)}


def without(coded, outcome, order, away):
    """What the page would show if some of the forms were left out, against what it shows now."""
    now, then = (match(pick(coded, use), outcome[use], coded, order)[0] for use in (np.ones(len(outcome), bool), ~away))
    moves = 100 * abs(then - now)
    return {"forms_left_out": int(away.sum()),
            "everyone_from": points(outcome.mean()), "everyone_to": points(outcome[~away].mean()),
            "half_of_visitors_move_less_than": round(float(np.median(moves)), 1),
            "19_in_20_move_less_than": round(float(np.percentile(moves, 95)), 1)}


def study(question):
    rows, yes = answered(question)
    use = ~doubtful(rows["Provider Code"], question["id"])
    rows, outcome, order = rows[use], yes[use].astype(float), question["traits"]
    coded, desk, way = codes(rows, order, question), rows["Provider Code"], other_way(rows)
    gap = 100 * (outcome - match(coded, outcome, coded, order, leave_one_out=True)[0])
    compared, nhs = ~desk.isin(DIFFERENT_PATTERN).to_numpy(), desk.str.startswith("R").to_numpy()
    never = ~desk.isin(desk[way == 1]).to_numpy()
    away = {"without_the_other_way": way == 1, "without_the_four_groups": desk.str.startswith(CHANGED).to_numpy()}
    result = {
        "next_to_people_who_started_out_alike": next_to_alike(gap[compared], way[compared], nhs[compared]),
        "hospitals_that_changed_less_the_others": changed_less_others(rows[compared], gap[compared], way[compared]),
        "last_year_less_the_years_before": {"all_hospitals": last_year(rows, gap),
                                            "never_the_other_way": last_year(rows[never], gap[never])},
        **{name: without(coded, outcome, order, gone) for name, gone in away.items()}}
    if question["id"] == "knee-kneel":
        like = like_the_example(rows, question)
        result["our_example"] = {name: {"people": int((like & ~gone).sum()), "could": int(outcome[like & ~gone].sum()),
                                        "of_100": points(outcome[like & ~gone].mean())}
                                 for name, gone in (("now", np.zeros(len(like), bool)), *away.items())}
    return question["id"], result


# --- what it means ---------------------------------------------------------------------------

def main():
    goals = dict(in_parallel(study, questions(["goal"])))
    moved = lambda q: goals[q]["hospitals_that_changed_less_the_others"]
    clear = [q for q in goals if abs(moved(q)["standard_errors"]) >= CLEAR]
    places_, looks = where(), signs()
    usual, other = looks["everywhere"]["usual_way"], looks["everywhere"]["other_way"]
    first, last = places_[CHOSEN_ON], places_[LAST]
    example = goals["knee-kneel"]["our_example"]
    away = [r["without_the_other_way"] for r in goals.values()]
    largest = max(abs(r["everyone_to"] - r["everyone_from"]) for r in away)
    from_to = lambda lowest, highest: f"range {-highest:g} to {-lowest:g}"
    fell = lambda q: f"{-moved(q)['points']:g} points in " + label(q, from_to(*moved(q)["range"]))
    later = {q: r["last_year_less_the_years_before"] for q, r in goals.items()}
    lower = [q for q in goals if later[q]["never_the_other_way"]["range"][1] < 0]
    down = lambda q, who: f"{-later[q][who]['points']:g}"
    return write(
        "way_of_asking",
        "Some hospitals seem to collect the second form in another way. What that does to the answers, goal by goal.",
        how_to_read={
            "other_way": "Hospitals for which NHS England's participation file has exactly as many second forms sent as "
                         "returned. That can hardly be a count of what was sent, so they seem to collect the form in another "
                         "way.",
            "next_to_people_who_started_out_alike": "How many more (or, with a minus, fewer) of 100 people did it than the "
                                                    "page would have shown them.",
            "mostly_the_other_way": "Hospitals where at least half of the forms we count were collected that way.",
            "hospitals_that_changed_less_the_others": f"From {CHOSEN_ON} to {LAST}, how far the figure moved at hospitals that "
                                                      "changed to the other way, less how far it moved where the usual way "
                                                      "stayed. The range is the middle 95% when whole hospitals are drawn "
                                                      "again.",
        },
        in_plain_words=[
            f"At most hospitals about half of the second forms come back. At {last['hospitals']} of {last['of']}, NHS "
            f"England's file for {LAST} has exactly as many sent as returned. So these seem to collect the form in another "
            f"way. {first['of_100_forms']} of 100 forms came from such places in {CHOSEN_ON}, and {last['of_100_forms']} of "
            f"100 in {LAST}.",
            f"Their forms look different too. {other['with_a_blank_of_100']} of 100 leave a question blank, elsewhere "
            f"{usual['with_a_blank_of_100']}. The health score from 0 to 100 is not a multiple of 5 on "
            f"{other['health_score_not_a_multiple_of_5_of_100']:.0f} of 100, elsewhere "
            f"{usual['health_score_not_a_multiple_of_5_of_100']:.0f}. That would fit a form on a screen, but the files don't "
            "say.",
            f"{moved(clear[0])['changed']} hospitals changed to this way, and {moved(clear[0])['kept_the_usual_way']} kept the "
            "usual one. Next to those, and for people who started out alike, the ones that changed fell by "
            f"{listed(fell(q) for q in clear)}. None of the other {len(goals) - len(clear)} goals moved beyond chance.",
            "That is no proof. Nearly all the hospitals that changed belong to four private groups, and something else may "
            "have changed there at the same time.",
            f"For the page it matters little. Without those forms no figure for everyone would move by more than {largest:.1f} "
            f"points, and our example would be {example['without_the_other_way']['of_100']} of 100 instead of "
            f"{example['now']['of_100']}.",
            f"In {LAST}, people with a new knee reported a little less than people who had started out alike before, and not "
            "only where the way had changed. At hospitals that always kept the usual one it was "
            + listed(f"{down(q, 'never_the_other_way')} points in {label(q)}" for q in lower)
            + f". Over all hospitals it was {listed(down(q, 'all_hospitals') for q in lower)}.",
        ],
        where=places_, mostly_the_other_way=mostly_the_other_way(), how_the_forms_look=looks, beyond_chance=clear,
        lower_everywhere_in_the_last_year=lower, goals=goals,
    )


if __name__ == "__main__":
    print(main())
