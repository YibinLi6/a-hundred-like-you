"""Who would be misled by the page, and what the page does about it.

We went through every kind of visitor the page can meet and looked for figures that would mislead.
What we found comes first, worst first, each with what the page does. Then what we checked and found
to be in order. `visitors.py` does the measuring. Run age.py, ranges.py, than_before.py,
way_of_asking.py and years_together.py first: what we say about age, the range, kneeling and the way
of asking is taken from their results.
"""
from itertools import combinations

import numpy as np
from scipy.stats import norm

import misread
from age import CLEAR_GAP
from common import (CHOSEN_ON, LAST, MINIMUM, OneLine, TESTED_ON, catalogue, in_parallel, label, listed, points, question,
                    questions, records, result, spelled, trait_codes, write)
from visitors import load, study

JOINTS = ("knee", "hip")
LARGE = 3000  # people
ABOUT_THE_JOINT_ALONE = ["wash", "transport", "limp", "stand"]  # the form asks about trouble caused by the joint


def in_words(answers):
    """A visitor's answers as the page says them: has a disability and doesn't feel anxious or low."""
    return listed(catalogue()["traits"][trait]["short"][answer] for trait, answer in answers.items())


def if_noted(question_ids, sentence):
    """What the page does, for figures that need a note beside them. The notes are in the catalogue."""
    return sentence if all(question(q).get("note") for q in question_ids) else "Nothing yet."


def too_low():
    """Figures that are too low because some people seem to have misread the question."""
    lowest = lambda joint, field: misread.odd_answers(joint, field)["after"]["takes_off_the_figure"]
    highest = lambda joint, field: misread.general_question(joint, field)["after"]["figure_too_low_by"]
    walking = [f(joint, "walk") for joint in JOINTS for f in (lowest, highest)]
    pain = misread.general_question("hip", "pain")["after"]
    return {
        "what": "The figures for hip pain and for walking are probably too low.",
        "found": f"{pain['of_100_without_a_problem']:.0f} of 100 people who report severe hip pain after the operation say "
                 "elsewhere on the form that they have no pain. They seem to have described the pain they used to have. So the "
                 f"figure of {misread.shown('hip-pain'):.0f} of 100 is probably {lowest('hip', 'pain'):.1f} to "
                 f"{highest('hip', 'pain'):.1f} points too low. Those for walking are {min(walking):.1f} to {max(walking):.1f} "
                 "points too low, because some people seem to have read \"not at all\" as no pain at all.",
        "what_to_do": if_noted(["hip-pain", "knee-walk", "hip-walk"],
                               "The page says so with these figures. The figures stay as counted."),
    }


def kneeling():
    """A form can't tell who can't kneel from who never tried."""
    measured = result("than_before")
    harder, kneel = measured["goals"]["knee-kneel"]["everyone"]["of_100"][2], measured["kneeling_harder_than_before"]
    return {
        "what": "More people may be able to kneel than say so.",
        "found": f"For {harder:.0f} of 100 people, kneeling was harder than before they had a new knee, and "
                 f"{kneel['now_at_the_worst_answer']['knee-kneel']['of_100_who_found_it_harder']} of 100 of these now say that "
                 "it is impossible. Some may never have tried, but the form has no box for that. In two studies people were "
                 "asked to show it. In one, 81 of 100 could, though only 37 had thought so. In the other it worked with 64 of "
                 "100 new knees, though people had said so of only 32. Many had avoided it because they were unsure or had "
                 "been told not to.",
        "what_to_do": if_noted(["knee-kneel"], "The page says so with this figure. The figure stays as counted."),
        "sources": [study["url"] for study in kneel["what_others_found"]],
    }


def way_of_asking():
    """Two figures that seem to depend on how the form was collected. way_of_asking.py measured this."""
    asking = result("way_of_asking")
    goals, clear, lower = asking["goals"], asking["beyond_chance"], asking["lower_everywhere_in_the_last_year"]
    if not clear:
        return []
    changed = goals[clear[0]]["hospitals_that_changed_less_the_others"]
    fell = listed(f"{-goals[q]['hospitals_that_changed_less_the_others']['points']:g}" for q in clear)
    years = result("years_together")["questions"]
    above = [years[q]["on_the_page"]["everyone"] - years[q]["everyone"][LAST] for q in lower]
    now, then = (listed(f"{goals[q]['without_the_other_way'][f'everyone_{end}']:g}" for q in clear) for end in ("from", "to"))
    return [{
        "what": f"{spelled(len(clear)).title()} figures seem to depend a little on how people were asked.",
        "found": f"Some hospitals seem to collect the second form in another way than most. For {listed(map(label, clear))}, "
                 f"people report less there. At {changed['changed']} hospitals that changed to that way after {CHOSEN_ON}, "
                 f"these figures fell by {fell} points more than at the ones that kept the usual way. That is no proof, "
                 "because nearly all of them belong to four private groups. Without those forms the figures for everyone "
                 f"would be {then} of 100 instead of {now}. {LAST} was a little lower at the other hospitals, too, for these "
                 f"and for {listed(label(q) for q in lower if q not in clear)}.",
        "what_to_do": f"Nothing on the page, which shows figures only {min(above):.1f} to {max(above):.1f} points above those "
                      f"of {LAST} alone. It is explained here.",
    }]


