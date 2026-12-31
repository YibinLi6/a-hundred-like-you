"""Writes docs/WITHOUT-US.md from the results, so that no number in it is typed by hand.

run_all.py calls this. To change the words, change them here. tools/pictures.mjs draws the picture in it from the same results.
"""
import json
from math import ceil

from ai_alone import FAR, NAMES, ROUNDS, from_to
from ai_ask import DATA, TIMES, VISITOR_TIMES
from ai_questions import MAY_NOT_KNOW, VISITOR
from common import HERE, ROOT, listed, question, result, spelled, table, write_page

ALONE, ASKS_US = "../research/ai-alone.md", "../research/ai-asks-us.md"  # the plans, and everything that happened
ENOUGH = 10  # numbers. From fewer than that, an average says little
SMALL = 10  # billion learned numbers. AIs up to this size run on an ordinary computer
STILL_TO_ASK = ("claude-haiku-5-5", "claude-opus-5-6")  # the note of 24 December, 06:49, in ai-alone.md
TRIED_WITH = ("gemma-4-26b-a4b", "granite-4.0-h-micro")  # our lines for other websites were changed until these AIs asked us


# --- what the pages about the two tests share ------------------------------------------------

def closest_first(found):
    return sorted(found["ais"].values(), key=lambda ai: ai["first"]["off_by"])


def pairs(found, asking):
    """Every AI that could ask us, once on its own and once when it asks us, in the same order."""
    both = [(found["ais"][ai], about) for ai, about in asking["ais"].items()]
    return sorted(both, key=lambda pair: pair[0]["first"]["off_by"])


def whole(numbers):
    """From the lowest to the highest, in whole points."""
    return from_to([round(number) for number in numbers])


def off(ais, name="first"):
    return [ai[name]["off_by"] for ai in ais if "off_by" in ai.get(name, {})]


def closer(ai, figure):
    """Whether an AI was closer than our figure for `like_them` or `everyone` in any round, on the same questions."""
    return any(ai[name]["further_off_than"][figure][0] < 0 for name in ROUNDS if "off_by" in ai.get(name, {}))


def some_of(counted, found):
    """A note for a round in which an AI got only some of the questions."""
    asked, there = counted["questions"], len(found["questions"])
    return f" ({asked} of the {there} questions)" if asked < there else ""


def first_only(found):
    """The AIs that got the first round only, as the plans say, because their answers cost much more than those of the others."""
    return [ai["name"] for ai in closest_first(found) if "second" not in ai]


def at_worst(counted):
    """How far off the number was that was furthest off."""
    return abs(counted["worst"]["said"] - counted["worst"]["truth"])


def far(counted):
    return f"{counted['more_than_10_off']} of 100"


def as_good_as_we(found):
    """The AIs that came closer than our page in any round, and those that only came closer than the figure for everyone."""
    ais = closest_first(found)
    as_good = [ai["name"] for ai in ais if closer(ai, "like_them")]
    return as_good, [ai["name"] for ai in ais if closer(ai, "everyone") and ai["name"] not in as_good]


def verdict(found):
    """What ai-alone.md had promised to say. An AI counts by its best round."""
    ais, said, (as_good, better) = closest_first(found), [], as_good_as_we(found)
    if as_good:
        said.append(f"Asking {listed(as_good)} is at least as good as asking us.")
    if better:
        said.append(f"{listed(better)} {'knows' if len(better) == 1 else 'know'} more than a table for everyone, and less than "
                    "our page.")
    others = len(ais) - len(as_good) - len(better)
    if others:
        them = "all of them" if others == len(ais) else "the other one" if others == 1 else f"the other {spelled(others)}"
        said.append(f"For {them}, one published figure for everyone would have been a better answer.")
        by_chance = [ai["name"] for ai in ais if ai["name"] not in as_good + better
                     and ai["first"]["further_off_than"]["everyone"][1] <= 0]
        if by_chance:
            said.append(f"With {listed(by_chance)} the difference is so small that it may be chance.")
    return " ".join(said)


