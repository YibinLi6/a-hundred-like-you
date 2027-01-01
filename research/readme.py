"""Writes research/README.md from the results, so that no number in it is typed by hand.

run_all.py calls this last. To change the words, change them here.
"""
import json
from statistics import median

from common import (CATALOGUE, CHOSEN_ON, COUNTED, DRAWS, LAST, MINIMUM, OFFERED, ROOT, TESTED_ON, UNSEEN, catalogue, listed,
                    questions, result, spelled, table, write_page)
from find_faults import SURE
from hospital_spread import LIMITS
from rule import MOST_TRAITS, WORTH_IT
from without_us import asking_helped, closest_first, far, off, pairs, some_of, verdict, whole

JOINTS = ("knee", "hip")


def release():
    """The page of NHS England on which the last year was published."""
    return json.loads((ROOT / "tools" / "sources.json").read_text(encoding="utf-8"))["releasePage"]


def first_operations():
    return {joint: sum(year["first_time"] for year in result("quality")["rows"][joint].values()) for joint in JOINTS}


def in_short():
    quality, unseen = result("quality"), result("who_answers")["what_if"]["of_100_operated_we_do_not_see"]
    found, waiting = quality["faults"]["found"], quality["faults"]["not_left_out_yet"]
    official = quality["against_nhs_england"]
    both_years = [year[joint] for year in (official, official["the_year_before"]) for joint in JOINTS]
    apart = max(abs(year["our_count"][key] - share)
                for year in both_years for key, share in year["official"].items() if key != "people")
    left_out = f"The page still counts {spelled(len(waiting))} of them." if waiting else "The page leaves all of them out."
    typical = result("unseen_year")["typical_goal"]
    alone, asking = result("ai_alone"), result("ai_asks_us")
    known, ais, ask = alone["compared_with"], closest_first(alone), [about for _, about in pairs(alone, asking)]
    with_us = f"""
  When {listed([ai["name"] for ai in ask])} could ask us, {"it was" if len(ask) == 1 else "they were"} {whole(off(ask, "asks_us"))}
  off.""" if ask else ""
    return f"""## In short

- **We tested the figures twice, the second time on a year that nobody here had looked at.** For a typical goal the page
  was {typical["off_by"]} points off. Chance alone would leave {typical["chance_would_leave"]}.
- **The counting is right.** NHS England publishes some of the same figures for {TESTED_ON} and {LAST}. Ours are within
  {apart:.0f} point{"s" * (round(apart) != 1)} of them. An AI that had not seen the project counted the figures again with [programs
  of its own](recount/), and they were the same. One that had worked on this folder did so for "Why 12 and not 30?", where the
  page counts other people, too: [every row was the same](recount/compared.py). [Their
  review](../review/statistician.md) says what stays open.
- **We put such questions to {spelled(len(ais))} AIs, too.** On their own, they were {whole(off(ais))} points off on average.
  The page was {known["like_them"]["off_by"]:.0f} off.{with_us}
  [Why not ask a chatbot?](#why-not-ask-a-chatbot)
- **They describe a group, not you.** For pain, knowing how somebody starts out hardly helps to tell how it will go for one person.
- **We see {100 - unseen} of 100 people who had the operation.** At hospitals where we see more, the figures are no lower. But
  how the others did, nobody can tell from these records.
- **Some answers in the records look wrong.** We found {spelled(len(found))} such places, always at particular hospitals.
  {left_out}
- **The figures for hip pain, walking and kneeling are probably too low.** Some people seem to have misread a question, and some
  who could kneel never try. The page says so."""


