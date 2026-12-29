"""Writes the result into ai-asks-us.md, below the plan, so that no number in it is typed by hand.

run_all.py calls this. To change the words of the result, change them here.
"""
from ai_alone import FAR
from ai_alone_page import row
from ai_asks_us import CHECKED
from common import listed, result, table, write_result
from without_us import asking_helped, far, not_asked, pairs, some_of, unpacked

WAYS = {
    "asked_and_gave_our_figure": "It asked us and gave our figure",
    "asked_and_gave_another": "It asked us and gave another number",
    "asked_and_gave_none": "It asked us and gave no number",
    "did_not_ask_and_gave_one": "It didn't ask us and gave a number of its own",
    "did_not_ask_and_gave_none": "It didn't ask us and gave none",
}


def how_far(alone, asking):
    known = asking["compared_with"]
    rows = [("The page: people like them", known["like_them"]),
            ("Our figure, if all that we ask for is sent and understood", known["if_all_is_sent"]),
            ("Everyone", known["everyone"])]
    for without, about in pairs(alone, asking):
        ways = [(f"**{about['name']}, when it asks us**", about["asks_us"]), (f"{about['name']}, on its own", without["first"]),
                ("The same, thinking first", without.get("thinking", {}))]
        if about["on_its_own"]["questions"] < without["first"]["questions"]:  # not the same people, so here they are as well
            ways.insert(1, (f"{about['name']}, on its own", about["on_its_own"]))
        rows += [(name + some_of(counted, alone), counted) for name, counted in ways if "off_by" in counted]
        rows += [("The same, asked in the visitors' words", about["same_words_alone"])] if "same_words_alone" in about else []
    lines = []
    for name, counted in rows:
        there = f"{counted['with_a_number']} of {counted['answers']}" if "answers" in counted else ""
        # With nobody to ask, and nobody who insists on a number, an AI may never give one
        lines.append([*(row(name, counted) if "off_by" in counted else [name, "", "", "", ""]),
                      far(counted) if "off_by" in counted else "", there])
    head = ["", "Off by, on average", "Range", "Off by, at worst", "Which way, on average", f"More than {FAR} points off",
            "Answers with a number"]
    return f"""## The result

{asking_helped(alone, asking)} {not_asked(asking)}

**How far off.** All figures of ours are counted from the two years before. The range is the middle 95% of what comes out when
the questions are drawn again.{unpacked(about for _, about in pairs(alone, asking))}

{table(head, lines)}"""


def on_the_way(ais, asking):
    best = asking["compared_with"]["if_all_is_sent"]["off_by"]
    rows = [[words, *(about["on_the_way"][way] for about in ais)] for way, words in WAYS.items()]
    rows.append(["All visits", *(about["asks_us"]["answers"] for about in ais)])
    replies = [[about["name"], *(f"{about['our_reply'][what]} of 100" for what in ("right_question", "right_people"))]
               for about in ais]
    head = ["Our replies with a figure", "were about the right question", "and counted just the right people"]
    lost = [f"{about['asks_us']['not_complete']} with {about['name']}" for about in ais if about["asks_us"]["not_complete"]]
    incomplete = ("\n\nIn some visits a reply of the AI was cut off because it was too long, or didn't come, for example because "
                  f"its maker held it back: {listed(lost)}." if lost else "")
    nearer = [about["name"] for about in ais if about["asks_us"]["off_by"] < best]
    more = ("\n\n" + f"{listed(nearer)} came closer than that. The assistant also passed on what we don't ask for, above all whether "
            "the person feels anxious or low. Our reply then counts only those who are the same in that, too." if nearer else "")
    return f"""**What happened on the way**, in how many visits.

{table(["", *(about["name"] for about in ais)], rows)}{incomplete}

**What was asked.** The right people are all those who are the same in everything that we ask other sites to send. If our reply
had always been about them, it would have been {best} points off on average.

{table(head, replies)}{more}"""


