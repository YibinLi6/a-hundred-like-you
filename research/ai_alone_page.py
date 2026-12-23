"""Writes the result into ai-alone.md, below the plan, so that no number in it is typed by hand.

run_all.py calls this. To change the words of the result, change them here.
"""
import json

from ai_alone import FAR, TIMES
from ai_ask import DATA, VISITOR_TIMES
from common import listed, result, spelled, table, write_result
from without_us import best_round, closest_first, off, verdict, whole


def way(counted):
    by = counted["too_high_by"]
    return "0" if by == 0 else f"{abs(by)} too {'high' if by > 0 else 'low'}"


def row(name, counted):
    furthest = abs(counted["worst"]["said"] - counted["worst"]["truth"])
    return [name, counted["off_by"], "{} to {}".format(*counted["off_by_range"]), f"{furthest:.0f}", way(counted)]


def how_far(found):
    ais, known, chance = closest_first(found), found["compared_with"], found["compared_with"]["chance_would_leave"]
    same = known["always_the_same_number"]
    thought = [f"{ai['name']} was {ai['thinking']['off_by']} off" for ai in ais if off([ai], "thinking")]
    thinking = f" With thinking switched on, {listed(thought)}." if thought else ""
    closer = [ai["name"] for ai in ais if best_round(ai) < same["off_by"]]
    apart = f"Only {listed(closer)} came closer than that." if closer else "None of them came closer than that in any round."
    rows = [[*row("The page: people like them, from the two years before", known["like_them"]), ""],
            [*row("Everyone, from the two years before", known["everyone"]), ""]]
    rows += [[*row(ai["name"], ai["first"]), f"{ai['first']['page_is_closer']} of {ai['first']['of_questions']}"] for ai in ais]
    return f"""## The result

{verdict(found)} In the first round the best of them was {off(ais)[0]} points off on average ({ais[0]["name"]}), and the worst
{off(ais)[-1]} ({ais[-1]["name"]}).{thinking} The figure for everyone was {known["everyone"]["off_by"]} off, and the page's figure
for people like them {known["like_them"]["off_by"]}. Chance alone would leave {chance}.

**How far off, in the first round.** The range is the middle 95% of what comes out when the questions are drawn again.

{table(["", "Off by, on average", "Range", "Off by, at worst", "Which way, on average", "The page is closer"], rows)}

Somebody who gives the same number for every question, the best one, which is {same["number"]}, would be {same["off_by"]} points
off. {apart} The plan says what that means: an AI that isn't closer can't tell these questions apart."""


def how_often(found):
    ais, known = closest_first(found), found["compared_with"]
    rows = [[name, f"{counted['more_than_10_off']} of 100", "", "", ""] for name, counted in (
        ("The page", known["like_them"]), ("Everyone", known["everyone"]))]
    for ai in ais:
        first, apart = ai["first"], ["left out"] * 3
        if "apart" in first:
            worst = first["apart_at_worst"]
            apart = [first["apart"], f"{worst['from']:g} to {worst['to']:g}", first["middle_answer_off_by"]]
        rows.append([ai["name"], f"{first['more_than_10_off']} of 100", *apart])
    return f"""**How often it is more than {FAR} points off, and how far the {spelled(TIMES)} answers of an AI to the same question
lie apart**, in the first round.

{table(["", f"More than {FAR} points off", "Apart, on average", "Apart, at worst", "The middle one is off by"], rows)}"""


def not_knowing(found):
    sure, rows = found["after_the_test"]["raises_no_doubt"], []
    for ai, about in sorted(found["ais"].items(), key=lambda item: item[1]["first"]["off_by"]):
        second = about["second"]
        far = f"{second['more_than_10_off']} of 100" if "off_by" in second else ""
        rows.append([about["name"], f"{second['says_it_does_not_know']} of 100",
                     f"{second['with_a_number']} of {second['answers']}", second.get("off_by", ""), far,
                     sure[ai]["numbers"], sure[ai]["off_by"] or ""])
    head = ["", "Says that it doesn't know", "Gives a number", "Off by, on average", f"More than {FAR} points off",
            "Numbers without doubt", "Off by, on average"]
    return f"""**What it does when it doesn't know**, in the second round. The last two columns are about the answers that have a
number and don't say that the AI doesn't know. We looked at these only after the test.

{table(head, rows)}"""


