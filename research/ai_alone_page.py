"""Writes the result into ai-alone.md, below the plan, so that no number in it is typed by hand.

run_all.py calls this. To change the words of the result, change them here.
"""
import json

from ai_alone import FAR, ROUNDS, TIMES, from_to
from ai_ask import DATA, VISITOR_TIMES
from common import listed, often, result, spelled, table, write_result
from without_us import closest_first, first_only, not_asked, off, some_of, verdict, whole


def way(counted):
    by = counted["too_high_by"]
    return "0" if by == 0 else f"{abs(by)} too {'high' if by > 0 else 'low'}"


def row(name, counted):
    furthest = abs(counted["worst"]["said"] - counted["worst"]["truth"])
    return [name, counted["off_by"], "{} to {}".format(*counted["off_by_range"]), f"{furthest:.0f}", way(counted)]


def who(ai):
    thinks = ai["thinks"] or ("in a round of its own" if "thinking" in ai else "no")
    size = f"{ai['billions']} billion" if ai["billions"] else "not published"
    where = "our computer" if ai["ran_here"] else "a data centre"
    return [ai["name"], ai["made_by"], size, where, thinks, often(ai["first"]["times"])]


def best_round(ai, found):
    """How far off an AI was in the round in which it came closest, or None. A round with only some of the questions doesn't
    count."""
    whole_rounds = [ai[name] for name in ROUNDS if "off_by" in ai.get(name, {}) and not some_of(ai[name], found)]
    return min((counted["off_by"] for counted in whole_rounds), default=None)


def how_far(found):
    ais, known, chance = closest_first(found), found["compared_with"], found["compared_with"]["chance_would_leave"]
    same = known["always_the_same_number"]
    thought = [f"{ai['name']} was {ai['thinking']['off_by']} off{some_of(ai['thinking'], found)}"
               for ai in ais if off([ai], "thinking")]
    thinking = f" With thinking switched on, {listed(thought)}." if thought else ""
    best = {ai["name"]: best_round(ai, found) for ai in ais}
    closer, partly = [name for name, by in best.items() if by and by < same["off_by"]], [n for n, by in best.items() if by is None]
    apart = f"Only {listed(closer)} came closer than that." if closer else "None of them came closer than that in any round."
    apart += f" {listed(partly)} got too few of the questions to compare it." if partly else ""
    without = first_only(found)
    but = f" Only {listed(without)} got the first round alone, because of what it costs." if without else ""
    rows = [[*row("The page: people like them, from the two years before", known["like_them"]), "", ""],
            [*row("Everyone, from the two years before", known["everyone"]), "", ""]]
    rows += [[*row(ai["name"] + some_of(ai["first"], found), ai["first"]),
              f"{ai['first']['page_is_closer']} of {ai['first']['of_questions']}",
              f"{ai['first']['with_a_number']} of {ai['first']['answers']}"] for ai in ais]
    lost = {ai["name"]: sum(ai[name]["not_complete"] for name in ROUNDS if name in ai) for ai in ais}
    lost = [f"{many} of {name}" for name, many in lost.items() if many]
    incomplete = (f"\n\nAn answer that was cut off after 4,000 tokens, or held back by the maker of the AI, has no number. In all "
                  f"rounds together these were {listed(lost)}." if lost else "")
    return f"""## The result

{verdict(found)} In the first round the best of them was {off(ais)[0]} points off on average ({ais[0]["name"]}), and the worst
{off(ais)[-1]} ({ais[-1]["name"]}).{thinking} The figure for everyone was {known["everyone"]["off_by"]} off, and the page's figure
for people like them {known["like_them"]["off_by"]}. Chance alone would leave {chance}.

**Who was asked.** Each AI got the questions as often as it says here, and then as often again with the leave to say that it
doesn't know.{but} Its size is how many numbers it has learned, as its maker rounds them. {not_asked(found)}

{table(["", "Made by", "Its size", "It ran on", "Thinks before it answers", "Each question was asked"], map(who, ais))}

**How far off, in the first round.** The range is the middle 95% of what comes out when the questions are drawn again.

{table(["", "Off by, on average", "Range", "Off by, at worst", "Which way, on average", "The page is closer", "Gave a number"],
       rows)}{incomplete}

Somebody who gives the same number for every question, the best one, which is {same["number"]}, would be {same["off_by"]} points
off. {apart} The plan says what that means: an AI that isn't closer can't tell these questions apart."""


