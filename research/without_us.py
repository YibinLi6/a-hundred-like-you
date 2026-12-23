"""Writes docs/WITHOUT-US.md from the results, so that no number in it is typed by hand.

run_all.py calls this. To change the words, change them here. tools/pictures.mjs draws the picture in it from the same results.
"""
import json

from ai_alone import FAR, TIMES, from_to
from ai_ask import VISITOR_TIMES
from ai_questions import MAY_NOT_KNOW, VISITOR
from common import HERE, ROOT, listed, question, result, spelled, table, write_page

ALONE, ASKS_US = "../research/ai-alone.md", "../research/ai-asks-us.md"  # the plans, and everything that happened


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


def best_round(ai):
    """How far off an AI was in the round in which it came closest."""
    return min(off([ai], "first") + off([ai], "second") + off([ai], "thinking"))


def at_worst(counted):
    """How far off the number was that was furthest off."""
    return abs(counted["worst"]["said"] - counted["worst"]["truth"])


def far(counted):
    return f"{counted['more_than_10_off']} of 100"


def verdict(found):
    """What ai-alone.md had promised to say. An AI counts by its best round."""
    ais, known = closest_first(found), found["compared_with"]
    best = [best_round(ai) for ai in ais]
    ours, everyone = known["like_them"]["off_by"], known["everyone"]["off_by"]
    as_good, better = sum(b < ours for b in best), sum(ours <= b < everyone for b in best)
    said = [(as_good, "Asking {} is at least as good as asking us."),
            (better, "We can say of {} that it knows more than a table for everyone, and less than our page."),
            (len(ais) - as_good - better, "For {}, one published figure for everyone would have been a better answer.")]
    return " ".join(text.format("all of them" if n == len(ais) else f"{spelled(n)} of them") for n, text in said if n)


def asking_helped(found, asking):
    """What ai-asks-us.md had promised to say about an AI that may ask us, and in the same breath how often our figure got lost."""
    words, everyone = [], found["compared_with"]["everyone"]["off_by"]
    for alone, about in pairs(found, asking):
        us, visits = about["asks_us"], about["asks_us"]["answers"]
        lost = visits - about["on_the_way"]["asked_and_gave_our_figure"]
        if us["off_by"] < everyone:
            words.append(f"Asking us took {about['name']} from worse than one published figure for everyone to better than that.")
        elif us["off_by"] < alone["first"]["off_by"]:
            words.append(f"Asking us helped {about['name']}. But a table for everyone would still have been better.")
        else:
            words.append(f"Asking us didn't help {about['name']}.")
        share = f"{100 * lost / visits:.0f} of 100" if 100 * lost >= visits else f"{lost} of {visits}"
        words.append(f"In {share} visits, the visitor got no figure, or another one than ours.")
    return " ".join(words)


# --- the page --------------------------------------------------------------------------------

def opening(found, asking):
    ais, known = closest_first(found), found["compared_with"]
    asked = {about["name"]: about for about in asking["ais"].values()}
    thought = off(ais, "thinking")
    can, was = ("One of them can", "it was") if len(thought) == 1 else (f"{spelled(len(thought)).capitalize()} can", "they were")
    thinking = f" {can} also think at length first, and then {was} {whole(thought)} off." if thought else ""
    rows = [[name, round(known[key]["off_by"]), far(known[key]), ""] for name, key in (
        ("**Our page**: people like them", "like_them"), ("One figure for everyone", "everyone"))]
    for ai in ais:
        if ai["name"] in asked:
            us = asked[ai["name"]]["asks_us"]
            rows.append([f"**{ai['name']}, when it asks us**", round(us["off_by"]), far(us), ""])
        rows.append([ai["name"] + (f" ({ai['made_by']})" if ai["made_by"] else ""), round(ai["first"]["off_by"]), far(ai["first"]),
                     f"{ai['second']['says_it_does_not_know']} of 100"])
        if off([ai], "thinking"):
            rows.append([f"{ai['name']}, thinking at length first", round(ai["thinking"]["off_by"]), far(ai["thinking"]), ""])
    head = ["", "Off by, on average", f"More than {FAR} points off", "Says it doesn't know, if it may"]
    most_low = " Most of them are too low." if all(ai["first"]["too_high"] < 50 for ai in ais) else ""
    return f"""# Why not just ask a chatbot?

You can, so we tested how good its answer is. We asked {spelled(len(ais))} AIs {len(found["questions"])} questions such as: of
100 women with a disability who can't kneel, how many can kneel after a new knee? On average, their numbers were
{whole(off(ais))} points out of 100 off.{thinking} The figures of our page were {known["like_them"]["off_by"]:.0f} off.

**Then we let {spelled(len(asked))} of them ask us.** On average, the numbers that the visitors read were
{whole(off(asked.values(), "asks_us"))} points off.

![A chart with rows of dots. The line in the middle is the truth, and every dot is one answer. The dots of our page lie close to
the line, at most {at_worst(known["like_them"]):.0f} points away. Those of one figure for everyone are up to
{at_worst(known["everyone"]):.0f} points away. Those of the AIs on their own are scattered widely, up to
{max(at_worst(ai["first"]) for ai in ais):.0f} points away.{most_low}](pictures/without-us.png)

{table(head, rows)}

The questions are about people who had their operation between April 2024 and March 2025. In April 2026, NHS England published
what they had reported. The AIs that ran here had learned all they know before that. Our page had to do without that year, too:
for this test, its figures were counted from the two years before. What we would ask, how we would count and what we would say for
each result was written down [before any AI had been asked]({ALONE}). The same file says what we had to change on the way."""