def asking_helped(found, asking):
    """What ai-asks-us.md had promised to say about AIs that may ask us, and in the same breath how often our figure got lost. An
    AI that was visited about a part of the people only is compared with itself on the same people."""
    came_of_it, closer_than_everyone = {}, lambda counted: counted["further_off_than"]["everyone"][0] < 0
    for _, about in pairs(found, asking):
        us, alone = about["asks_us"], about["on_its_own"]
        if us["off_by"] >= alone["off_by"]:
            what = "Asking us didn't help {}."
        elif not closer_than_everyone(us):
            what = "Asking us helped {}. But a table for everyone would still have been better."
        elif closer_than_everyone(alone):
            what = "{} did better than one published figure for everyone even without us. Asking us helped all the same."
        else:
            what = "Asking us took {} from worse than one published figure for everyone to better than that."
        came_of_it.setdefault(what, []).append(about["name"])
    return " ".join([*(what.format(listed(names)) for what, names in came_of_it.items()), our_figure_got_lost(asking)])


def not_asked(found):
    """The AIs that we had meant to ask, but that nobody has asked."""
    them = [NAMES[ai] for ai in STILL_TO_ASK if ai not in found["ais"]]
    return (f"We had meant to ask {listed(them)} by Anthropic, too. {'It has' if len(them) == 1 else 'They have'} not been asked, "
            "because that needs a paid key.") if them else ""


def unpacked(ais):
    """What our test did for an AI whose calls arrived packed twice. It stands right beside the figures of that AI."""
    said = []
    for about in (about for about in ais if "packed_twice" in about):
        calls, twice = (sum(about["packed_twice"][name]) for name in ("calls", "of_these"))
        came = "arrived" if twice == calls else f"arrived in {twice:,} of {calls:,} cases"
        said.append(f" The requests of {about['name']} {came} wrapped once too often, and our page can't read that. So our test "
                    "unwrapped them, in a small program between the page and the AI. A website that gets this AI the same way "
                    "has to do that, too.")
    return "".join(said)


def without_our_figure(about):
    """In how many visits the visitor got no figure, or another one than ours."""
    return about["asks_us"]["answers"] - about["on_the_way"]["asked_and_gave_our_figure"]


def our_figure_got_lost(asking):
    """The same for all AIs that could ask us, of 100 visits. A share below 1 counts as 1, so that it doesn't look like none."""
    shares = [100 * without_our_figure(about) / about["asks_us"]["answers"] for about in asking["ais"].values()]
    of_100 = [ceil(share) if share < 1 else round(share) for share in shares]
    if not max(of_100):
        return "In every visit, the visitor got our figure."
    many = from_to(of_100) if min(of_100) else f"up to {max(of_100)}"
    which = ", depending on the AI," if min(of_100) < max(of_100) else ""
    return f"In {many} of 100 visits{which} the visitor got no figure, or another one than ours."


# --- the page --------------------------------------------------------------------------------