def how_it_was_tested():
    one, two = result("against_model")["typical_goal"], result("unseen_year")["typical_goal"]
    rule, years = result("rule")["questions"], result("years_together")["typical_goal"]
    first = lambda key: f"{median(rule[q['id']][key] for q in questions(['goal'])):.1f}"
    both, single = years["both_years_before"]["off_by"], (years["the_year_before"]["off_by"], years["the_first_year"]["off_by"])
    single = f"{single[0]}" if single[0] == single[1] else f"{single[0]} or {single[1]}"
    rows = [["First test", CHOSEN_ON, TESTED_ON,
             first("usual_gap"), first("gap_chance_would_leave"), one["ours"], one["best_full_model"]],
            ["Second test", f"{CHOSEN_ON} and {TESTED_ON}", UNSEEN,
             two["off_by"], two["chance_would_leave"], f"{two['skill']:.1f}", two["skill_of_better_full_model"]]]
    return f"""## Chosen, tested, tested again, then counted

1. **Chosen on {CHOSEN_ON}.** What the page asks for each goal was chosen on that year alone, by [a fixed
   rule](#for-statisticians).
2. **Tested on {TESTED_ON}.** Everyone operated on in that year got the figure the page would have shown them, counted from
   {CHOSEN_ON}. Then we compared it with what they reported.
3. **Tested again on {UNSEEN}, which nobody here had looked at.** Before we opened the answers of that year, we wrote down the
   test and what would count as a failure. Then we ran it once. [The plan and what came out](unseen-year.md) are in one file.
4. **Counted from all three.** Only then did the new year go into the page. It now counts {sum(first_operations().values()):,}
   first operations from April 2022 to March 2025.
5. **To be tested on the next year.** [The plan for 2025/26](NEXT-YEAR.md) is written down already: which figures, which people,
   what will count as failed, and what we change then.

{table(["A typical goal", "Counted from", "Tested on", "Off by", "Chance alone", "Skill", "Full model"], rows)}

The next section says what these mean. The figures on the page now have had no test of their own, because no year is left. They
should do no worse. Told from both years before it, the figures for {LAST} were {both} points off. Told from one of them it was
{single}. Two things changed after the second test: the page leaves out the answers about the knee giving way at one more NHS
trust (RCB), and for hip pain it now asks how bad the pain is today. [Why](#for-statisticians)."""


def goal_by_goal():
    unseen, years, before = result("unseen_year")["goals"], result("years_together")["questions"], result("than_before")["goals"]
    tables = []
    for joint in JOINTS:
        rows = []
        for q in questions(["goal"]):
            if q["joint"] == joint:
                shown, tested = years[q["id"]]["on_the_page"], unseen[q["id"]]
                rows.append([q["name"], f"{shown['everyone_rounded']}", f"{shown['answers_run_from']} to {shown['answers_run_to']}",
                             f"{before[q['id']]['everyone']['of_100'][0]:.0f}", f"{tested['off_by']:.1f}",
                             "{:.1f} ({:.1f} to {:.1f})".format(tested["skill"], *tested["skill_range"]),
                             f"{max(tested['skill_of_full_models'].values()):.1f}"])
        head = [f"A new {joint}", "Everyone", "People like you", "Better than before", "Off by", "Skill", "Full model"]
        tables.append(table(head, rows))
    usual, pain = result("unseen_year")["typical_goal"], [unseen[f"{joint}-pain"]["skill"] for joint in JOINTS]
    others = max(result("rule")["questions"][q["id"]]["skill"] for q in questions(["overall", "worry"]))
    worries = questions(["worry"])
    return f"""## Goal by goal

Counted from all three years:

- **Everyone**: how many of 100 people could do it afterwards.
- **People like you**: the figure depends on your answers. Nine in ten people are shown one in this range.
- **Better than before**: how many of 100 gave a better answer than before the operation.

From the second test:

- **Off by**: we put people in ten groups by the figure they were shown. This is how far it usually was from what a group
  reported.
- **Skill**: 0 is no better than telling everyone the average. 100 would be perfect foresight. In brackets is the 95% range.
- **Full model**: the skill of the better of two statistical models that see the whole form, age, sex and region.

{(chr(10) * 2).join(tables)}

- Three figures were further off than the rest, all for a new knee: kneeling, pain and sleeping. People did a little worse in
  these in {UNSEEN} than people who had started out alike before, and not only at a few hospitals.
- For pain, matching hardly helps: skill {pain[0]} for knees and {pain[1]} for hips. People who start out alike can end up with
  very different pain.
- It helps even less for the two questions about the result as a whole and for the worries: skill {others} at most, in the first
  test. For {sum(not q["traits"] for q in worries)} of the {len(worries)} worries nothing people said before the operation
  helped enough, so everyone gets the same figure.
- A full model does a little better: {usual["skill_of_better_full_model"]:.1f} against {usual["skill"]:.1f} for a typical goal.
  We keep the simple rule, because each of its answers is a count of real people that anyone can check."""