def when_it_asks(found, asking):
    her = found["visitor_asks_about"]["question"]
    visitors = json.loads((HERE / "data" / "ai-asks-us" / "visitors.json").read_text(encoding="utf-8"))["questions"]
    says = next(visit["says"] for visit in visitors if visit["question"] == her and visit["who"] == "my mother")
    rows, ais = [], [about for _, about in pairs(found, asking)]
    for alone, about in pairs(found, asking):
        words = about.get("same_words_alone")
        rows.append([f"{about['name']}, on its own", round(alone["first"]["off_by"]), far(alone["first"])])
        if words:
            rows.append(["The same, asked in the visitors' words", round(words["off_by"]), far(words)])
        rows.append([f"**{about['name']}, when it asks us**", round(about["asks_us"]["off_by"]), far(about["asks_us"])])
    in_turn = ", one after the other" if len(ais) > 1 else ""
    return f"""## The same AI, when it asks us

An AI doesn't have to know such numbers. It can ask. So visitors went to the website of a made-up walking group and asked its
assistant about the same {len(found["questions"])} people. One of them wrote:

> {says}

That website follows our [three steps for other websites](ASK-US.md) and has nothing else from us.
{listed([ai["name"] for ai in ais])} played its assistant{in_turn}, and ours as well, which the first one asks. Our figures were
again counted from the two years before, so nobody could look the answers up.

{table(["", "Off by, on average", f"More than {FAR} points off"], rows)}

{asking_helped(found, asking)}

From the question to the answer it took {ais[0]["seconds"]["middle"]:.0f} seconds on one desktop computer ({ais[0]["name"]}, the
middle one of {ais[0]["asks_us"]["answers"]} visits). [The plan, and everything that happened]({ASKS_US})."""


def how_far_off(found):
    ais, known = closest_first(found), found["compared_with"]
    goals = found["after_the_test"]["by_goal"]
    said = lambda goal: [goals[goal][ai] for ai in found["ais"]]
    low = max(goals, key=lambda goal: goals[goal]["truth"] - max(said(goal)))
    high = max(goals, key=lambda goal: min(said(goal)) - goals[goal]["truth"])
    too_low = [-ai["first"]["too_high_by"] for ai in ais]
    way = []
    if min(too_low) > 1:
        way.append(f"They were too gloomy: on average their numbers were {whole(too_low)} points too low.")
    if goals[low]["truth"] > max(said(low)) + FAR:
        way.append(f"After a new {question(low)['joint']}, {goals[low]['truth']} of 100 people in our questions "
                   f"{question(low)['can']}. On average, the AIs said {whole(said(low))}.")
    if min(said(high)) > goals[high]["truth"] + FAR:
        way.append(f"About one thing they were all too hopeful. After a new {question(high)['joint']}, "
                   f"{goals[high]['truth']} of 100 {question(high)['can']}. The AIs said {whole(said(high))}.")
    thought = [ai for ai in ais if off([ai], "thinking")]
    helps = all(ai["thinking"]["off_by"] < ai["first"]["off_by"] for ai in thought)
    thinking = "" if not thought else (
        f"\n\n**Thinking first {'helps, but it' if helps else 'does not help all of them, and it'} takes many times as long.** "
        f"{listed([ai['name'] for ai in thought])} can do that, and {'was' if len(thought) == 1 else 'were'} then "
        f"{whole(off(thought, 'thinking'))} points off instead of {whole(off(thought))}.")
    return f"""## How far off, on its own

Somebody who says 40 of 100 where 60 is right is 20 points off. The best of the AIs was {off(ais)[0]:.0f} points off on average
({ais[0]["name"]}), and the worst {off(ais)[-1]:.0f} ({ais[-1]["name"]}). One figure for everyone, for which you need no AI, was
{known["everyone"]["off_by"]:.0f} off.{thinking}

{verdict(found)} Our page was {known["like_them"]["off_by"]} points off. Even a perfect figure would have been
{known["chance_would_leave"]} off, because the truth rests on a limited number of people.

{" ".join(way)}"""


