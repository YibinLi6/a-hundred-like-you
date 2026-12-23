"""Writes research/README.md from the results, so that no number in it is typed by hand.

run_all.py calls this last. To change the words, change them here.
"""
import json
from statistics import median

from common import (CATALOGUE, CHOSEN_ON, DRAWS, MINIMUM, OFFERED, ROOT, TESTED_ON, question, questions, result, spelled,
                    table, write_page)
from find_faults import SURE
from hospital_spread import LIMITS
from rule import MOST_TRAITS, WORTH_IT

JOINTS = ("knee", "hip")


def bullets(sentences):
    return "\n".join(f"- {sentence}" for sentence in sentences)


def typical(key):
    """The median over the goals of something rule.py measured."""
    return median(result("rule")["questions"][q["id"]][key] for q in questions(["goal"]))


def everyone(question_id):
    """Of all people in the records, how many of 100 did it, from the direct counts."""
    q, regions = question(question_id), result("direct_counts")["questions"][question_id]["regions"].values()
    people = can = 0
    for cells in regions:
        for i, count in enumerate(cells):
            people += count
            can += count * (q["levels"][i % len(q["levels"])] in q["counted"])
    return 100 * can / people


def in_short():
    quality, unseen = result("quality"), result("who_answers")["what_if"]["of_100_operated_we_do_not_see"]
    found, waiting = quality["faults"]["found"], quality["faults"]["not_left_out_yet"]
    apart = max(abs(counts["our_count"][key] - counts["official"][key])
                for counts in (quality["against_nhs_england"][joint] for joint in JOINTS)
                for key in counts["official"] if key != "people")
    left_out = f"The page does not leave out {spelled(len(waiting))} of them yet." if waiting else "The page leaves all of them out."
    within = f"{apart:g} point" + ("" if apart == 1 else "s")
    return f"""## In short

- **The counting is right.** Where NHS England publishes the same figure, ours is within {within} of it.
- **The figures held a year later.** We chose the questions on {CHOSEN_ON} and tested them on {TESTED_ON}. For a typical goal the
  page was {typical("usual_gap"):.1f} points off. Chance alone would leave {typical("gap_chance_would_leave"):.1f}.
- **They describe a group, not you.** For pain, knowing how somebody starts out hardly helps.
- **We see {100 - unseen} of 100 people who had the operation.** Nobody can tell from these records how the others did.
- **Some answers in the records look wrong.** We found {spelled(len(found))} such places, always at particular hospitals. {left_out}
- **The figures for hip pain and for walking are probably a little too low.** Some people seem to have misread the question. The
  page says so."""


def goal_by_goal():
    rule, model = result("rule"), result("against_model")
    tables = []
    for joint in JOINTS:
        rows = []
        for q in questions(["goal"]):
            if q["joint"] == joint:
                ours, full = rule["questions"][q["id"]], model["questions"][q["id"]]
                rows.append([q["name"], f"{everyone(q['id']):.0f}", f"{ours['answers_run_from']} to {ours['answers_run_to']}",
                             f"{ours['usual_gap']:.1f}", "{:.1f} ({:.1f} to {:.1f})".format(ours["skill"], *ours["skill_range"]),
                             f"{full['skill'][full['best_model']]:.1f}"])
        tables.append(table([f"A new {joint}", "Everyone", "People like you", "Off by", "Skill", "Full model"], rows))
    usual = model["typical_goal"]
    return f"""## Goal by goal

We gave everyone operated on in {TESTED_ON} the figure the page would have shown them, counted from {CHOSEN_ON} alone. Then we
compared it with what they reported.

- **Everyone**: how many of 100 people could do it afterwards.
- **People like you**: the figure depends on your answers. Nine in ten people are shown one in this range.
- **Off by**: we put people in ten groups by the figure they were shown. This is how far it usually was from what a group reported.
- **Skill**: 0 is no better than telling everyone the average. 100 would be perfect foresight. In brackets is the 95% range.
- **Full model**: the skill of the better of two statistical models that see the whole form, age, sex and region.

{(chr(10) * 2).join(tables)}

{bullets(rule["in_plain_words"][1:3])}
- A full model does a little better: {usual["best_full_model"]} against {usual["ours"]} for a typical goal. We keep the simple rule,
  because each of its answers is a count of real people that anyone can check."""


def how_it_is_made():
    return f"""## How a figure is made

1. The page starts with everyone who had that joint replaced for the first time and answered the question afterwards.
2. It asks what you can do now, and one or two things about you. Which ones depends on the goal.
3. It keeps the people who gave the same answers, one question at a time. It stops at the last group with at least {MINIMUM} people,
   and never shows a group under {OFFERED}. A question you skip is passed over.
4. It says how many of 100 of them could do it. There is no model and there are no weights."""