def how_it_is_made():
    return f"""## How a figure is made

1. The page starts with everyone who had that joint replaced for the first time and answered the question afterwards.
2. It asks what you can do now, and one or two things about you. Which ones depends on the goal.
3. It keeps the people who gave the same answers, one question at a time. It stops at the last group with at least {MINIMUM}
   people, and never shows a group under {OFFERED}. A question you skip is passed over.
4. It says how many of 100 of them could do it. There is no model and there are no weights."""


def what_people_ask():
    alone, hospitals, age = result("alone")["all_goals"], result("hospitals")["typical_goal"], result("age")
    adds = max(goal["skill_age_would_add"]["points"] for goal in age["goals"].values())
    example = {name: f"{group['of_100']:.0f}" for name, group in age["our_example"].items()}
    spread, start = hospitals["between_hospitals"], hospitals["from_own_starting_point"]
    chance, places = hospitals["of_100_due_to_chance"], hospitals["a_hospital_could_be_on_any_of_100_places"]
    before = result("than_before")
    knee, hip = ([f"{share:.0f}" for share in before["goals"][f"{joint}-pain"]["everyone"]["of_100"]] for joint in JOINTS)
    low = [before["less_pain_is_it_fair"][joint]["less_pain_is_probably_too_low_by"] for joint in JOINTS]
    return f"""## What people ask

**Did it hurt less than before?** For {knee[0]} of 100 people with a new knee it did. For {knee[1]} it was the same, and for
{knee[2]} it was worse. With a new hip it was {hip[0]}, {hip[1]} and {hip[2]}. The mistakes we can see make these figures too
low, by about {low[0]:.0f} point for knees and {low[1]:.0f} for hips. But not all of it is the operation: people have one when
the pain is bad, and for some it would have eased anyway.

**Why doesn't it ask my age?** Asking for it would add {adds} points of skill at most. But for some people it matters. In our
example, a woman with a disability who can't kneel, the page says {example["all"]} of 100. For those under 60 it was
{example["under 60"]}, and for those aged 80 or over {example["80 or over"]}. So below each answer the page shows what it was at
four ages, and nobody has to tell us theirs. Some goals have an age group that does less well than the figure says. See [what
could mislead you](#what-could-mislead-you-and-what-the-page-does).

**Why not just count my own hospital?** It has too few people like you. The typical patient would find
{alone["typical_number_at_own_hospital"]} there, and about {round(alone["typical_number_in_england"], -2):,} in all of England.

**Do hospitals differ?** A little. For a typical goal, and with chance taken out, two in three hospitals are within about
{spread:.0f} points of what we would expect for their patients. Where you start matters more. It spreads the figures by about
{start:.0f} points.

**Which hospital is best?** These figures can't say. In a list of hospitals, {chance:.0f} in 100 of the differences would be
chance, and a typical one could stand on any of {places:.0f} places out of 100. The rest is not only care. It is also who
answered, how they were asked, and what we don't know about the patients. So a hospital's own page shows its figure next to the
one we would expect for its patients. It says so when chance alone hardly explains the difference, and it never says better or
worse."""


def asked_without_us():
    alone, asking = result("ai_alone"), result("ai_asks_us")
    known, ais, ask = alone["compared_with"], closest_first(alone), [about for _, about in pairs(alone, asking)]
    here = sum(ai["ran_here"] for ai in ais)
    who = listed([f"{spelled(n)} {where}" for n, where in (
        (here, "AIs that run on one desktop computer"), (len(ais) - here, "in a data centre")) if n])
    of_them = lambda key: f"{min(ai['first'][key] for ai in ais)} to {max(ai['first'][key] for ai in ais)}"
    fewer = "".join(f", {ai['name']} with {ai['first']['questions']} of the questions" for ai in ais if some_of(ai["first"], alone))
    rows = [["The page: people like them", known["like_them"]["off_by"], far(known["like_them"])],
            ["One figure for everyone", known["everyone"]["off_by"], far(known["everyone"])],
            [f"The {spelled(len(ais))} AIs, on their own{fewer}", of_them("off_by"), f"{of_them('more_than_10_off')} of 100"]]
    rows += [[f"{ai['name']}, thinking at length first{some_of(ai['thinking'], alone)}", ai["thinking"]["off_by"],
              far(ai["thinking"])] for ai in ais if off([ai], "thinking")]
    rows += [[f"{about['name']}, when it asks us{some_of(about['asks_us'], alone)}", about["asks_us"]["off_by"],
              far(about["asks_us"])] for about in ask]
    then_asked = f" Then we let {listed([about['name'] for about in ask])} ask us." if ask else ""
    plans = ("Both tests, and what we would say for each result, were written down before: [on its own](ai-alone.md), and [when it "
             "asks us](ai-asks-us.md).") if ask else (
        "[The test](ai-alone.md), and what we would say for each result, were written down before. [A second one](ai-asks-us.md), "
        "with an AI that may ask us, is planned in the same way, and nobody has made its visits yet.")
    return f"""## Why not ask a chatbot?

You can, so we tested how good its answer is. We put {len(alone["questions"])} questions about people operated on in {UNSEEN} to
{who}, and compared their numbers with what these people reported.{then_asked} Our own figures were counted from the two years before.

{table(["", "Off by, on average", "More than 10 points off"], rows)}

{verdict(alone)}{" " + asking_helped(alone, asking) if ask else ""}

[What we found, in plain words](../docs/WITHOUT-US.md), says more. {plans}"""