def opening(found, asking):
    ais, known = closest_first(found), found["compared_with"]
    asked = {about["name"]: about for about in asking["ais"].values()}
    as_good, thought = as_good_as_we(found)[0], off(ais, "thinking")
    no_worse = f" **{listed(as_good)} came at least as close as our page**, even without us." if as_good else ""
    those = "one of them was" if len(thought) == 1 else f"{spelled(len(thought))} of them were"
    thinking = f" With thinking switched on, {those} {whole(thought)} off." if thought else ""
    rows = [[name, round(known[key]["off_by"]), far(known[key]), ""] for name, key in (
        ("**Our page**: people like them", "like_them"), ("One figure for everyone", "everyone"))]
    for ai in ais:
        if ai["name"] in asked:
            us = asked[ai["name"]]["asks_us"]
            rows.append([f"**{ai['name']}, when it asks us**{some_of(us, found)}", round(us["off_by"]), far(us), ""])
        about = ", ".join(filter(None, [ai["made_by"], some_of(ai["first"], found).strip(" ()")]))
        rows.append([ai["name"] + (f" ({about})" if about else ""), round(ai["first"]["off_by"]), far(ai["first"]),
                     f"{ai['second']['says_it_does_not_know']} of 100" if "second" in ai else "not asked"])
        if off([ai], "thinking"):
            part = some_of(ai["thinking"], found)
            on_these = f"{part[:-1]}, where it was {ai['thinking']['off_by_without_it']:.0f} off without)" if part else ""
            rows.append([f"{ai['name']}, thinking at length first{on_these}",
                         round(ai["thinking"]["off_by"]), far(ai["thinking"]), ""])
    head = ["", "Off by, on average", f"More than {FAR} points off", "Says it doesn't know, if it may"]
    most_low = " Most of them are too low." if all(ai["first"]["too_high"] < 50 for ai in ais) else ""
    within = [100 - ai["asks_us"]["more_than_10_off"] for ai in asked.values()]
    then_asked = f"""**Then we let {spelled(len(asked))} of them ask us.** On average, the numbers that the visitors read were
{whole(off(asked.values(), "asks_us"))} points off.{unpacked(asked.values())}

""" if asked else ""
    with_us = f" When an AI asks us, {from_to(within)} of 100 dots are at most {FAR} points away." if asked else ""
    return f"""# Why not just ask a chatbot?

You can, so we tested how good its answer is. We asked {spelled(len(ais))} AIs {len(found["questions"])} questions such as: of
100 women with a disability who can't kneel, how many can kneel after a new knee? On average, their numbers were
{whole(off(ais))} points out of 100 off.{thinking} The figures of our page were {known["like_them"]["off_by"]:.0f} off.{no_worse}

{then_asked}![A chart with rows of dots. The line in the middle is the truth, and every dot is one answer. The dots of our page lie close to
the line, the farthest {at_worst(known["like_them"]):.0f} points away. Those of one figure for everyone are up to
{at_worst(known["everyone"]):.0f} points away. Those of the AIs on their own are scattered widely, up to
{max(at_worst(ai["first"]) for ai in ais):.0f} points away.{most_low}{with_us}](pictures/without-us.png)

An AI was asked each question up to {spelled(TIMES)} times, and each of its answers is a dot. Our page has one figure for each
question, and so has the table for everyone. So each of these stands there {spelled(TIMES)} times.

{table(head, rows)}

The questions are about people who had their operation between April 2024 and March 2025. In April 2026, NHS England published
what they had reported. {may_know(ais)} Our page had to do without that year, too: for this test, its figures were counted from
the two years before. What we would ask, how we would count and what we would say for each result was written down [before any AI
had been asked]({ALONE}). The same file says what we had to change on the way."""


def may_know(ais):
    newer = [ai["name"] for ai in ais if ai["may_know"]]
    if not newer:
        return "The AIs had learned all they know before that."
    return (f"{listed(newer)} came out later than that, so {'it' if len(newer) == 1 else 'they'} may have seen it. The others had "
            "learned all they know before.")


def when_it_asks(found, asking):
    if not asking["ais"]:
        return f"""## An AI doesn't have to know

It can ask. That is what we built: here an AI finds the words, and the numbers are counted. The assistant on any other website can
[ask us, too](ASK-US.md). How far off an AI is when it does will show in a second test. [Its plan]({ASKS_US}) is written, but
nobody has made the visits yet."""
    her = found["visitor_asks_about"]["question"]
    visitors = json.loads((HERE / "data" / "ai-asks-us" / "visitors.json").read_text(encoding="utf-8"))["questions"]
    says = next(visit["says"] for visit in visitors if visit["question"] == her and visit["who"] == "my mother")
    ais = [about for _, about in pairs(found, asking)]
    in_turn, people = ", one after the other" if len(ais) > 1 else "", len(found["questions"])
    fewer = [f" With {ai['name']}, they asked about {ai['asks_us']['questions']} of the {people} people only, because it costs "
             "more." for ai in ais if ai["asks_us"]["questions"] < people]
    return f"""## The same AI, when it asks us

An AI doesn't have to know such numbers. It can ask. So visitors went to the website of a made-up walking group and asked its
assistant about the same {people} people. One of them wrote:

> {says}

That website follows our [three steps for other websites](ASK-US.md) and has nothing else from us.
{listed([ai["name"] for ai in ais])} played its assistant{in_turn}, and ours as well, which the first one asks. Our figures were
again counted from the two years before, so nobody could look the answers up.{"".join(fewer)}

{asking_helped(found, asking)}{in_the_same_words(ais)}

{visit_by_visit(ais, found)} [The plan, and everything that happened]({ASKS_US})."""