def because_of_the_joint():
    """Four questions on the form ask about trouble caused by the joint. Do ours say so?"""
    found = {}
    for joint in JOINTS:
        wash, rows = question(f"{joint}-wash"), records(joint)
        fine, general = rows[wash["after"]].isin(wash["counted"]), rows["Post-Op Q Self-Care"]
        both = rows[wash["after"]].isin(wash["levels"]) & general.isin(["1", "2", "3"])
        found[joint] = OneLine(little_or_no_trouble_because_of_the_joint=points(fine[both].mean()),
                               and_no_trouble_washing_or_dressing_at_all=points((fine & (general == "1"))[both].mean()))
    asked = [question(f"{joint}-{field}") for joint in JOINTS for field in ABOUT_THE_JOINT_ALONE]
    silent = [q["id"] for q in asked if q["joint"] not in q["nowQuestion"] or q["joint"] not in q["can"]]
    return {
        "what": "Four figures are only about the knee or hip.",
        "found": "For washing, getting in and out of a car, limping and standing up, the form asks only about trouble caused "
                 f"by the joint. After a new knee, {found['knee']['little_or_no_trouble_because_of_the_joint']:.0f} of 100 "
                 "people had little or no such trouble washing. Only "
                 f"{found['knee']['and_no_trouble_washing_or_dressing_at_all']:.0f} also had no other problem washing or "
                 "dressing.",
        "what_to_do": f"Not everywhere yet: the words for {listed(silent)} don't name the joint." if silent else
                      "The page names the knee or hip, in the question and in the answer.",
        "washing_after_the_operation": found,
    }


def lose_it(results):
    """People who could already do it, and whether they still could."""
    already = {q: OneLine(r["can_already"]) for q, r in results.items()}
    q = min((x for x in already if already[x]["people"] >= MINIMUM), key=lambda x: already[x]["still_could"])
    a = already[q]
    return {
        "what": "People who can already do it may lose it.",
        "found": f"Before their {question(q)['joint']} operation, {a['people']:,} people {question(q)['can']}. Six months "
                 f"later, {100 - a['still_could']} of 100 of them no longer could. A share on its own hides that.",
        "what_to_do": "When someone can already do it, the page says how many people like them still could, and how many "
                      "could not.",
        "still_could_of_100_who_could_before": already,
    }


def rare_starts(results):
    """A better start with a lower figure, because too few people gave that answer about today."""
    starts = {q: r["starting_point"] for q, r in results.items() if "starting_point" in r}
    odd = {q: s for q, s in starts.items() if s["better_start_lower_figure"]}
    if not odd:
        return []
    q = max(odd, key=lambda q: odd[q]["largest"]["drop"])
    worst, words = odd[q]["largest"], question(q)["answers"]
    return [{
        "what": "A better start can get a lower figure.",
        "found": f"An answer about today is not used when fewer than {MINIMUM} people like you gave it. In {label(q)}, someone "
                 f"who {in_words(worst['others'])} is shown {worst['shown']} of 100 if they answer "
                 f"\"{words[int(worst['today'])]}\", and {worst['shown_then']} if they answer "
                 f"\"{words[int(worst['better_today'])]}\". Only {sum(s['people_like_them'] for s in starts.values())} people "
                 "in the records started like that.",
        "what_to_do": "When an answer is not used, the page says so under the figure.",
        "by_question": {t: OneLine({k: v for k, v in s.items() if k not in ("largest", "really_did_worse")})
                        for t, s in odd.items()},
        "with_today_first": {t: OneLine({k: v for k, v in r["now_first"].items()
                                         if k in ("order", "better_start_lower_figure", "skill_gained", "range")})
                             for t, r in results.items() if "now_first" in r},
    }]