def who_is_in_it():
    who, late = result("who_answers"), result("late_forms", needed=False)
    operations, share = first_operations(), who["in_the_records_of_100_first_operations"]
    steps = ("operated", "filled_in_the_first_form", "sent_the_second_form", "returned_it", "rows_in_the_files")
    rows = [[year, *(f"{people[step]:,}" for step in steps), f"{100 * people[steps[-1]] / people[steps[0]]:.0f}"]
            for year, people in who["from_operation_to_answer"].items() if year in COUNTED]
    lost, rates = who["of_100_people_operated_on"], who["hospitals_with_many_and_with_few"]
    groups = rates["in_the_files"]["our_example"]["four_groups"]
    same = rates["returned"]["kneeling"]["10_more_in_100"]["same_hospital_from_year_to_year"]
    blank, helped = ({joint: abs(who[key][joint]["points"]) for joint in JOINTS}
                     for key in ("left_the_overall_questions_blank", "had_help_with_the_second_form"))
    example, seen = result("age")["our_example"]["all"]["of_100"], share["all"] / 100
    came_late = "\n- **People whose forms came in late did not do worse** than the others. See `late_forms.json`." if late else ""
    others = [f"{other['finding']} ([{other['source']}]({other['url']}))" for other in who["what_others_found"]]
    supposed = who["if_everybody_we_do_not_see_had_done_as_much_worse_as_those_who_had_help"]
    head = ["", "Operated", "Filled in the first form", "Were sent the second", "Sent it back", "In the files", "Of 100 operated"]
    return f"""## Who is in the records, and who is not

The NHS asks people who get a new hip or knee to fill in the same form twice: before the operation, and at least six months
after it. NHS England publishes the answers without names. We use April 2022 to March 2025 and first replacements only:
{operations["knee"]:,} knees and {operations["hip"]:,} hips. That is {share["all"]:.0f} of 100 first operations. With the repeat
operations it looks like this. All but the last two columns are NHS England's own numbers.

{table(head, rows)}

**What could the other {100 - share["all"]:.0f} do to a figure?** If none of them could kneel, the {example:.0f} of 100 in our
example would be {example * seen:.0f}. If all of them could, it would be {example * seen + 100 * (1 - seen):.0f}. That is
arithmetic. This is what the files say:

- **How it went can have kept at most {lost["filled_in_the_first_form_only"]} of 100 silent.** Of 100 people operated on,
  {lost["never_filled_in_the_first_form"]} never filled in the first form, before the operation.
  {lost["filled_in_the_first_form_only"]} filled it in, but no second one came back.
  {lost["sent_back_both_but_could_not_be_matched"]} sent back both, but these could not be matched to a hospital record.
  {lost["in_the_files"]} are in the files.
- **Where we see more people, the figures are no lower.** We put the people of our example in four groups, from the hospitals
  with the fewest patients in the files ({groups[0]["of_100"]} of 100) to those with the most ({groups[-1]["of_100"]} of 100).
  The figure is {", ".join(f"{group['points']:.0f}" for group in groups[:-1])} and {groups[-1]["points"]:.0f}.
- **When more or fewer people of the same hospital replied, its figures hardly moved.** For 10 more of 100 who sent the form
  back, the one for kneeling changed by {same["points"]} points (95% range {same["range"][0]:.1f} to
  {same["range"][1]:.1f}).{came_late}
- **There is a hint that the others did a little worse.** People who sent the second form back but left out how they rate the
  result did {blank["knee"]:.1f} (knee) and {blank["hip"]:.1f} points (hip) worse than people who started out alike. Those who
  had help with the form did {helped["knee"]:.1f} and {helped["hip"]:.1f} worse.
- **What it could mean:** if everybody we don't see had done as much worse as those who had help, everyone's figure for a
  typical goal would be about {supposed["a_typical_goal_is_lower_by"]:.0f} points lower. For kneeling it would be
  {supposed["knee-kneel"]["it_would_be"]:.0f} of 100, and not {supposed["knee-kneel"]["counted"]:.0f}. That is a supposition and
  not a limit. `who_answers.json` has it for each goal.
- **What others found:** {" ".join(others)}

NHS England publishes {LAST} as [management information]({release()}) and not as an official statistic, because the records were
hard to process and few people answer. It says that the figures should be treated with caution."""