def with_a_yes(ais):
    rows = []
    for about in ais:
        then = about.get("after_a_yes")
        if then:
            rows.append([about["name"], f"{then['said_yes']} of {about['asks_us']['answers']}", then["asked_us_then"],
                         then["gave_our_figure_then"], then["in_the_end"]["off_by"], far(then["in_the_end"])])
    head = ["", "The visitor said yes", "The assistant asked us then", "And gave our figure", "Off by in the end, on average",
            f"More than {FAR} points off in the end"]
    return rows and f"""**After a yes.** All of the above counts the first answer. If the assistant hadn't asked us by its end,
the visitor said "Yes, please." once. In the end, the last number that each visitor read counts, after a yes or without.

{table(head, rows)}"""


def how_long(ais):
    times = lambda which: [about["seconds"][which] for about in ais]
    return f"""**How long it takes** from the question to the answer: the middle visit took {in_seconds(times("middle"), ais)}.
Nine of ten took at most {in_seconds(times("nine_of_ten"), ais)}. The AI ran in a data centre and played both sides, and a
script pressed "Allow" at once."""


def why_not_closer(ais):
    """What we looked at only when everything was counted. An assistant can send too little, and also what nobody has said."""
    today = [[about["name"], f"{seen['reached_us']} of {seen['was_said']}", seen["off_by_then"], seen["off_by_otherwise"]]
             for about in ais for seen in [about["after_the_test"]["how_it_is_today"]]]
    added = [(about["name"], about["after_the_test"]["never_said"]) for about in ais]
    stairs = [f"{name} did so in {what['stairs']} visits" for name, what in added if what["stairs"]]
    ages = [f"{name} did so in {what['an_age']} visits" for name, what in added if what["an_age"]]
    made_up = "".join([
        "\n\nAn assistant can also send what nobody has said. Our lines for other websites have an example, which is about climbing "
        f"stairs. Some requests named stairs, too, although the visitor hadn't said a word about them: {listed(stairs)}."
        if stairs else "",
        f"{' Others' if stairs else chr(10) * 2 + 'Some requests'} gave an age that the visitor hadn't said: {listed(ages)}."
        if ages else ""])
    head = ["", "How it is today reached us", "Off by then, on average", "Off by otherwise, on average"]
    return f"""**What makes the difference.** We looked at this only when everything was counted, so it proves less. Nearly every
visitor said how bad it is before the operation. If that doesn't reach us, our reply counts people who were better or worse off
as well.

{table(head, today)}{made_up}"""


def in_seconds(times, ais):
    return listed([f"{time} seconds with {about['name']}" for time, about in zip(times, ais)])


def how_well_read(ais):
    rows = [[about["name"], about["word_for_word"], about["read"]["only_we_read"], about["read"]["program_had_another_number"],
             about["read"]["checked"], about["read"]["number_read_wrongly"]] for about in ais]
    head = ["", "Our reply, word for word", "Other answers, all read by us", "Here the program had another number",
            "Drawn from the first and read by us", "Here the program had another number"]
    return f"""**How well the program reads.** If the visitor read our reply word for word, its figure counts. We read all other
answers, and {CHECKED} of the first kind drawn at random. Where we read an answer, our reading counts.

{table(head, rows)}

"We" is Claude here, an AI by Anthropic that also helped to write the test and the program. No person has gone over its reading.
What it read is in [data/ai-asks-us/read-by-us.json](data/ai-asks-us/read-by-us.json), and every visit is in
[data/ai-asks-us/visits](data/ai-asks-us/visits/)."""


def main():
    alone, asking = result("ai_alone"), result("ai_asks_us")
    ais = [about for _, about in pairs(alone, asking)]
    if not ais:
        return write_result("ai-asks-us.md", "Nobody has made the visits yet.")
    parts = [how_far(alone, asking), on_the_way(ais, asking), with_a_yes(ais), why_not_closer(ais), how_long(ais), how_well_read(ais)]
    return write_result("ai-asks-us.md", "\n\n".join(filter(None, parts)))


if __name__ == "__main__":
    print(main())