def age_groups():
    """Goals where one age group does clearly less well than the page says. age.py measured this."""
    behind = [OneLine(question=q, age=age, points=group["points"], people=group["people"])
              for q, goal in result("age")["goals"].items() for age, group in goal["by_age"].items()
              if age != "not given" and group["points"] <= -CLEAR_GAP]
    if not behind:
        return []
    behind.sort(key=lambda group: group["points"])
    most = behind[0]
    noted = [group["question"] for group in behind if group["age"] in question(group["question"]).get("note", "")]
    if len(noted) == len(behind):
        does = "The page says so with each of these figures."
    else:
        does = f"The page says so with the figures for {listed(map(label, noted))}." if noted else "Nothing yet."
    return [{
        "what": "For some goals one age group does less well than the figure says.",
        "found": f"The page does not ask for age, because it adds little. But for {spelled(len(behind))} goals, people aged 80 "
                 f"or over or people under 60 are {CLEAR_GAP} or more points below the figure. The largest gap is in "
                 f"{label(most['question'])}: {-most['points']:.0f} fewer of 100 people aged {most['age']} did it than the "
                 "page would say.",
        "what_to_do": does,
        "age_groups": behind,
    }]


def one_step(results):
    """How far the figure moves when one answer changes to the next."""
    moves = [m for r in results.values() for m in r["one_answer_apart"]]
    found = {}
    for trait in dict.fromkeys(t for t, _, _ in moves):
        size, people = (np.array([m[k] for m in moves if m[0] == trait]) for k in (1, 2))
        order = np.argsort(size)
        at = np.cumsum(people[order]) / people.sum()
        found[trait] = OneLine(usual=points(size[order][np.searchsorted(at, .5)] / 100),
                               one_in_ten_more_than=points(size[order][np.searchsorted(at, .9)] / 100),
                               largest=points(size[people > 0].max() / 100))
    today = found["now"]
    return {
        "what": "A close call between two answers can move the figure a lot.",
        "found": f"One step on the question about today moves the figure by {today['usual']:.0f} points or more for half of "
                 f"the people, and by more than {today['one_in_ten_more_than']:.0f} for one in ten.",
        "what_to_do": "Every answer stays one tap away from the figure, so people can try another one and see the figure move.",
        "points_by_question": found,
    }


def together(joint):
    """Of people who answered both, how many could do both, next to what multiplying the shares would give."""
    outcome = {}
    for q in questions(["goal"]):
        if q["joint"] == joint:
            rows, yes, _ = load(q)
            outcome[q["id"]] = dict(zip(rows.index, yes))
    found = []
    for a, b in combinations(outcome, 2):
        shared = np.array([(outcome[a][i], outcome[b][i]) for i in outcome[a].keys() & outcome[b].keys()])
        found.append((a, b, *(points(x) for x in (*shared.mean(axis=0), shared.prod(axis=1).mean()))))
    return found


def two_goals():
    pairs = [p for joint in JOINTS for p in together(joint)]
    gap = [both - x * y / 100 for _, _, x, y, both in pairs]
    *_, x, y, both = next(p for p in pairs if p[:2] == ("knee-kneel", "knee-night"))
    return {
        "what": "Two figures don't multiply.",
        "found": f"After a new knee, {x:.0f} of 100 could kneel and {y:.0f} slept without pain. {both:.0f} could do both, "
                 f"where multiplying would give {x * y / 100:.0f}. Over all pairs of goals the gap is {min(gap):.0f} to "
                 f"{max(gap):.0f} points.",
        "what_to_do": "When the page shows two goals, it says that people who can do one can often do the other.",
        "gap_in_points": {"smallest": round(min(gap), 1), "usual": round(float(np.median(gap)), 1), "largest": round(max(gap), 1)},
    }


def mixed_answers(results):
    """Where people who gave a better answer about today really did worse."""
    pairs = [(q, p) for q, r in results.items() if "starting_point" in r for p in r["starting_point"]["really_did_worse"]]
    walking, others = ([(q, p) for q, p in pairs if q.endswith("walk") == is_walking] for is_walking in (True, False))
    if not walking:
        return []
    q, p = max(walking, key=lambda x: x[1]["drop"])
    words, few = question(q)["answers"], {o: min(p["people_then"] for x, p in others if x == o) for o, _ in others}
    return [{
        "what": "A better answer is not always a better start.",
        "found": "The answers about walking mix how far people get with how much it hurts, and someone who hardly walks may "
                 f"have no pain. In {label(q)}, someone who {in_words(p['others'])} is shown {p['shown']} of 100 if they "
                 f"answer \"{words[int(p['today'])]}\", and {p['shown_then']} if they answer "
                 f"\"{words[int(p['better_today'])]}\"."
                 + (f" It also happens in {listed(map(label, few))}, where only {listed(map(str, few.values()))} people gave "
                    "the best answer before." if few else ""),
        "what_to_do": "Nothing. This is what people reported.",
        "pairs_of_answers": [OneLine(question=q, **{k: v for k, v in p.items() if k != "drop"}) for q, p in pairs],
    }]


