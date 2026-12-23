"""How many people seem to have answered a question about the joint the wrong way round?

We look for two signs. One is the worst answer to one question from someone who gave one of the two
best answers to nearly all the others. The other is the worst answer to one question from someone
who says, in a general question about the same thing, that they have no problem at all. A person who
can't walk at all but has no problem walking about has probably read "not at all" as no pain at all.
Questions that nobody misreads show what the signs give by chance. Used by quality.py.
"""
import numpy as np
import pandas as pd

from common import interval, label, points, question, records, regions, resample_hospitals
from faults import doubtful
from find_faults import ITEMS, joint_answers

GOOD, WORST, BEST = 3, 0, 4  # the two best answers are 3 and 4
NEARLY_ALL = 10  # of the other eleven
GENERAL = {"walk": "Mobility", "pain": "Discomfort", "wash": "Self-Care", "work": "Activity"}
FREE = 5  # where the people without a problem start in the table that counts() makes


# --- first sign: fine in nearly everything else ----------------------------------------------

def one_question(joint, when, field):
    """Who counts for this question, who gave the worst answer, and who is fine in nearly all the others."""
    answers, desks = joint_answers(joint, when), records(joint)["Provider Code"]
    here = answers[field].notna() & ~doubtful(desks, f"{joint}-{field}")
    fine = here & ((answers.drop(columns=field) >= GOOD).sum(axis=1) >= NEARLY_ALL)
    return here, here & (answers[field] == WORST), fine


def odd_answers(joint, field):
    """How often the worst answer comes from someone who is fine in the rest."""
    found = {}
    for when, name in (("Pre-Op", "before"), ("Post-Op", "after")):
        here, worst, fine = one_question(joint, when, field)
        found[name] = {
            "answered": int(here.sum()), "worst_answer": int(worst.sum()),
            "of_these_fine_in_the_rest": int((worst & fine).sum()), "of_100_worst_answers": points(fine[worst].mean()),
            "of_100_people_fine_in_the_rest": points(worst[fine].mean()),
            "takes_off_the_figure": round(100 * (worst & fine).sum() / here.sum(), 2)}
    return found


# --- second sign: no problem at all in general -----------------------------------------------

def counts(joint, when, field):
    """By hospital: people by answer, worst to best, first those with a problem in general, then those without."""
    answers, rows, desks = joint_answers(joint, when)[field], records(joint), sorted(regions())
    general = rows[f"{when} Q {GENERAL[field]}"]
    use = (answers.notna() & general.isin(["1", "2", "3"]) & ~doubtful(rows["Provider Code"], f"{joint}-{field}")).to_numpy()
    table = np.zeros((len(desks), 2 * FREE))
    place = pd.Categorical(rows["Provider Code"][use], categories=desks).codes
    np.add.at(table, (place, (answers[use] + FREE * (general[use] == "1")).astype(int)), 1)
    return table


def people(table, answer):
    return table[..., answer] + table[..., FREE + answer]


def free(table, answer):
    """Of the people who gave this answer, the share with no problem in general."""
    return table[..., FREE + answer] / people(table, answer)


def seem_misread(table, yardstick, compare):
    """How many people must have answered the wrong way round to explain how many have no problem in general.

    Those who meant their answer should have no problem as rarely as the people of the yardstick. Those
    who misread it should have none as often as people who gave the best answer.
    """
    return sum(people(table, answer) * (free(table, answer) - free(yardstick, same))
               / (free(table, BEST) - free(yardstick, same)) for answer, same in compare)


def general_question(joint, field):
    """The second sign for one question, before and after the operation.

    The yardstick is the next answer to the same question, where the words can't be read both ways.
    For hip pain after the operation that answer is affected too, so there it is the knee question,
    which has the same words.
    """
    found = {}
    for when, name in (("Pre-Op", "before"), ("Post-Op", "after")):
        own = counts(joint, when, field)
        by_the_knee = (joint, field, when) == ("hip", "pain", "Post-Op")
        yardstick = counts("knee", when, field) if by_the_knee else own
        compare = [(0, 0), (1, 1)] if by_the_knee else [(0, 1)]
        both, half = np.hstack([own, yardstick]), 2 * FREE
        drawn, total = resample_hospitals(both, np.arange(len(both))), both.sum(axis=0)
        misread = lambda t: seem_misread(t[..., :half], t[..., half:], compare)
        found[name] = {
            "worst_answer": int(people(total, WORST)), "of_100_without_a_problem": points(free(total, WORST)),
            "of_100_who_gave_the_next_answer": points(free(total, 1)), "of_100_who_gave_the_best": points(free(total, BEST)),
            "yardstick": "the knee question" if by_the_knee else "the next answer", "seem_misread": round(float(misread(total))),
            "figure_too_low_by": points(misread(total) / total[:half].sum()),
            "range": interval(100 * misread(drawn) / drawn[:, :half].sum(axis=1))}
    return found