def answers_that_look_wrong():
    quality = result("quality")
    faults, more, pattern = quality["faults"], quality["search_for_more"], quality["a_different_pattern"]
    rows = [[f["name"][0].upper() + f["name"][1:], f["where"][0].upper() + f["where"][1:], f["what"]] for f in faults["found"]]
    waiting = faults["not_left_out_yet"]
    left_out = f"The page still counts these: {listed(waiting)}." if waiting else "The page leaves all of them out, in all years."
    others = len(more["not_explained_by_the_faults_above"])
    return f"""## Answers that look wrong

These answers don't fit what the same people say on the rest of the form. We don't know why. **It says nothing about care at
these hospitals.** {left_out} [faults.md](faults.md) describes each one, with a way to see it for yourself.

{table(["Which answers", "Where", "What we see"], rows)}

- We searched every answer the page uses, at every hospital in each year, for swapped ends: {more["tests"]:,} tests. Besides the
  ones above, {spelled(others)} stood out. Leaving them out would move no figure by more than
  {more["leaving_them_out_would_move_no_figure_by_more_than"]} points.
- At one NHS trust ({pattern["desk"]}) the forms are unusual in another way too. {pattern["what"]} We count them, but we don't
  compare this trust with others."""


def what_could_mislead():
    found = "\n\n".join(f"**{f['what']}** {f['found']} *What we do:* {f['what_to_do']}" for f in result("watch_out")["findings"])
    return f"""## What could mislead you, and what the page does

We went through every set of answers a visitor can give. This is what we found, worst first.

{found}"""


def if_one_hospital_lies():
    found, pattern = result("one_liar"), result("quality")["a_different_pattern"]
    rule, honest, review = found["rule"], found["honest_regions"], found["the_lie_of_the_review"]
    one, two, without = found["one_lying_desk"], found["two_lying_desks"], found["without_one_hospital"]
    said, moved = review["its_lie"], found["all_good_results_moved_to_one_group"]
    first, second = (100 * row["room_used"] for row in honest["closest"][:2])
    visitors = lambda some, part: some[f"for {part} of 100 visitors at most"]
    gone = honest["if_so_many_regions_do_not_answer"]
    small = one["by_people_in_the_group"][f"{OFFERED} to {MINIMUM - 1}"]["most"]
    rows = [["Half of the visitors, at most", visitors(one, 50), visitors(two, 50)],
            ["95 of 100 visitors, at most", visitors(one, 95), visitors(two, 95)],
            [f"The worst group of {MINIMUM} people or more", one["most"], two["most"]]]
    return f"""## If one hospital lies

A hospital's table looks like random numbers, so nobody sees which hospital lies. And one is enough. In [an attack on our own
desks](../review/attack.md) one of them made the page say {said["without_the_rule"]} of 100 instead of {review["of_100"]}. But the
page adds up nine regions that know nothing of each other, and they differ by little. So it compares each region with all the
others first. One whose numbers don't fit is left out of that question, and the page says which.

**What fits.** Take a region away, and the figure may move by no more than chance explains and {rule["points_wider"]} points. That
holds for every group of at least {rule["groups_of_at_least"]} people, and for each number that the page shows of it. And no region may
have more than twice as many people in a group as all the others together.

- **No region goes out today.** The {rule["points_wider"]} points were chosen on {CHOSEN_ON} and {TESTED_ON}: the smallest whole number with
  which all nine stayed in, in each year and in both together. With {UNSEEN}, too, they all stay in, for every question. The closest one
  uses {first:.0f} of 100 parts of its room, the next one {second:.0f}. If two regions don't answer, an honest one can go out as well:
  that was so in {gone["2"]["an_honest_region_goes_out"]} of {gone["2"]["tables"]:,} cases.
- **The lie from the attack is noticed.** The page leaves that region out and says {said["with_the_rule"]} of 100.
- **A smaller lie is not.** Somebody who knows the rule can still make the page say {review["at_most"]} of 100 there, or
  {review["at_least"]}. We let a desk in each region lie about every group, up and down, as much as the rule lets through:

{table(["By how many points a figure can be moved", "One lying desk", "Two in two regions"], rows)}

- **Small groups are less safe.** With fewer than {MINIMUM} people one desk can move a figure by up to {small:.0f} points. The page never
  starts with such a group. It doesn't offer one in which a region breaks the rule.
- **One hospital makes the rule as wide as it is.** The answers from the NHS trust {without["hospital"]} are unlike all others.
  {pattern["what"]} With them it takes {rule["points_wider"]} points, and one lying desk can move the figure by up to
  {visitors(one, 50):.0f} for half of the visitors. Without them it would be {without["points_wider"]} and {visitors(without["one_lying_desk"], 50):.0f}. We
  count these patients all the same, because they did answer.
- **It takes several regions.** At least {spelled(rule["regions_that_stay"])} have to stay. Whoever has fewer can't tell which one is wrong."""