def nothing_ticked():
    """Hospitals whose patients tick far fewer conditions than others."""
    found = {}
    for joint in JOINTS:
        rows = records(joint)
        none = trait_codes(rows, "conditions", question(f"{joint}-stairs")) == 0
        by = rows.assign(none=none).groupby(["Provider Code", "Year"])["none"].agg(["mean", "size"])
        usual = by[by["size"] >= 100]["mean"].median()
        odd = by[(by["size"] >= 100) & (by["mean"] > usual + .15)].sort_values("mean", ascending=False)
        found[joint] = OneLine(usual=points(usual), at=[
            OneLine(desk=desk, year=year, none_ticked=points(r["mean"]), people=int(r["size"]))
            for (desk, year), r in odd.iterrows()])
    return {
        "what": "\"None of these conditions\" includes people who skipped the list.",
        "found": "The form records a condition only when it is ticked, so a skipped list looks the same as no condition. At a "
                 "few hospitals far more people than usual have nothing ticked.",
        "what_to_do": "Nothing on the page. It is explained here.",
        "of_100_people_with_none": found,
    }


def held_up(results):
    """What we looked for and did not find."""
    z = np.concatenate([r["moved"] for r in results.values()])
    effects = [e for r in results.values() for e in r["direction"]]
    turned, for_sure = ([e for e in effects if e[key]] for key in ("turns", "turns_beyond_chance"))
    ranges = result("ranges")
    for_chance, least, width = ranges["held_if_so_many_points_wider"]["0"], ranges["least_points_wider"], ranges["points_wider"]
    most = sorted((q for q in width if width[q] > least), key=lambda q: -width[q])
    wider = [x for r in results.values() for x in r["hospital_effect"]]
    blanks = [(q, t, s) for q, r in results.items() for t, s in r["skipped"].items()]
    worst = max(blanks, key=lambda x: abs(x[2]["moves_the_figure_for_everyone_by"]))
    size = {n: round(float(np.mean([r["minimums"][n] for r in results.values()])), 2) for n in (50, 100, 200)}
    large, small = ([w for n, w in wider if (n >= LARGE) == big] for big in (True, False))
    moved = int((abs(z) > 3).sum())
    return [
        {"checked": "Do groups change from one year to the next more than chance allows?",
         "found": f"No. We compared {LAST} with the years before for {len(z)} matched groups with at least {MINIMUM} people "
                  f"both times. {spelled(moved).title()} moved far beyond what all groups moved together. Chance alone would "
                  f"give about {spelled(round(2 * norm.sf(3) * len(z)))}."},
        {"checked": "Does any answer help in one year and harm in another?",
         "found": f"No. {len(turned)} of {len(effects)} effects change direction between years, and "
                  + ("none" if not for_sure else spelled(len(for_sure))) + " beyond chance."},
        {"checked": "Does the range we state hold in the year after?",
         "found": f"We made it so wide that it did, in the two years that we could try. One for chance alone held for only "
                  f"{for_chance['tried']} of 100 people in {LAST}, because figures also move from year to year. So for each question "
                  f"ours is as much wider as it took to hold for at least {ranges['held_for_at_least']} of 100 people in {TESTED_ON} "
                  f"and in {LAST}: {least:g} points on each side, and more for {spelled(len(most))} of the {len(width)} questions. "
                  f"Widest are " + listed(label(q, f"{width[q]:g} points") for q in most[:3]) + ", and kneeling has "
                  f"{width['knee-kneel']:g}. We had seen both years when we chose, so only the next one can be a real test."},
        {"checked": "Are people at one hospital so alike that the range is too narrow?",
         "found": f"Not the one we show. One for chance alone would be, in large groups: with {LARGE:,} people or more it should "
                  f"be about {np.median(large):.1f} times as wide. Ours is wider than that. In smaller groups it would be about "
                  f"right ({np.median(small):.2f} times)."},
        {"checked": "Why 100 people, and not 50 or 200?",
         "found": f"It hardly matters. The average skill on {LAST} is {size[50]}, {size[100]} and {size[200]}."},
        {"checked": "Do people who skipped a question distort the wider groups?",
         "found": f"No. Leaving them out would move no figure by more than {abs(worst[2]['moves_the_figure_for_everyone_by'])} "
                  f"points (the largest is {label(worst[0])}, where the sex of {worst[2]['people']:,} people is withheld)."},
    ]


def main():
    results = dict(in_parallel(study, questions(["goal"])))
    findings = [too_low(), kneeling(), *way_of_asking(), because_of_the_joint(), lose_it(results), *rare_starts(results),
                *age_groups(), one_step(results), two_goals(), *mixed_answers(results), nothing_ticked()]
    return write(
        "watch_out",
        "Visitors the page could mislead, with what the page does about each, and what we checked and found in order.",
        in_plain_words=[
            "We went through every kind of visitor the page can meet. Answers that seem recorded wrongly are left out here, "
            "and quality.json lists them. What we found, worst first:",
            *(f["what"] for f in findings)],
        findings=findings,
        in_order=held_up(results),
    )


if __name__ == "__main__":
    print(main())