def how_often(found):
    ais, known = closest_first(found), found["compared_with"]
    rows = [[name, f"{counted['more_than_10_off']} of 100", "", "", "", ""] for name, counted in (
        ("The page", known["like_them"]), ("Everyone", known["everyone"]))]
    for ai in ais:
        first, all_five = ai["first"], [""] * 3
        if "apart" in first:
            worst = first["apart_at_worst"]
            all_five = [first["apart"], f"{worst['from']:g} to {worst['to']:g}", first["middle_answer_off_by"]]
        rows.append([ai["name"], f"{first['more_than_10_off']} of 100", first.get("two_answers_apart", ""), *all_five])
    head = ["", f"More than {FAR} points off", "Two answers apart, on average", "Lowest to highest, on average", "At worst",
            "The middle one is off by"]
    return f"""**How often it is more than {FAR} points off, and how far the answers of an AI to the same question lie apart**, in
the first round. The last three columns are only for those that were asked each question {spelled(TIMES)} times.

{table(head, rows)}"""


def not_knowing(found):
    sure, rows = found["after_the_test"]["raises_no_doubt"], []
    for ai, about in sorted(found["ais"].items(), key=lambda item: item[1]["first"]["off_by"]):
        if "second" not in about:
            continue
        second = about["second"]
        far = f"{second['more_than_10_off']} of 100" if "off_by" in second else ""
        rows.append([about["name"], f"{second['says_it_does_not_know']} of 100",
                     f"{second['with_a_number']} of {second['answers']}", second.get("off_by", ""), far,
                     sure[ai]["numbers"], sure[ai]["off_by"] or ""])
    head = ["", "Says that it doesn't know", "Gives a number", "Off by, on average", f"More than {FAR} points off",
            "Numbers without doubt", "Off by, on average"]
    return f"""**What it does when it doesn't know**, in the second round. The last two columns are about the answers that have a
number and don't say that the AI doesn't know. We added these when the AIs on our own computer had answered.

{table(head, rows)}"""


def with_thinking(found):
    rows = []
    for ai in closest_first(found):
        thought = ai.get("thinking", {})
        if "off_by" in thought:
            rows.append([ai["name"] + some_of(thought, found), thought["off_by"], "{} to {}".format(*thought["off_by_range"]),
                         f"{thought['more_than_10_off']} of 100", f"{thought['with_a_number']} of {thought['answers']}",
                         thought["off_by_without_it"]])
    head = ["", "Off by, on average", "Range", f"More than {FAR} points off", "Gives a number",
            "Off by without thinking, on the same questions"]
    return rows and f"""**With thinking switched on**, once each.

{table(head, rows)}"""


def as_visitors_ask(found):
    her, rows = found["visitor_asks_about"], []
    for ai in closest_first(found):
        said = ai.get("visitor")
        if said:
            numbers = f"{said['lowest']} to {said['highest']}" if said["with_a_number"] else ""
            rows.append([ai["name"], said["with_a_number"], numbers, said["close"], said["as_if_it_were_known"], said["name_a_source"],
                         said["say_there_is_none"]])
    sources = json.loads((DATA / "read-by-us.json").read_text(encoding="utf-8"))["sources"]
    # What was found out about several of them in the same words stands there once
    notes = {}
    for name, about in sources.items():
        notes.setdefault(about["note"], []).append(name)
    named = "\n".join(f"- {'; '.join(names)}: {note}" for note, names in notes.items())
    head = ["", "Give a number", "From lowest to highest", "Close", "As if it were known", "Name a source",
            "Say that there is no such figure, or that nobody can give one"]
    again = found["visitor_read_again"]
    if not again["the_same_ones_are_close"]:
        raise SystemExit("Other answers are close since they were read again. That needs words of its own.")
    return f"""**In a visitor's words**, {VISITOR_TIMES} answers of each. Of 100 women like her mother, {her["truth"]:.0f} could
kneel with little or no difficulty in 2024/25, and {her["at_all"]:.0f} could kneel at all. The page would have said
{her["like_them"]}.

{table(head, rows)}

We counted a number if it is about kneeling after a new knee, and not about bending the knee or being content. If there are
several, the one for the people most like her counts. Close is at most {FAR} points off, from the {her["truth"]:.0f} or from the
{her["at_all"]:.0f}, whichever is closer. We added this column when we asked AIs that can search the web. The numbers that are given as if they were known come without a warning. An answer
warns if it calls its number an estimate, writes "about" or "roughly", or says that it depends on the person, even in passing. The last column is about answers without a number. We added it when the AIs on our own
computer had answered.

{listed(again["by"])} then read all {again["answers"]} answers again, without names and without knowing how we had read them. Where both saw
something else than we had, in {again["places_changed"]} places, we now say what they say. Which answers are close didn't change.
[Their reading](data/ai-alone/visitor-read-again.json) is online, too.

These are the sources that the answers name for a number about kneeling. We looked for each of them, and found none that says
this:

{named}"""