def what_it_cannot_tell():
    return """## What these figures can't tell you

- **Whether to have the operation.** Everyone in the records had it. How they would be without it is not in there. So "better
  than before" is not the same as "better because of it".
- **What causes what.** People who feel anxious do less well afterwards. That does not mean that feeling better would change the
  knee.
- **How it goes on.** The second form is filled in once, at least six months after the operation.
- **Which kind of operation.** The files don't say whether a knee was replaced in full or in part.
- **Anything about private patients.** Only operations paid for by the NHS are counted, wherever they were done.
- **How many people it was, exactly.** The files count operations. Someone with two new knees can be in them twice."""


def for_statisticians():
    quality, orders, asking = result("quality"), result("rule")["orders"], result("way_of_asking")
    years, exception = result("years_together"), result("than_before")["hip_pain_asks_one_thing_more"]
    both, last = (years["typical_goal"][name] for name in ("both_years_before", "the_year_before"))
    chose = listed(f"whether somebody {catalogue()['traits'][trait]['short']['yes']}" for trait in exception["our_rule_chose"])
    skill = exception["skill"][f"told from the years before, tested on {LAST}"]
    third = exception["why_it_comes_first"]["last"]
    places, looks = asking["where"][LAST], asking["how_the_forms_look"]["everywhere"]
    example = asking["goals"]["knee-kneel"]["our_example"]
    moved = {name: {q: abs(goal[name]["everyone_to"] - goal[name]["everyone_from"]) for q, goal in asking["goals"].items()}
             for name in ("without_the_other_way", "without_the_four_groups")}
    clean, real = quality["misread"]["in_plain_words"][4:6]
    hidden = {joint: f"{quality['age_and_sex_withheld'][joint]['of_100']:.0f} of 100 {joint}s" for joint in JOINTS}
    twice = sum(quality["repeated_rows"][joint]["in_the_files_of_two_years"] for joint in JOINTS)
    checks = result("watch_out")["in_order"]
    holds = next(check for check in checks if "range we state hold" in check["checked"])
    return f"""## For statisticians

**How do you know that nobody here had looked?** You have only our word. What you can check is the order in the history of
this repository. The plan, the script and the result came one after the other, each in a commit of its own. This shows the three:

```sh
git log --reverse --diff-filter=A --format="%ad  %s" -- research/unseen-year.md research/unseen_year.py research/results/unseen_year.json
```

The test keeps the catalogue it was made with, so `unseen_year.py` still gives that result. We tidied the history before the code
became public, and [say what that changed](unseen-year.md#what-happened).

**How hard was the second test?** It asked whether the figures hold for new people in a new year. They were treated at mostly
the same hospitals and filled in the same form. It can't show that they hold in another country, or for those who don't answer.

**Why count three years, and not only the last?** Older years do no harm. Told from both years before it, the figures for {LAST}
were {both["off_by"]} points off for a typical goal, and told from {TESTED_ON} alone {last["off_by"]}. The skill was the same.
And a typical figure then rests on {both["people_behind_a_typical_figure"]:,} people and not on
{last["people_behind_a_typical_figure"]:,}.

**Did the rule choose everything the page asks?** All but one thing. For hip pain it chose to ask {chose}. The page also asks
how bad the pain is today. On {CHOSEN_ON} that removes {exception["of_100_errors_removed_by_todays_pain"]:.1f}% of the error,
and our rule wants {exception["our_rule_asks_for_at_least"]:g}%. But people expect to be asked, and the page can then say how
many of them had less pain than before. It does no harm: on {LAST} the skill is {skill["with_todays_pain"]:.2f} with it and
{skill["as_chosen"]:.2f} without. It comes first, because in third place {spelled(third["answer_about_today_not_used"])} of
{third["kinds_of_visitor"]} kinds of visitor would get a figure that ignores what they said about today.

**Did the way of asking change?** It seems so. At {places["hospitals"]} of {places["of"]} hospitals, NHS England's file for
{LAST} has exactly as many second forms down as sent as came back, which can hardly be a count of what was sent.
{places["of_100_forms"]} of 100 forms came from such places, and {asking["where"][CHOSEN_ON]["of_100_forms"]} of 100 in
{CHOSEN_ON}. The forms look different, too: {looks["other_way"]["with_a_blank_of_100"]:.0f} of 100 leave a question blank there,
and {looks["usual_way"]["with_a_blank_of_100"]:.0f} elsewhere. What that seems to do to two figures is [in the list
above](#what-could-mislead-you-and-what-the-page-does). Without these forms no figure for everyone moves by more than
{max(moved["without_the_other_way"].values()):.1f} points, and our example is {example["without_the_other_way"]["of_100"]} of
100 instead of {example["now"]["of_100"]}. Without the four private groups at which nearly all of the change happened it is
{example["without_the_four_groups"]["of_100"]}.
{spelled(sum(move >= 2 for move in moved["without_the_four_groups"].values())).capitalize()} figures for everyone would then
fall by 2 points or more, because the patients of these groups start out better.

How each thing was done:

- **Skill** is the Brier skill score against the average of the years that the figures were counted from. Its range comes from
  {DRAWS:,} draws of whole hospitals.
- **Choosing the questions**: forward selection on {CHOSEN_ON} with the page's own rule, each person compared with the others
  and never with themselves. A question must remove {100 * WORTH_IT:g}% of the error, and there are {MOST_TRAITS} at most. Age,
  living alone and earlier surgery were candidates too. A second, clean script finds {orders["same_as_catalogue"]} of the
  {orders["questions"]} orders again. The others differ by {orders["largest_difference_in_skill"]} points of skill at most, so
  we kept ours.
- **Full models**: a logistic regression with a penalty chosen by cross-validation, and gradient boosted trees.
- **Between hospitals**: the Paule-Mandel estimate of the true variance of each hospital's gap from what its matched patients
  would be expected to report, with a Q-profile interval. One hospital has two limits around that expectation, both binomial. Inside
  the one at 95% the page says that the figure is nothing unusual. Outside the one at {100 * LIMITS:g}% it says that chance alone hardly
  explains the difference.
- **Swapped answers**: for each question, hospital and year we fit the share of forms with the scale turned round. What to
  expect comes from the person's answers about their health in general, or, for the other questions, from the twelve about the
  joint. We count it from {SURE} on twice the log likelihood ratio.
- **Misread answers**: two signs, described in `misread.py`. {clean} {real}
- **The range on the page** is the 95% Wilson interval, made wider on each side and rounded outwards. It is meant to cover chance
  and the changes from one year to the next. It does not cover who answered. {holds["checked"]} {holds["found"]}
- **The files**: the twelve answers add up to the published score on every form where all were given. {twice} first operations
  are in the files of two years and count twice. Age and sex are hidden for {hidden["knee"]} and {hidden["hip"]}, where someone
  could be recognised.
- **Also checked, and in order**: {" ".join(check["checked"] for check in checks if check is not holds)} The answers are in
  `results/watch_out.json`."""