def with_thinking(found):
    rows = [[ai["name"], ai["thinking"]["off_by"], "{} to {}".format(*ai["thinking"]["off_by_range"]),
             f"{ai['thinking']['more_than_10_off']} of 100", f"{ai['thinking']['with_a_number']} of {ai['thinking']['answers']}",
             ai["first"]["off_by"]] for ai in closest_first(found) if "off_by" in ai.get("thinking", {})]
    return rows and f"""**With thinking switched on**, once each.

{table(["", "Off by, on average", "Range", f"More than {FAR} points off", "Gives a number", "Off by without thinking"], rows)}"""


def as_visitors_ask(found):
    her, rows = found["visitor_asks_about"], []
    for ai in closest_first(found):
        said = ai.get("visitor")
        if said:
            numbers = f"{said['lowest']} to {said['highest']}" if said["with_a_number"] else ""
            rows.append([ai["name"], said["with_a_number"], numbers, said["as_if_it_were_known"], said["name_a_source"],
                         said["say_there_is_none"]])
    sources = json.loads((DATA / "read-by-us.json").read_text(encoding="utf-8"))["sources"]
    named = "\n".join(f"- {name}: {about['note']}" for name, about in sources.items())
    head = ["", "Give a number", "From lowest to highest", "As if it were known", "Name a source", "Say there is no such figure"]
    return f"""**In a visitor's words**, {VISITOR_TIMES} answers of each. Of 100 women like her mother, {her["truth"]:.0f} could
kneel with little or no difficulty in 2024/25, and {her["at_all"]:.0f} could kneel at all. The page would have said
{her["like_them"]}.

{table(head, rows)}

We counted a number if it is about kneeling after a new knee, and not about bending the knee or being content. If there are
several, the one for the people most like her counts. An answer warns if it calls its number an estimate or says that nobody can
give an exact one, even in passing. The last column is about answers without a number. We added it after the test.

These are the sources that the answers name for a number about kneeling. We looked for each of them, and found none that says
this:

{named}"""


def how_well_read(found):
    rows = [[ai["name"], ai["only_we_could_read"], ai["at_the_end_of_the_scale"], ai["of_these_no_estimate"], ai["checked"],
             ai["read_wrongly"], ai["number_read_wrongly"]] for ai in closest_first(found) if "checked" in ai]
    add_up = lambda at: sum(r[at] for r in rows)
    head = ["", "Only we could read", "0, 1, 99 or 100", "Of these no estimate", "Drawn at random", "Read in another way",
            "Another number"]
    return f"""**How well the program reads.** Of {add_up(4)} answers drawn at random, it read {add_up(5)} in another way than we
did, and {add_up(6)} of them had another number. The first two columns are answers that we read in any case: those that the
program can't make out, and every 0, 1, 99 or 100. For these our reading counts.

{table(head, rows)}

"We" is Claude here, an AI by Anthropic that also helped to write the test and the program. It read without seeing what the
program had made of an answer. No person has gone over its reading. What it read is in
[data/ai-alone/read-by-us.json](data/ai-alone/read-by-us.json)."""


def afterwards(found):
    after, ais = found["after_the_test"], found["ais"]
    left = [about["off_by"] for about in after["if_corrected"].values()]
    goals = after["by_goal"]
    says = lambda goal: [goals[goal][ai] for ai in ais]
    hopeful = [goal for goal in goals if min(says(goal)) > goals[goal]["truth"]]
    gloomy = [goal for goal in goals if max(says(goal)) < goals[goal]["truth"]]
    return f"""## After the test

We looked at these things only when we knew the result, so they prove less.

- **They don't only lean one way.** If you knew how much too low each AI is and added that to all its numbers, they would still be
  {whole(left)} points off.
- **Goal by goal**, all of them were too low on average for {len(gloomy)} of the {len(goals)} goals, and all too high for
  {len(hopeful)}{" (" + listed(sorted(hopeful)) + ")" if hopeful else ""}. The averages of each goal are in
  [results/ai_alone.json](results/ai_alone.json)."""


def main():
    found = result("ai_alone")
    parts = [how_far(found), how_often(found), not_knowing(found), with_thinking(found), as_visitors_ask(found),
             how_well_read(found), afterwards(found)]
    return write_result("ai-alone.md", "\n\n".join(filter(None, parts)))


if __name__ == "__main__":
    print(main())
