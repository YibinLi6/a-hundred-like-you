"""Better, the same or worse than before the operation, for every goal. And is that fair to say?

The page tells people how many had less pain than before, and how many found kneeling easier. Here
it is counted straight from the published files, for everyone and by the answer before. Then we look
for mistakes in both directions.

So that the page can count it for people like you, the figure for hip pain asks how bad the pain is
now, although our rule (rule.py) would not have asked. The last part shows what that changes.
"""
import numpy as np

from common import (CHOSEN_ON, LAST, OneLine, TESTED_ON, answered, by_hospital, codes, interval, match, pick, points, question,
                    questions, resample_hospitals, write)
from find_faults import joint_answers
from rule import WORTH_IT, error
from visitors import starting_point

WORST, NEXT_WORST = 0, 1
GENERAL = "Q Discomfort"  # pain or discomfort in general: 1 none, 2 moderate, 3 extreme
AS_CHOSEN, WITH_TODAY = ["anxious", "disability"], ["now", "anxious", "disability"]  # hip pain, without and with today's pain


def both_times(q):
    """Rows of people who answered before and after, with both answers as numbers, 0 worst to 4 best."""
    rows, _ = answered(q)
    rows = rows[rows[q["before"]].isin(q["levels"])]
    return rows, rows[q["before"]].astype(int), rows[q["after"]].astype(int)


def better_same_worse(before, after):
    better, same, worse = after > before, after == before, after < before
    return OneLine(people=len(before), better=int(better.sum()), the_same=int(same.sum()), worse=int(worse.sum()),
                   of_100=[points(x.mean()) for x in (better, same, worse)])


def count(q):
    _, before, after = both_times(q)
    return {"everyone": better_same_worse(before, after),
            "by_answer_before": {words: better_same_worse(before[before == i], after[before == i])
                                 for i, words in enumerate(q["answers"])}}


# --- is it fair to say? ----------------------------------------------------------------------

def pain(joint):
    """People who seem to have described the pain they used to have, and people who may have ticked the next answer by chance."""
    rows, before, after = both_times(question(f"{joint}-pain"))
    free_now = rows[f"Post-Op {GENERAL}"] == "1"
    the_past = (after <= before) & free_now & rows[f"Pre-Op {GENERAL}"].isin(["2", "3"])
    slipped = (before == NEXT_WORST) & (after == WORST) & ~free_now
    return OneLine(less_pain_is_probably_too_low_by=points(the_past.mean()),
                   one_step_worse_of_100_who_could_go_either_way=points(slipped.sum() / (before == NEXT_WORST).sum()))


def to_the_worst(q):
    """Of 100 people who found it harder, how many now give the worst answer. And how many of those who could do it before."""
    _, before, after = both_times(q)
    could = before.isin([int(level) for level in q["counted"]])
    return OneLine(of_100_who_found_it_harder=points((after == WORST)[after < before].mean(), 0),
                   of_100_who_could_do_it_before=points((after == WORST)[could].mean()))


def kneeling():
    q = question("knee-kneel")
    rows, before, after = both_times(q)
    harder = rows.index[after < before]
    others = [joint_answers("knee", when).drop(columns=["kneel", "giveway"]).loc[harder] for when in ("Pre-Op", "Post-Op")]
    return {"now_at_the_worst_answer": {f"knee-{field}": to_the_worst(question(f"knee-{field}"))
                                        for field in ("kneel", "stairs", "shop", "work")},
            "of_their_other_ten_answers_better_than_before": round(float((others[1] > others[0]).sum(axis=1).mean()), 1),
            "what_others_found": [
                {"finding": "Of 122 people with a new knee, 37 in 100 thought they could kneel. When they were watched "
                            "trying, 81 in 100 could. 38 of them had a full knee replacement, 53 a partial one and 31 a new "
                            "kneecap joint. The authors conclude that questionnaires don't measure kneeling well.",
                 "source": "Hassaballa and others, Knee Surgery, Sports Traumatology, Arthroscopy, 2004",
                 "url": "https://pubmed.ncbi.nlm.nih.gov/12897983/"},
                {"finding": "Of 100 full new knees, people said that they could kneel on 32. When asked to show it, they "
                            "could on 64. With 54 they had avoided it, because they were unsure or because others had advised "
                            "them not to.",
                 "source": "Palmer and others, Journal of Bone and Joint Surgery, British volume, 2002",
                 "url": "https://pubmed.ncbi.nlm.nih.gov/11922363/"}]}


# --- hip pain: the question that our rule would not have asked -------------------------------