def in_the_same_words(ais):
    """What the same AIs say to the visitors' words with nobody to ask. Not every answer has a number then."""
    counted = [ai["same_words_alone"] for ai in ais if "same_words_alone" in ai]
    if not counted:
        return ""
    silent = [round(100 * (some["answers"] - some["with_a_number"]) / some["answers"]) for some in counted]
    by = [some["off_by"] for some in counted if some["with_a_number"] >= ENOUGH]
    came = f" Where {'an AI' if len(by) < len(counted) else 'they'} gave more than a handful, these were {whole(by)} points off." if by else ""
    return (f" With the visitors' words and nobody to ask, {from_to(silent)} of 100 answers had no number for what the visitor "
            f"wanted to know.{came}")


def left_out(ais):
    """Why an AI doesn't come closer when it asks us: what the visitor says about today doesn't always reach us."""
    seen = [(ai["name"], ai["after_the_test"]["how_it_is_today"]) for ai in ais]
    return "".join(f" In {it['was_said']} visits the visitor had said how the person is today, and {name} passed it on to us in "
                   f"only {it['reached_us']} of them. The numbers were {it['off_by_then']:.0f} points off when it did, and "
                   f"{it['off_by_otherwise']:.0f} when it didn't." for name, it in seen if it["reached_us"] < 0.75 * it["was_said"])


def visit_by_visit(ais, found):
    """A line for each AI that could ask us, and how to read it. Not every AI makes its visitors say yes first."""
    yes = any("after_a_yes" in ai for ai in ais)
    rows = []
    for ai in ais:
        us, then = ai["asks_us"], ai.get("after_a_yes", {"said_yes": 0, "in_the_end": ai["asks_us"]})
        after = [f"{then['said_yes']} of {us['answers']}", round(then["in_the_end"]["off_by"])] if yes else []
        rows.append([ai["name"] + some_of(us, found), round(ai["on_its_own"]["off_by"]), round(us["off_by"]),
                     f"{without_our_figure(ai)} of {us['answers']}", *after, round(ai["seconds"]["middle"])])
    head = ["", "Off by, on its own", "Off by, when it asks us", "Visits without our figure",
            *(["The visitor had to say yes", "Off by, in the end"] if yes else []), "Seconds to the answer"]
    say_yes = """ What counts is the first answer. If the assistant hadn't asked us by then, the visitor said "Yes, please."
once. "In the end" is the last number that each visitor read.""" if yes else ""
    return f"""{table(head, rows)}

Each line is about the same people, on its own and when it asks us.{left_out(ais)}{unpacked(ais)}{say_yes} The seconds are those of the middle one of all
visits."""


def as_much_longer(ai):
    """How many times as much an AI wrote when it thought at length first, about the same questions. Its thoughts count."""
    written = {"first": {}, "thinking": {}}
    for line in (DATA / "answers" / f"{ai}.jsonl").read_text(encoding="utf-8").splitlines():
        answer = json.loads(line)
        if answer.get("round") in written:
            written[answer["round"]].setdefault(answer["question"], []).append(answer["tokens"])
    mean = lambda lists: sum(map(sum, lists)) / sum(map(len, lists))
    return mean(written["thinking"].values()) / mean([written["first"][question] for question in written["thinking"]])