def what_people_ask():
    alone, hospitals = result("alone")["all_goals"], result("hospitals")["typical_goal"]
    adds = max(goal["skill_age_would_add"]["points"] for goal in result("age")["goals"].values())
    spread, start = hospitals["between_hospitals"], hospitals["from_own_starting_point"]
    chance, places = hospitals["of_100_due_to_chance"], hospitals["a_hospital_could_be_on_any_of_100_places"]
    return f"""## What people ask

**Why doesn't it ask my age?** What you can do now already says most of what your age would. Asking for it would add {adds} points
of skill at most. Some goals have an age group that does less well than the figure says. See
[what could mislead you](#what-could-mislead-you-and-what-the-page-does).

**Why not just count my own hospital?** It has too few people like you. The typical patient would find
{alone["typical_number_at_own_hospital"]} there, and about {round(alone["typical_number_in_england"], -2):,} in all of England.

**Do hospitals differ?** A little. For a typical goal, and with chance taken out, two in three hospitals are within about
{spread:.0f} points of what we would expect for their patients. Where you start matters more. It spreads the figures by about
{start:.0f} points.

**Which hospital is best?** These figures can't say. In a list of hospitals, {chance:.0f} in 100 of the differences would be chance,
and a typical one could stand on any of {places:.0f} places out of 100. The rest is not only care. It is also who answered, and what
we don't know about the patients. So a hospital's own page shows its figure next to the one we would expect for its patients. It
says so when chance alone hardly explains the difference, and it never says better or worse."""


def who_is_in_it():
    quality, who, late = result("quality"), result("who_answers"), result("late_forms", needed=False)
    operations = {joint: sum(year["first_time"] for year in quality["rows"][joint].values()) for joint in JOINTS}
    release = json.loads((ROOT / "tools" / "sources.json").read_text(encoding="utf-8"))["releasePage"]
    steps = ("operated", "filled_in_the_first_form", "sent_the_second_form", "returned_it", "rows_in_the_records")
    rows = [[name[0].upper() + name[1:], *(f"{c[step]:,}" for step in steps), f"{c['rows_of_100_operated']:.0f}"]
            for name, c in quality["coverage"].items()]
    hint = {joint: abs(who["left_the_overall_questions_blank"][joint]["points"]) for joint in JOINTS}
    change = who["change_from_one_year_to_the_next"]
    before, after = change["returned_of_100_asked"].values()
    fell = [abs(points) for points in change["points"].values()]
    came_late = " People whose forms came in late did not do worse." if late else ""
    others = [f"{other['finding']} ([{other['source']}]({other['url']}))" for other in who["what_others_found"]]
    return f"""## Who is in the records, and who is not

The NHS asks people who get a new hip or knee to fill in the same form twice: before the operation, and at least six months
after it. NHS England publishes the answers without names. We use April 2022 to March 2024 and first replacements only:
{operations["knee"]:,} knees and {operations["hip"]:,} hips.

{table(["", "Operated", "First form", "Sent the second", "Returned it", "In the records", "Of 100 operated"], rows)}

- **How the others did, nobody can tell from these files.** There is a hint that they did a little worse. People who sent the
  second form back but did not say how they rate the result did worse than people who started out alike, by {hint["knee"]} points for
  knees and {hint["hip"]} for hips.
- **What speaks against a large error:** replies fell from {before:.0f} to {after:.0f} in 100 from one year to the next, and results
  only by {min(fell)} to {max(fell)} points.{came_late}
- **What it could mean:** {who["in_plain_words"][-1][0].lower() + who["in_plain_words"][-1][1:]}
- **What others found:** {" ".join(others)}
- In January 2026 NHS England wrote [on the page of the release]({release}) that it had looked into problems with how old systems
  process this data. Because of that, and because few people answer, it wants to publish the next year as management information
  and not as an official statistic."""


def answers_that_look_wrong():
    quality = result("quality")
    faults, more, pattern = quality["faults"], quality["search_for_more"], quality["a_different_pattern"]
    rows = [[f["name"][0].upper() + f["name"][1:], f["where"][0].upper() + f["where"][1:], f["what"]] for f in faults["found"]]
    waiting = faults["not_left_out_yet"]
    left_out = f"The page does not leave these out yet: {', '.join(waiting)}." if waiting else "The page leaves all of them out."
    return f"""## Answers that look wrong

These answers don't fit what the same people say on the rest of the form. We don't know why. **It says nothing about care at these
hospitals.** {left_out} [faults.md](faults.md) describes each one for NHS England, with a way to see it for yourself.

{table(["Which answers", "Where", "What we see"], rows)}

- We searched every answer the page uses, at every hospital in each year, for swapped ends: {more["tests"]:,} tests. Besides the ones
  above, {spelled(len(more["not_explained_by_the_faults_above"]))} stood out, with too few forms to change any figure.
- At one NHS trust ({pattern["desk"]}) the forms are unusual in another way too. {pattern["what"]} We count them, but we don't
  compare this trust with others."""


def what_could_mislead():
    found = "\n\n".join(f"**{f['what']}** {f['found']} *What we do:* {f['what_to_do']}" for f in result("watch_out")["findings"])
    return f"""## What could mislead you, and what the page does

We went through every set of answers a visitor can give. This is what we found, worst first.

{found}"""


