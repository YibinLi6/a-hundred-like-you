"""Writes the result into ai-asks-us.md, below the plan, so that no number in it is typed by hand.

run_all.py calls this. To change the words of the result, change them here.
"""
from ai_alone import FAR
from ai_alone_page import row
from ai_asks_us import CHECKED
from common import listed, result, table, write_result
from without_us import asking_helped, far

WAYS = {
    "asked_and_gave_our_figure": "It asked us and gave our figure",
    "asked_and_gave_another": "It asked us and gave another number",
    "asked_and_gave_none": "It asked us and gave no number",
    "did_not_ask_and_gave_one": "It didn't ask us and gave a number of its own",
    "did_not_ask_and_gave_none": "It didn't ask us and gave none",
}


def how_far(asking, alone):
    known, ais = asking["compared_with"], asking["ais"]
    verdicts = " ".join(asking_helped(about, alone["ais"][ai]["first"], known["everyone"]) for ai, about in ais.items())
    rows = [("The page: people like them", known["like_them"]),
            ("Our figure, if all that we ask for is sent and understood", known["if_all_is_sent"]),
            ("Everyone", known["everyone"])]
    for ai, about in ais.items():
        without = alone["ais"][ai]
        rows += [(f"**{about['name']}, when it asks us**", about["asks_us"]), (f"{about['name']}, on its own", without["first"])]
        rows += [("The same, thinking first", without["thinking"])] if "off_by" in without.get("thinking", {}) else []
        rows += [("The same, asked in the visitors' words", about["same_words_alone"])] if "same_words_alone" in about else []
    rows = [[*row(name, counted), far(counted)] for name, counted in rows]
    head = ["", "Off by, on average", "Range", "Off by, at worst", "Which way, on average", f"More than {FAR} points off"]
    return f"""## The result

{verdicts}

**How far off.** All figures of ours are counted from the two years before. The range is the middle 95% of what comes out when
the questions are drawn again.

{table(head, rows)}"""


def on_the_way(asking):
    ais, best = asking["ais"].values(), asking["compared_with"]["if_all_is_sent"]["off_by"]
    rows = [[words, *(about["on_the_way"][way] for about in ais)] for way, words in WAYS.items()]
    rows.append(["All visits", *(about["asks_us"]["answers"] for about in ais)])
    replies = [[about["name"], *(f"{about['our_reply'][what]} of 100" for what in ("right_question", "right_people"))]
               for about in ais]
    head = ["Our replies with a figure", "were about the right question", "and counted just the right people"]
    return f"""**What happened on the way**, in how many visits.

{table(["", *(about["name"] for about in ais)], rows)}

**What was asked.** The right people are all those who are the same in everything that we ask other sites to send. If our reply
had always been about them, it would have been {best} points off on average.

{table(head, replies)}"""


def how_long(asking):
    times = [f"{about['seconds']['middle']} seconds with {about['name']}, and at most {about['seconds']['nine_of_ten']} in nine of "
             "ten visits" for about in asking["ais"].values()]
    return f"""**How long it takes** from the question to the answer: the middle visit took {listed(times)}. That is on one desktop
computer, where the AI plays both sides."""


def how_well_read(asking):
    rows = [[about["name"], about["word_for_word"], about["read"]["only_we_read"], about["read"]["program_had_another_number"],
             about["read"]["checked"], about["read"]["number_read_wrongly"]] for about in asking["ais"].values()]
    head = ["", "Our reply, word for word", "Other answers, all read by us", "Here the program had another number",
            "Drawn from the first and read by us", "Here the program had another number"]
    return f"""**How well the program reads.** If the visitor read our reply word for word, its figure counts. We read all other
answers, and {CHECKED} of the first kind drawn at random. Where we read an answer, our reading counts.

{table(head, rows)}

"We" is Claude here, an AI by Anthropic that also helped to write the test and the program. No person has gone over its reading.
What it read is in [data/ai-asks-us/read-by-us.json](data/ai-asks-us/read-by-us.json), and every visit is in
[data/ai-asks-us/visits](data/ai-asks-us/visits/)."""


def main():
    asking, alone = result("ai_asks_us"), result("ai_alone")
    parts = [how_far(asking, alone), on_the_way(asking), how_long(asking), how_well_read(asking)]
    return write_result("ai-asks-us.md", "\n\n".join(parts))


if __name__ == "__main__":
    print(main())