def skills(rows, coded, outcome, known_years, asked_year):
    """Skill with the two traits our rule had chosen, and with the answer about today in front of them."""
    known, asked = rows["Year"].isin(known_years).to_numpy(), (rows["Year"] == asked_year).to_numpy()
    losses = [(outcome[asked] - outcome[known].mean()) ** 2]
    losses += [(outcome[asked] - match(pick(coded, known), outcome[known], pick(coded, asked), order)[0]) ** 2
               for order in (AS_CHOSEN, WITH_TODAY)]
    drawn = resample_hospitals(np.column_stack(losses), by_hospital(rows["Provider Code"][asked]))
    average, before, after = (loss.sum() for loss in losses)
    return OneLine(as_chosen=points(1 - before / average, 2), with_todays_pain=points(1 - after / average, 2),
                   gained=points((before - after) / average, 2),
                   range=interval(100 * (drawn[:, 1] - drawn[:, 2]) / drawn[:, 0], 2))


def the_exception():
    q = question("hip-pain")
    rows, yes = answered(q)
    outcome, coded = yes.astype(float), codes(rows, WITH_TODAY, q)
    first = (rows["Year"] == CHOSEN_ON).to_numpy()
    here, then = pick(coded, first), outcome[first]
    left = lambda order: error(then, match(here, then, here, order, leave_one_out=True)[0])
    removed = (left(AS_CHOSEN) - left(AS_CHOSEN + ["now"])) / left([])
    odd = {where: starting_point(coded, outcome, order) for where, order in (("first", WITH_TODAY), ("last", AS_CHOSEN + ["now"]))}
    return {
        "asked": q["traits"], "our_rule_chose": AS_CHOSEN,
        "of_100_errors_removed_by_todays_pain": round(max(0.0, 100 * float(removed)), 1),
        "our_rule_asks_for_at_least": 100 * WORTH_IT,
        "skill": {f"told from {CHOSEN_ON}, tested on {TESTED_ON}": skills(rows, coded, outcome, (CHOSEN_ON,), TESTED_ON),
                  f"told from the years before, tested on {LAST}": skills(rows, coded, outcome, (CHOSEN_ON, TESTED_ON), LAST)},
        "why_it_comes_first": {where: OneLine({key: found[key] for key in (
            "kinds_of_visitor", "answer_about_today_not_used", "people_like_them", "better_start_lower_figure")})
            for where, found in odd.items()}}


def main():
    goals = {q["id"]: count(q) for q in questions(["goal"])}
    fair, kneel, exception = {joint: pain(joint) for joint in ("knee", "hip")}, kneeling(), the_exception()
    knee, hip, kneels = (goals[q]["everyone"]["of_100"] for q in ("knee-pain", "hip-pain", "knee-kneel"))
    low = [found["less_pain_is_probably_too_low_by"] for found in fair.values()]
    slip = [found["one_step_worse_of_100_who_could_go_either_way"] for found in fair.values()]
    at_worst = {q: x["of_100_who_found_it_harder"] for q, x in kneel["now_at_the_worst_answer"].items()}
    skill = exception["skill"][f"told from the years before, tested on {LAST}"]
    return write(
        "than_before",
        "For every goal, how many people were better off than before the operation, the same or worse off. First operations, "
        "all years.",
        how_to_read={"of_100": "Better, the same and worse, of 100 people who answered both times. People said how it was "
                               "before the operation and again at least six months after it, so nobody had to remember."},
        in_plain_words=[
            f"{knee[0]} of 100 people had less pain than before their knee operation, {knee[1]} the same and {knee[2]} more. "
            f"For hips it is {hip[0]}, {hip[1]} and {hip[2]}.",
            "The mistakes we can see make these figures too low. Some people are down with the same pain or more, but say "
            "elsewhere on the form that they have no pain at all now. They seem to have described the pain they used to have. "
            f"Counting them as having less would add {low[0]} points for knees and {low[1]} for hips.",
            "The figures could also be too high, because someone whose pain has not changed may tick the answer next to it. "
            f"That is unlikely to be more than a point or two: of people with moderate pain before, only {slip[0]} of 100 "
            f"(knee) and {slip[1]} (hip) are one step worse afterwards.",
            f"{kneels[0]} of 100 found kneeling easier than before, {kneels[1]} the same and {kneels[2]} harder. Much of "
            "\"harder\" may be people who never tried or were told not to, but the form has no box for that. "
            f"{at_worst['knee-kneel']} of 100 people who found it harder now say it is impossible. For stairs it is "
            f"{at_worst['knee-stairs']}. Yet {kneel['of_their_other_ten_answers_better_than_before']} of their other ten "
            "answers got better. In two studies, about twice as many people could kneel when they tried as had said so.",
            "So that the page can count less pain for people like you, it also asks people with a painful hip how bad it is "
            "now. Our rule would not have asked, because it hardly changes the figure for little or no pain: skill "
            f"{skill['as_chosen']} without it and {skill['with_todays_pain']} with it.",
        ],
        goals=goals, less_pain_is_it_fair=fair, kneeling_harder_than_before=kneel, hip_pain_asks_one_thing_more=exception,
    )


if __name__ == "__main__":
    print(main())