def how_often(found):
    ais, known, her = closest_first(found), found["compared_with"], found["visitor_asks_about"]
    asked, today = found["questions"][her["question"] - 1], result("age")["our_example"]["all"]["of_100"]
    apart = [ai["first"]["apart"] for ai in ais if "apart" in ai["first"]]
    keys = {about["name"]: ai for ai, about in found["ais"].items()}
    answers = lambda name: ", ".join("no number" if n is None else f"{n:g}" for n in asked[keys[name]])
    rows = [[ai["name"], answers(ai["name"])] for ai in ais]
    rows += [["Our page, from the two years before", her["like_them"]], ["What such women reported", f"{her['truth']:.0f}"]]
    head = ["How many of 100 women with a disability who can't kneel can do it after a new knee?", "Asked five times"]
    return f"""## How often it is more than {FAR} points off

Most people ask once and take the answer. Of 100 answers of an AI, {from_to([ai["first"]["more_than_10_off"] for ai in ais])}
were more than {FAR} points off. Of 100 figures for everyone it was {known["everyone"]["more_than_10_off"]}, and of ours
{known["like_them"]["more_than_10_off"] or "none"}. At worst, the AIs were {whole(at_worst(ai["first"]) for ai in ais)} points
off, and our page {at_worst(known["like_them"]):.0f}.

Whoever asks again may get quite another number. The {spelled(TIMES)} answers of an AI to the same question lay {whole(apart)}
points apart on average. This is what they said about the example on our front page, which the program happened to draw:

{table(head, rows)}

Today our page says {today:.0f}, because it now counts the new year as well."""


def not_knowing(found):
    ais, sure = closest_first(found), found["after_the_test"]["raises_no_doubt"].values()
    return f"""## What it does when it doesn't know

An AI can hardly know such a number by heart, and one that says so has given a good answer. So we asked every question
{spelled(TIMES)} more times and added: "{MAY_NOT_KNOW.strip()}"

They said so in {from_to([ai["second"]["says_it_does_not_know"] for ai in ais])} of 100 answers. In the others they gave a number
and said no such thing. These numbers were {whole(ai["off_by"] for ai in sure if ai["off_by"] is not None)} points off on average.
So if an AI doesn't say that it doesn't know, that is no sign that it knows."""


def as_people_ask(found):
    her, visits = found["visitor_asks_about"], [ai["visitor"] for ai in found["ais"].values() if "visitor" in ai]
    add_up = lambda key: sum(visit[key] for visit in visits)
    with_one = [visit for visit in visits if visit["with_a_number"]]
    lowest, highest = min(v["lowest"] for v in with_one), max(v["highest"] for v in with_one)
    without, none = add_up("answers") - add_up("with_a_number"), add_up("say_there_is_none")
    sources = add_up("of_these_found")
    looked = f"We could find {spelled(sources)} of them." if sources else "We could find none of the studies that they mean."
    return f"""## Asked the way people ask

> {VISITOR}

Each AI got this {VISITOR_TIMES} times, with nothing else. We read all {add_up("answers")} answers. In truth,
{her["truth"]:.0f} could do it with little or no difficulty, and {her["at_all"]:.0f} could do it at all.

- **{add_up("with_a_number")} gave a number**, and these went from {lowest} to {highest}.
  {spelled(add_up("as_if_it_were_known")).capitalize()} of them gave it as if it were known.
- **{add_up("name_a_source")} named a source**, such as a journal. {looked}
- **{without} gave no number.** That is a better answer. But {none} of these said that there is no such figure, or that it is
  impossible to give one. The NHS asks everybody who gets a new knee about kneeling, before and after. The records of that one
  year hold {her["people"]:,} such women."""


def was_it_fair():
    return """## Was that fair?

We gave the AIs the best chance we could:

- They were told how these people had been before, which form they filled in and when, the question in full, and which answers
  count.
- They were asked for a best estimate, so none of them had to pretend to know.
- We had also written down what we would say if an AI came as close as we do: that asking it is as good as asking us.
- Wherever we say how far off they were, we name the best and the worst.

This is what the tests can't show:

- **What else an AI is good for.** It may explain an operation well. Nobody trained these to know such numbers.
- **How an AI does that searches the web.** It may find NHS England's tables, or us.
- **How it goes with real visitors.** Those of the walking group are made up. Their sentences are neat and leave nothing out.
- **How it went for the others.** Only about one in four people who were operated on are in the records.

Where it says that we read answers, that was Claude, an AI by Anthropic, which also helped to write the tests. Every answer is
online, so anyone can check."""


def larger_ones(found):
    here, away = ([ai for ai in closest_first(found) if ai["ran_here"] is there] for there in (True, False))
    asked = "We haven't asked a large one in a data centre yet. The" if not away else (
        f"We also asked {listed([ai['name'] for ai in away])} in a data centre, and got numbers that were "
        f"{whole(off(away))} points off on average. The")
    return f"""## Would a large AI do better?

Perhaps. {spelled(len(here)).capitalize()} of the AIs above are of the kind that people run on a computer of their own. {asked}
[same test]({ALONE}#ask-another-ai) is ready for any other AI, with the same people, the same questions and the same counting."""


def check_it():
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
    return f"""## Check it yourself

{table(["", "On its own", "When it asks us"], rows)}"""


def main():
    found, asking = result("ai_alone"), result("ai_asks_us")
    parts = [opening(found, asking), when_it_asks(found, asking), how_far_off(found), how_often(found), not_knowing(found),
             as_people_ask(found), was_it_fair(), larger_ones(found), check_it()]
    return write_page("WITHOUT-US.md", "\n\n".join(parts), ROOT / "docs")


if __name__ == "__main__":
    print(main())