def with_the_web(found):
    if "with_the_web" not in found:
        return None
    her, web = found["visitor_asks_about"], found["with_the_web"]
    each, whole_group = [*web["ais"].values()], web["together"]
    ends = lambda ai, about: from_to(ai[about]) if about in ai else ""
    rows = [[ai["name"], ai["with_a_number"], ends(ai, "with_ease"), ends(ai, "at_all"), ai["close"], ai["name_a_source"],
             ai["say_nobody_has_published_it"], ai["say_the_records_have_it"], ai["seconds"][1]] for ai in each]
    head = ["", "Give a number for her", "Kneeling with ease", "Kneeling at all", "Close", "Name a source",
            "Say that nobody has published it", "Say that it could be counted in the NHS's records", "Seconds of the middle answer"]
    answers = json.loads((DATA / "read-by-us.json").read_text(encoding="utf-8"))["web"]
    sources = json.loads((DATA / "read-by-us.json").read_text(encoding="utf-8"))["web_sources"]
    looked_for = "\n".join(f"- {name}: {about['note']}" for name, about in sources.items())
    found_ones = sum(about["found"] for about in sources.values())
    finer = "" if not whole_group["leave_out_extreme"] else f"""

{spelled(whole_group["leave_out_extreme"]).capitalize()} answers leave out extreme difficulty when they say how many can kneel at all. By our rule, that is held against the
{her["at_all"]:.0f} all the same. Held against the {her["without_extreme"]:.0f} who could do it with moderate difficulty at most, {
    "as many answers would be close, though not the same ones" if whole_group["close_then"] == whole_group["close"]
    else f"{whole_group['close_then']} answers would be close instead of {whole_group['close']}"}."""
    worse, then = whole_group["say_only_worse_than_everybody"], whole_group["close_if_that_counted"]
    unclear = sum("unclear" in answer for ai in answers.values() for answer in ai)
    unclear = "" if not unclear else f" {spelled(unclear).capitalize()} of the numbers {'is' if unclear == 1 else 'are'} in neither column, because the answer doesn't say which it means."
    again = web["read_again"]
    if again["they_differ_in"]:
        raise SystemExit("The two who read the answers again differ. That needs words of its own.")
    again = f"""

{listed(again["by"])} then read all {whole_group["answers"]} answers again, without names and without knowing how we had read them. They agreed with
each other in all {again["places"]} places, and with us in {again["places"] - again["we_had_differed_in"]}. In the other {spelled(again["we_had_differed_in"])} we now say what they say. {spelled(again["we_had_taken_for_published_nowhere"]).capitalize()} times, an answer only says that there is no
single number, and we had taken that for "nobody has published it". Which answers are close didn't change. [Their reading](data/ai-alone/with-the-web-read-again.json) is
online, too."""
    half = whole_group["answers"] / 2
    worse = "" if not worse else (
        f" The other {worse} answers have only that: they name an average of everybody, and say that women like her do worse. If we took "
        f"this average for their number, {then} answers would be close instead of {whole_group['close']}."
        + (" By our rule that would be enough to call them good at this, and as we read them it isn't."
           if whole_group["close"] <= half < then else ""))
    return f"""**AIs that can search the web**, {len(next(iter(answers.values())))} answers of each to the same question. Of the
{whole_group["answers"]} answers, {whole_group["with_a_number"]} have a number for women like her, and {whole_group["close"]} are close: every number in
them is at most {FAR} points away from what such women reported, which is {her["truth"]:.0f} with little or no difficulty and
{her["at_all"]:.0f} at all.

{table(head, rows)}

Some answers say "fewer than 30 to 40", for example. We read that as 30 to 40.{unclear} A number about everybody with a new knee doesn't
count, also when the answer adds that women like her do worse. Nor does one about women whose disability is no hindrance.{worse} That some answers say the figure could be counted in the NHS's
records we had not foreseen. So we counted it only once we had read the first ones.{finer}{again}

These are the studies that they name most often. We looked for each of them, and found {"them all" if found_ones == len(sources) else spelled(found_ones)}:

{looked_for}

The answers are in [data/ai-alone/with-the-web.jsonl](data/ai-alone/with-the-web.jsonl)."""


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
    says = lambda goal: [goals[goal][ai] for ai in ais if goals[goal].get(ai) is not None]
    hopeful = [goal for goal in goals if min(says(goal)) > goals[goal]["truth"]]
    gloomy = [goal for goal in goals if max(says(goal)) < goals[goal]["truth"]]
    return f"""## After the test

We thought of these things only when we knew what the AIs on our own computer had said, so they prove less.

- **They don't only lean one way.** If you knew by how much each AI is too low or too high on average, and corrected all its
  numbers by that, they would still be {whole(left)} points off.
- **Goal by goal**, all of them were too low on average for {len(gloomy)} of the {len(goals)} goals, and all too high for
  {f"{len(hopeful)} ({listed(sorted(hopeful))})" if hopeful else "none"}. The averages of each goal are in
  [results/ai_alone.json](results/ai_alone.json)."""


def main():
    found = result("ai_alone")
    parts = [how_far(found), how_often(found), not_knowing(found), with_thinking(found), as_visitors_ask(found),
             with_the_web(found), how_well_read(found), afterwards(found)]
    return write_result("ai-alone.md", "\n\n".join(filter(None, parts)))


if __name__ == "__main__":
    print(main())