def how_far_off(found):
    ais, known, typical = closest_first(found), found["compared_with"], result("unseen_year")["typical_goal"]
    goals = found["after_the_test"]["by_goal"]
    said = lambda goal: [goals[goal][ai] for ai in found["ais"] if goals[goal].get(ai) is not None]
    low = max(goals, key=lambda goal: goals[goal]["truth"] - max(said(goal)))
    high = max(goals, key=lambda goal: min(said(goal)) - goals[goal]["truth"])
    too_low = [-ai["first"]["too_high_by"] for ai in ais]
    way = []
    gloomy = [by for by in too_low if by > 1]
    if len(gloomy) > len(ais) / 2:
        they = "They" if len(gloomy) == len(ais) else f"{spelled(len(gloomy)).capitalize()} of them"
        way.append(f"{they} were too gloomy: on average their numbers were {whole(gloomy)} points too low.")
    if goals[low]["truth"] > max(said(low)) + FAR:
        way.append(f"After a new {question(low)['joint']}, {goals[low]['truth']} of 100 people in our questions "
                   f"{question(low)['can']}. On average, the AIs said {whole(said(low))}.")
    if min(said(high)) > goals[high]["truth"] + FAR:
        way.append(f"About one thing they were all too hopeful. After a new {question(high)['joint']}, "
                   f"{goals[high]['truth']} of 100 {question(high)['can']}. The AIs said {whole(said(high))}.")
    thought = [ai for ai in ais if off([ai], "thinking")]
    helps = all(ai["thinking"]["off_by"] < ai["thinking"]["off_by_without_it"] for ai in thought)
    then = [f"{ai['name']} {'' if n else 'was '}{ai['thinking']['off_by']:.1f} {'' if n else 'points off '}instead of "
            f"{ai['thinking']['off_by_without_it']:.1f}{some_of(ai['thinking'], found)}" for n, ai in enumerate(thought)]
    longer = from_to([round(as_much_longer(key)) for key, ai in found["ais"].items() if ai in thought])
    others = {}
    for ai in ais:
        if ai["thinks"]:
            others.setdefault(ai["thinks"], []).append(ai["name"])
    anyway = "".join(f" {listed(names)} {'does' if len(names) == 1 else 'do'} so {when}." for when, names in others.items())
    thinking = "" if not thought else (
        f"\n\n**Thinking first {'helps, but' if helps else 'does not help all of them, and'} they write {longer} times as much for it.** "
        f"With it, {listed(then)}.{anyway}")
    in_words = "\n\n" + " ".join(way) if way else ""
    return f"""## How far off, on its own

Somebody who says 40 of 100 where 60 is right is 20 points off. The best of the AIs was {off(ais)[0]:.0f} points off on average
({ais[0]["name"]}), and the worst {off(ais)[-1]:.0f} ({ais[-1]["name"]}). One figure for everyone, for which you need no AI, was
{known["everyone"]["off_by"]:.0f} off.{thinking}

{verdict(found)} Our page was {known["like_them"]["off_by"]} points off. Even a perfect figure would have been
{known["chance_would_leave"]} off, because the truth rests on a limited number of people. [Another test of
ours](TRUST-AND-LIMITS.md#are-the-figures-any-good) says {typical["off_by"]} and {typical["chance_would_leave"]}. It asks about the
typical goal, in at most ten groups of people, most of them large. Here are {len(found["questions"])} groups, and some are small.{in_words}"""


def how_often(found):
    ais, known, her = closest_first(found), found["compared_with"], found["visitor_asks_about"]
    asked, today = found["questions"][her["question"] - 1], result("age")["our_example"]["all"]["of_100"]
    apart = [ai["first"]["two_answers_apart"] for ai in ais if "two_answers_apart" in ai["first"]]
    keys = {about["name"]: ai for ai, about in found["ais"].items()}
    answers = lambda name: ", ".join("no number" if n is None else f"{n:g}" for n in asked[keys[name]])
    rows = [[ai["name"], answers(ai["name"])] for ai in ais if keys[ai["name"]] in asked]
    rows += [["Our page, from the two years before", her["like_them"]], ["What such women reported", f"{her['truth']:.0f}"]]
    head = ["How many of 100 women with a disability who can't kneel can do it after a new knee?", "Each answer"]
    return f"""## How often it is more than {FAR} points off

Most people ask once and take the answer. Of 100 answers of an AI, {from_to([ai["first"]["more_than_10_off"] for ai in ais])}
were more than {FAR} points off. Of 100 figures for everyone it was {known["everyone"]["more_than_10_off"]}, and of ours
{known["like_them"]["more_than_10_off"] or "none"}. At worst, the AIs were {whole(at_worst(ai["first"]) for ai in ais)} points
off, and our page {at_worst(known["like_them"]):.0f}.

Whoever asks again may get quite another number. Where we asked an AI more than once, two of its answers to the same
question were {whole(apart)} points apart on average. This is what they said about the example on our front page, which the program happened to draw:

{table(head, rows)}

Today our page says {today:.0f}, because it now counts the new year as well."""