# --- what it means ---------------------------------------------------------------------------

def severe_hip_pain():
    """What else is on the form of people who report severe hip pain but are fine in the rest?"""
    rows, before = records("hip"), joint_answers("hip", "Pre-Op")["pain"]
    _, worst, fine = one_question("hip", "Post-Op", "pain")
    says = rows[worst & fine]
    return {"people": len(says),
            "call_the_result_excellent_or_very_good": int(says["Post-Op Q Satisfaction"].isin(["1", "2"]).sum()),
            "of_100_who_had_severe_pain_before": points(worst[fine & (before == 0)].mean()),
            "of_100_who_had_moderate_pain_before": points(worst[fine & (before == 1)].mean())}


def shown(question_id):
    """The figure as the page shows it for everyone."""
    joint, field = question_id.split("-")
    here, _, _ = one_question(joint, "Post-Op", field)
    return points((joint_answers(joint, "Post-Op")[field][here] >= GOOD).mean())


def study():
    first = {f"{joint}-{field}": odd_answers(joint, field) for joint in ITEMS for field in ITEMS[joint]}
    second = {f"{joint}-{field}": general_question(joint, field) for joint in ITEMS for field in GENERAL}
    figure, hip = {q: shown(q) for q in ("knee-walk", "hip-walk", "hip-pain")}, severe_hip_pain()
    clean = [r["after"]["figure_too_low_by"] for q, r in second.items() if q not in figure]

    def walking(q):
        one, two = first[q]["after"], second[q]["after"]
        return (f"{label(q)}: {one['of_these_fine_in_the_rest']} of the {one['worst_answer']:,} worst answers "
                f"({one['of_100_worst_answers']:.0f} in 100) come from people who are fine in nearly everything else. "
                f"{two['of_100_without_a_problem']:.0f} in 100 say elsewhere on the form that they have no problem walking "
                f"about, against {two['of_100_who_gave_the_next_answer']:.0f} of those who gave the next answer. The worst "
                "answer begins with \"not at all\", and many seem to have read it as no pain at all. The figure of "
                f"{figure[q]} is probably {one['takes_off_the_figure']:.1f} to {two['figure_too_low_by']} points too low.")

    pain, plain = second["hip-pain"]["after"], first["hip-pain"]["after"]
    return {
        "how": f"Two signs of an answer given the wrong way round. First: the worst answer to one question and one of the two "
               f"best answers to at least {NEARLY_ALL} of the other eleven. Second: the worst answer to one question and no "
               "problem at all in the general question about the same thing.",
        "in_plain_words": [
            walking("knee-walk"), walking("hip-walk"),
            "Before the operation this was rare. Of the worst answers about walking, only " + " and ".join(
                f"{second[q]['before']['of_100_without_a_problem']:.0f} in 100 ({question(q)['joint']})"
                for q in ("knee-walk", "hip-walk")) + " came with no problem walking about.",
            f"Hip pain has a larger problem. {pain['of_100_without_a_problem']:.0f} in 100 of the people who report severe hip "
            "pain after the operation say elsewhere that they have no pain at all, and "
            f"{hip['call_the_result_excellent_or_very_good']:,} of the {hip['people']:,} who are fine in the rest call the "
            "result excellent or very good. They seem to have described the pain they used to have. The knee question has the "
            f"same words and hardly shows this. The figure of {figure['hip-pain']} is probably "
            f"{plain['takes_off_the_figure']:.1f} to {pain['figure_too_low_by']} points too low.",
            f"The other questions with a general counterpart come out clean, within {max(map(abs, clean))} points.",
            "Kneeling and putting on socks are different. Many people who are well otherwise say they can't do these, and "
            "nothing suggests that they misread the question.",
        ],
        "figure_now": figure,
        "severe_hip_pain_after_from_people_fine_in_the_rest": hip,
        "against_the_general_question": second,
        "fine_in_the_rest": first,
    }