def what_it_cannot_tell():
    return """## What these figures can't tell you

- **Whether to have the operation.** Everyone in the records had it. How they would be without it is not in there.
- **What causes what.** People who feel anxious do less well afterwards. That does not mean that feeling better would change the
  knee.
- **How it goes on.** The second form is filled in once, at least six months after the operation.
- **Which kind of operation.** The files don't say whether a knee was replaced in full or in part.
- **Anything about private patients.** Only operations paid for by the NHS are counted, wherever they were done.
- **How many people it was, exactly.** The files count operations. Someone with two new knees can be in them twice."""


def for_statisticians():
    quality, orders = result("quality"), result("rule")["orders"]
    clean, real = quality["misread"]["in_plain_words"][4:6]
    hidden = {joint: f"{quality['age_and_sex_withheld'][joint]['of_100']:.0f} of 100 {joint}s" for joint in JOINTS}
    return f"""## Notes for statisticians

- **Skill** is the Brier skill score on {TESTED_ON} against the average of {CHOSEN_ON}. Its range comes from {DRAWS:,} draws of whole
  hospitals.
- **Choosing the questions**: forward selection on {CHOSEN_ON} with the page's own rule, each person compared with the others and never
  with themselves. A question must remove {100 * WORTH_IT:g}% of the error, and there are {MOST_TRAITS} at most. Age, living
  alone and earlier surgery were candidates too. A second, clean script finds {orders["same_as_catalogue"]} of the
  {orders["questions"]} orders again. The others differ by {orders["largest_difference_in_skill"]} points of skill at most, so
  we kept ours.
- **Full models**: a logistic regression with a penalty chosen by cross-validation, and gradient boosted trees.
- **Between hospitals**: the Paule-Mandel estimate of the true variance of each hospital's gap from what its matched patients would
  be expected to report, with a Q-profile interval. The limits for one hospital are binomial, at {100 * LIMITS:g}%, around that
  expectation.
- **Swapped answers**: for each question, hospital and year we fit the share of forms with the scale turned round. What to expect
  comes from the person's answers about their health in general, or, for the other questions, from the twelve about the joint. We
  count it from {SURE} on twice the log likelihood ratio.
- **Misread answers**: two signs, described in `misread.py`. {clean} {real}
- **The range on the page** is a 95% Wilson interval. It covers chance only. It does not cover who answered.
- **The files**: the twelve answers add up to the published score on every form where all were given, and no form is in there
  twice. Age and sex are hidden for {hidden["knee"]} and {hidden["hip"]}, where someone could be recognised.
- **Also checked, and in order**: {" ".join(check["checked"] for check in result("watch_out")["in_order"])} The answers are in
  `results/watch_out.json`."""


def run_it():
    files = [
        ("direct_counts", "every table, counted straight from the files, to test the hidden sums against"),
        ("rule", "how the questions were chosen, and how the page's rule did on the next year"),
        ("against_model", "our rule next to two full statistical models"),
        ("age", "what age and sex would add"),
        ("alone", "how many people like you one hospital has"),
        ("hospitals", "how much hospitals differ once patients are matched"),
        ("hospital_limits", "for each hospital, what is expected for its patients and when a figure is unusual"),
        ("quality", "what is in the records, what is missing, what looks wrong and what was misread"),
        ("who_answers", "what can be said about people who did not answer"),
        ("late_forms", "people whose forms came in late"),
        ("watch_out", "what could mislead a visitor"),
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

The first line downloads the four files of records from NHS England and checks them. The last takes about a minute and writes
everything again, this page and [faults.md](faults.md) included. Only `late_forms.json` is not made again. It needs two older
files, and `late_forms.py` says where they are.

{table(["In `results/`", "What it says"], [[f"`{name}.json`", what] for name, what in files])}

Each is made by the script of the same name. `hospital_spread.py` makes the two about hospitals. The questions, their order and
what is left out come from `{catalogue}`. Change that file, run the last line again, and you see what follows.

In `data/` are three small files from NHS England. They are unchanged, except that the third is cut to its rows for England:
participation in [2022/23]({nhs}/7C/32DD9D/PartLink%20Hip%20and%20Knee%20Replacements%202223.csv) and
[2023/24]({nhs}/6F/E5C112/PartLink%20Hip%20and%20Knee%20Replacements%202324%20FOR%20UPLOAD.csv), and the
[key facts for 2023/24]({nhs}/AE/1190DB/Key%20Facts%20Hip%20and%20Knee%20Replacements%202324%20upload.csv).

Contains information from NHS England, licensed under the
[Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/)."""


def main():
    start = """# How good are the numbers?

A Hundred Like You tells people how many of a hundred people like them could do something again after a new hip or knee. This
folder tests those figures and shows where they are weak. Everything is counted from records that NHS England publishes.
[One command](#run-it-yourself) makes it all again, this page included."""
    return write_page("README.md", "\n\n".join([
        start, in_short(), goal_by_goal(), how_it_is_made(), what_people_ask(), who_is_in_it(), answers_that_look_wrong(),
        what_could_mislead(), what_it_cannot_tell(), for_statisticians(), run_it()]))


if __name__ == "__main__":
    print(main())