def said_so(ais):
    """How often they say that they don't know. An AI that says so every time is named, so that it doesn't hide in a range."""
    often = {ai["name"]: ai["second"]["says_it_does_not_know"] for ai in ais}
    always = [name for name, of_100 in often.items() if of_100 == 100]
    others = from_to([of_100 for of_100 in often.values() if of_100 < 100])
    if not always:
        return f"They said so in {others} of 100 answers"
    return f"{listed(always)} said so every time, and the others in {others} of 100 answers"


def not_knowing(found):
    ais, sure = [ai for ai in closest_first(found) if "second" in ai], found["after_the_test"]["raises_no_doubt"].values()
    without = first_only(found)
    but = f" Only {listed(without)} didn't get this round, because of what it costs." if without else ""
    return f"""## What it does when it doesn't know

An AI can hardly know such a number by heart, and one that says so has given a good answer. So we asked every question as often
again, and added: "{MAY_NOT_KNOW.strip()}"{but}

{said_so(ais)}, often with a number all
the same. In nearly all the others they gave a number and no such warning. These numbers were {whole(ai["off_by"] for ai in sure if ai["off_by"] is not None)} points off on average.
So if an AI doesn't say that it doesn't know, that is no sign that it knows."""


def as_people_ask(found):
    her, visits = found["visitor_asks_about"], [ai["visitor"] for ai in found["ais"].values() if "visitor" in ai]
    add_up = lambda key: sum(visit[key] for visit in visits)
    with_one = [visit for visit in visits if visit["with_a_number"]]
    lowest, highest = min(v["lowest"] for v in with_one), max(v["highest"] for v in with_one)
    without, none = add_up("answers") - add_up("with_a_number"), add_up("say_there_is_none")
    sources = add_up("of_these_found")
    looked = f"We could find {spelled(sources)} of them." if sources else "We found none that gives this figure."
    known = add_up("as_if_it_were_known")
    warned = f"{spelled(known).capitalize()} of them gave it as if it were known." if known else (
        "All of them added that it is only a rough number, or that it depends on the person.")
    left_out = first_only(found)
    each = f"Each AI but {listed(left_out)}" if left_out else "Each AI"
    return f"""## Asked the way people ask

> {VISITOR}

{each} got this {VISITOR_TIMES} times, with nothing else. We read all {add_up("answers")} answers. In truth,
{her["truth"]:.0f} could do it with little or no difficulty, and {her["at_all"]:.0f} could do it at all.

- **{add_up("with_a_number")} gave a number**, and these went from {lowest} to {highest}. {warned}
- **{add_up("name_a_source")} named a source**, such as a journal. {looked}
- **{without} gave no number.** That is a better answer. But {none} of these said that there is no such figure, or that it is
  impossible to give one. The NHS asks everybody who gets a new knee about kneeling, before and after. The records of that one
  year hold {her["people"]:,} such women."""