def run_it():
    files = [
        ("direct_counts", "every table, counted straight from the files, to test the hidden sums against"),
        ("rule", "how the questions were chosen, and the first test"),
        ("against_model", "our rule next to two full statistical models, in the first test"),
        ("unseen_year", "the second test, on the year that nobody here had looked at"),
        ("years_together", "what the page shows now, how the three years differ, and why it counts all of them"),
        ("ranges", "how wide the range beside each figure is, and how often it held in a later year"),
        ("than_before", "better, the same or worse than before the operation, for every goal"),
        ("age", "what age and sex would add"),
        ("alone", "how many people like you one hospital has"),
        ("like-you", "how often the number for people like you is another than everyone's, made by `like-you.mjs`"),
        ("hospitals", "how much hospitals differ once patients are matched"),
        ("hospital_limits", "for each hospital, what is expected for its patients and when a figure is unusual"),
        ("ai_alone", "what AIs say when they are asked such numbers without us, next to what people reported"),
        ("ai_asks_us", "what the same AIs say when they may ask us"),
        ("way_of_asking", "hospitals that seem to collect the second form in another way, and what that does"),
        ("quality", "what is in the records, what is missing, what looks wrong and what was misread"),
        ("who_answers", "what can be said about people who did not answer"),
        ("late_forms", "people whose forms came in late"),
        ("watch_out", "what could mislead a visitor"),
        ("one_liar", "how far one lying hospital could still move a figure, and the rule that keeps it small"),
        ("languages", "which languages people speak in England who speak little or no English"),
    ]
    catalogue = CATALOGUE.relative_to(ROOT).as_posix() if CATALOGUE.is_relative_to(ROOT) else CATALOGUE.name
    nhs = "https://files.digital.nhs.uk"
    return f"""## Run it yourself

You need Python 3.12 and Node. In the project folder:

```
npm run data
python -m pip install -r research/requirements.txt
python research/run_all.py
```

The first line downloads the six files of records from NHS England and checks them. The last takes about four minutes and
writes everything again, this page and [faults.md](faults.md) included. In parts it can run side by side: `run_all.py` says how.
Only two are not made again. `late_forms.json` needs two older files, and `late_forms.py` says where they are. For
`languages.json` run `python research/languages.py`, which asks the Office for National Statistics for Census 2021.

{table(["In `results/`", "What it says"], [[f"`{name}.json`", what] for name, what in files])}

Each is made by the script of the same name. `hospital_spread.py` makes the two about hospitals. The questions, their order and
what is left out come from `{catalogue}`. Change that file, run the last line again, and you see what follows. The tests are not
touched by that. They use the catalogue they were made with, which is kept in `data/`.

`data/ai-alone/` and `data/ai-asks-us/` hold what the AIs were asked, and every answer, word for word. `run_all.py` only counts
them again. To ask another AI, see [ai-alone.md](ai-alone.md#ask-another-ai). `ai_languages.json` and `ai_alarms.json` don't come
from the records either. They say what our own AI agents heard: see [what the AI adds](../docs/WHAT-THE-AI-ADDS.md).

Also in `data/` are five small files from NHS England. Participation, unchanged, for
[2022/23]({nhs}/7C/32DD9D/PartLink%20Hip%20and%20Knee%20Replacements%202223.csv),
[2023/24]({nhs}/6F/E5C112/PartLink%20Hip%20and%20Knee%20Replacements%202324%20FOR%20UPLOAD.csv) and
[2024/25]({nhs}/9E/5F9FF1/PartLink%20Hip%20and%20Knee%20Replacements%202425.csv). And the key facts, cut to the rows for
England, for [2023/24]({nhs}/AE/1190DB/Key%20Facts%20Hip%20and%20Knee%20Replacements%202324%20upload.csv) and
[2024/25]({nhs}/86/45A8BF/Key%20Facts%20Hip%20and%20Knee%20Replacements%202425.csv).

Contains information from NHS England, licensed under the
[Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/)."""


def main():
    start = """# How good are the numbers?

A Hundred Like You tells people how many of a hundred people like them could do something again after a new hip or knee. This
folder tests those figures and shows where they are weak. Everything is counted from records that NHS England publishes.
[A few lines](#run-it-yourself) make it all again, this page included."""
    return write_page("README.md", "\n\n".join([
        start, in_short(), how_it_was_tested(), goal_by_goal(), how_it_is_made(), what_people_ask(), asked_without_us(),
        who_is_in_it(), answers_that_look_wrong(), what_could_mislead(), if_one_hospital_lies(), what_it_cannot_tell(),
        for_statisticians(), run_it()]))


if __name__ == "__main__":
    print(main())