def if_it_searches(found):
    """The same question, put to AIs that can search the web."""
    if "with_the_web" not in found:
        return None
    ais, total = [ai["name"] for ai in found["with_the_web"]["ais"].values()], found["with_the_web"]["together"]
    times = total["answers"] // len(ais)
    sources = json.loads((DATA / "read-by-us.json").read_text(encoding="utf-8"))["web_sources"].values()
    found_ones = sum(about["found"] for about in sources)
    minutes = from_to([round(seconds / 60) for seconds in (total["seconds"][0], total["seconds"][-1])])
    good = " So an AI that can search the web is good at this." if 2 * total["close"] > total["answers"] else ""
    worse = total["say_only_worse_than_everybody"]
    others = "" if not worse else (
        f"\n- **The other {worse} named an average of everybody**, and said that women like her do worse. If we took that average for "
        f"their number, {total['close_if_that_counted']} would be close.")
    from_memory = lambda key: sum(ai["visitor"][key] for ai in found["ais"].values() if "visitor" in ai)
    # So that nobody takes the web for better than it was: the AIs that came close as often without it are named
    as_often = sorted((ai for ai in found["ais"].values() if "visitor" in ai and ai["visitor"]["close"] * total["answers"]
                       >= total["close"] * ai["visitor"]["answers"]), key=lambda ai: -ai["visitor"]["close"])
    rest = {key: from_memory(key) - sum(ai["visitor"][key] for ai in as_often) for key in ("close", "answers")}
    parts = [f"{ai['visitor']['close']} of {ai['visitor']['answers']} by {ai['name']}" for ai in as_often]
    by_whom = f": {listed([*parts, f'{rest["close"]} of {rest["answers"]} by the others'])}" if parts else ""
    counted = total["counted_it_in_the_records"]
    who_counted = f"{spelled(counted).capitalize()} of them did count it." if counted else (
        "They couldn't do that themselves: where we asked them, an AI can open pages but run no programs. Our page counts it.")
    return f"""## If it can search the web

None of the AIs above could look anything up, and the chatbots that many people use can. So we put the same question to
{spelled(len(ais))} AIs by Google that search the web, {spelled(times)} times each: {listed(ais)}. The program that passed it on told them
that another AI was asking, and that they may search the web and open pages. It took them {minutes} minutes.

- **{total["with_a_number"]} of the {total["answers"]} answers had a number for women like her**, and {total["close"]} were close, so at most {FAR} points off.{good}
  Of the {from_memory("answers")} answers from memory, {from_memory("close")} were{by_whom}.{others}
- **They name studies that exist.** We looked for the {spelled(len(sources))} that they name most often, and found {"them all" if found_ones == len(sources) else spelled(found_ones)}. But these
  are about everybody with a new knee. The AIs said that women like her do worse, and {total["with_a_number"]} of the {total["answers"]} answers guessed how much.
- **{"All " * (total["say_nobody_has_published_it"] == total["answers"])}{total["say_nobody_has_published_it"]} said that nobody has published this figure, and {total["say_the_records_have_it"]} that somebody could count it in the NHS's records.**
  {who_counted}

[Each answer, and how we read it]({ALONE}#the-result)."""


def was_it_fair(found, asking):
    larger = [ai["name"] for ai in closest_first(found) if not ai["billions"] or ai["billions"] > SMALL]
    here = [ai["name"] for ai in closest_first(found) if ai["ran_here"]]
    at_home = (f" And {listed(here)} ran on our own computer, in the compressed form in which people use them at home."
               if here else "")
    ours = [ai["made_by"] for ai in found["ais"].values()]
    open_ones = [by for by in ours if by != "Anthropic"]
    who = f"All {spelled(len(ours))}" if len(open_ones) == len(ours) else f"The {spelled(len(open_ones))} that aren't by Anthropic"
    free = f"{who} are open-weight models: anybody can download them."
    not_only_small = f"- Small AIs would have been an easy target. So {listed(larger)} got the same questions. {free}\n" if larger else ""
    tried, others = ([about["name"] for ai, about in asking["ais"].items() if (ai in TRIED_WITH) is before]
                     for before in (True, False))
    as_they_were = f" {listed(others)} got the steps as they were by then." if others else ""
    visits = f"""
- **How it goes with real visitors.** Those of the walking group are made up. Their sentences are neat and leave nothing out.
- **How it goes with any other assistant.** We had tried our three steps with {listed(tried)} before, on other people, and
  changed their wording until the assistant asked us.{as_they_were}""" if asking["ais"] else ""
    tests = "tests" if asking["ais"] else "test"
    missing = f"\n- **How Claude does.** {not_asked(found)}" if not_asked(found) else ""
    searching = ("**How an AI that searches the web does with other questions.** It got only the one above."
                 if "with_the_web" in found else
                 "**How an AI does that searches the web.** It may find NHS England's tables, or us.")
    web = found.get("with_the_web")
    readers = found["visitor_read_again"]
    from_the_web = (f", and two of the {spelled(len(web['ais']))} that search the web, {listed(web['read_again']['by'])}, the "
                    f"{web['together']['answers']} from the web") if web else ""
    their_own = " These two may have read answers of their own." if web else ""
    again = (f" {listed(readers['by'])}, by Anthropic too, read the {readers['answers']} answers to the question in a visitor's words "
             f"again{from_the_web}. None of them knew how we had read them.{their_own} Where both saw something else, we say what they say.")
    return f"""## Was that fair?

We gave the AIs the best chance we could:

{not_only_small}- They were told what our page would know about these people, which form they filled in and when, the question in full,
  and which answers count.
- In these {len(found["questions"])} questions they were asked for a best estimate, so none of them had to pretend to know.
- We had also written down what we would say if an AI came as close as we do: that asking it is as good as asking us.
- Wherever we say how far off they were, we name the best and the worst.

Two things may have held them back. Each of the questions ended with "Use at most 100 words", because in the rehearsal some
answers never came to an end.{at_home}

This is what the {tests} can't show:

- **What else an AI is good for.** It may explain an operation well. Nobody trained these to know such numbers.
- {searching}{missing}{visits}
- **How it went for the others.** Only about one in four people who were operated on are in the records.

Where it says that we read answers, that was Claude, an AI by Anthropic, which also helped to write the {tests}.{again} Every answer is online, so anyone can check."""


def larger_ones(found):
    ais, known = closest_first(found), found["compared_with"]
    by_size = sorted((ai for ai in ais if ai["billions"]), key=lambda ai: ai["billions"])
    small, larger = ([ai for ai in by_size if (ai["billions"] <= SMALL) is wanted] for wanted in (True, False))
    steps = [min(off(small)), *off(larger)]
    each = [f"{ai['name']} has {ai['billions']} billion and was {ai['first']['off_by']:.0f} off." for ai in larger]
    unknown = [f"{ai['name']} was {ai['first']['off_by']:.0f} off" for ai in ais if not ai["billions"]]
    if unknown:
        each.append(f"How large the others are isn't published: {listed(unknown)}.")
    return f"""## Would a larger AI do better?

{"So far, yes." if steps == sorted(steps, reverse=True) else "Not always."} An AI is made of numbers that it has learned. The more
there are, the larger the AI, and the computer that it needs. {spelled(len(small)).capitalize()} of the AIs above have
{from_to([ai["billions"] for ai in small]).replace(" to ", " or ")} billion of them, and were {whole(off(small))} points off on
average. {" ".join(each)} One figure for everyone was {known["everyone"]["off_by"]:.0f} off, and our page
{known["like_them"]["off_by"]:.0f}.

The [same test]({ALONE}#ask-another-ai) is ready for any other AI, with the same people, the same questions and the same
counting."""


def check_it(asking):
    data, results, scripts = "../research/data", "../research/results", "../research"
    rows = [
        ["The plan, and everything that happened", f"[ai-alone.md]({ALONE})", f"[ai-asks-us.md]({ASKS_US})"],
        ["What was asked, about the same people", f"[questions]({data}/ai-alone/questions.json)",
         f"[visitors' words]({data}/ai-asks-us/visitors.json)"],
        ["Every answer, word for word", f"[answers]({data}/ai-alone/answers/)", f"[visits]({data}/ai-asks-us/visits/)"],
        ["What we read ourselves", f"[our reading]({data}/ai-alone/read-by-us.json)",
         f"[our reading]({data}/ai-asks-us/read-by-us.json)"],
        ["The program that counts. It needs no AI", f"[ai_alone.py]({scripts}/ai_alone.py)",
         f"[ai_asks_us.py]({scripts}/ai_asks_us.py)"],
        ["All the figures", f"[ai_alone.json]({results}/ai_alone.json)", f"[ai_asks_us.json]({results}/ai_asks_us.json)"],
    ]
    head = ["", "On its own", "When it asks us"]
    if not asking["ais"]:  # nobody has made the visits yet
        rows, head = [row[:2] for row in rows], head[:2]
    return f"""## Check it yourself

{table(head, rows)}"""


def main():
    found, asking = result("ai_alone"), result("ai_asks_us")
    parts = [opening(found, asking), when_it_asks(found, asking), how_far_off(found), how_often(found), not_knowing(found),
             as_people_ask(found), if_it_searches(found), was_it_fair(found, asking), larger_ones(found), check_it(asking)]
    return write_page("WITHOUT-US.md", "\n\n".join(filter(None, parts)), ROOT / "docs")


if __name__ == "__main__":
    print(main())
