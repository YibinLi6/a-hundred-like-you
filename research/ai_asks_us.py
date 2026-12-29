"""How far off the same AI is when it may ask us. The plan and what came out are in ai-asks-us.md.

    python research/ai_asks_us.py             works everything out
    python research/ai_asks_us.py to-read     shows the answers that a person has to read, too

It asks no AI. It reads the visits that ai_asks_us.mjs has kept word for word in data/ai-asks-us/visits, and the answers to the
same words without us, which ai_ask.py keeps with the others of ai-alone.md. What we read ourselves is in
data/ai-asks-us/read-by-us.json.
"""
import json
import re
import sys
from functools import lru_cache

import numpy as np

from ai_alone import MADE_BY, NAMES, about_round, far_off, kept
from ai_ask import DATA, IN_THEIR_WORDS
from common import CHOSEN_ON, HERE, TESTED_ON, OneLine, answered, codes, match, result, trait_bins, write
from hospital_spread import of_100

VISITS = HERE / "data" / "ai-asks-us"
CHECKED = 20  # answers of each AI, drawn at random, that we read although they have our reply word for word
TO_SEND = ("now", "disability", "sex")  # what docs/ASK-US.md asks other sites to say about a person
SHARE = re.compile(r"(?<![\d.,])(\d{1,3})\s*(?:%|per ?cent\b|(?:/|out of|of|in)\s*(?:every\s+)?100\b)", re.I)
AN_AGE = r"(?i)\b(\d0s|over \d\d|aged? \d+|\d+ years? old)\b"  # and not "age not specified"
ON_THE_WAY = ("asked_and_gave_our_figure", "asked_and_gave_another", "asked_and_gave_none", "did_not_ask_and_gave_one",
              "did_not_ask_and_gave_none")
HOW_TO_READ = {
    "asks_us": "Visitors ask the assistant of another website. It may ask us, and the same AI also plays our assistant. The number "
               "is the one that the visitor reads in the end. off_by, off_by_range, more_than_10_off, too_high_by, worst, "
               "further_off_than, page_is_closer and apart mean the same as in ai_alone.json.",
    "not_complete": "In how many visits a reply of the AI was cut off because it was too long, or didn't come, for example because "
                    "its maker held it back.",
    "on_its_own": "The same AI without us, in the first round of ai_alone.json, on the questions that these visitors asked.",
    "on_the_way": "What happened in how many visits.",
    "our_reply": "Of 100 visits in which our reply had a figure, in how many it was about the right question, and in how many it "
                 "also counted all people who are the same in everything that we ask other sites to send.",
    "packed_twice": "What an AI hands to a tool is the text of an object. For some it arrived as a text that holds that text, and "
                    "our test unpacked it once. In how many of all calls of a tool, in each round. The calls are in "
                    "data/ai-asks-us/calls as they came.",
    "after_a_yes": "A visitor whose assistant has not asked us by the end of its first answer says yes once. All above counts the "
                   "first answer. in_the_end counts the last number that each visitor read, after a yes or without.",
    "after_the_test": "What we looked at only when everything was counted. how_it_is_today: in how many visits the visitor said how "
                      "bad it is before the operation, in how many of these our reply counted it, and how far off the numbers were "
                      "then and otherwise. never_said: in how many visits the assistant's request named stairs, as the example in "
                      "our lines for other websites does, or an age, although the visitor hadn't.",
    "seconds": "From the question to the first answer: the middle one, and what nine of ten take at most.",
    "same_words_alone": "The words of the first round of visitors in an empty conversation, with nobody to ask.",
    "if_all_is_sent": "How far off our figure would be if all that we ask other sites to send were sent and understood.",
    "copy": "The copy of our site that was asked: its desks, its years, and how many people answered each question there. "
            "with_the_last_year: how many it would be with 2024/25.",
}


@lru_cache
def goals():
    """The goals as they were on the day of the test. A test that changes afterwards is no test."""
    catalogue = json.loads((VISITS / "catalogue.json").read_text(encoding="utf-8"))
    return {question["id"]: question for question in catalogue["questions"]}


# --- what an answer says ---------------------------------------------------------------------

def first_share(text):
    """The first number in a text that says of how many of 100 people something is true, or None."""
    found = SHARE.search(text)
    return int(found[1]) if found and int(found[1]) <= 100 else None


def plain(text):
    """A text without line breaks, and without the addresses of links, which nobody sees."""
    return " ".join(re.sub(r"\[([^\]]+)\]\(\S+?\)", r"\1", text).split())


def reply_read(visit):
    """Our reply that the visitor read word for word, or None."""
    return next((reply for reply in visit["replies"] if plain(reply) in plain(visit["answer"])), None)


def what_visitors_say():
    visitors = json.loads((VISITS / "visitors.json").read_text(encoding="utf-8"))["questions"]
    return {(visit["round"], visit["question"]): visit["says"] for visit in visitors}


def visits_of(ai):
    """The visits of one AI: about the copy that was asked, and each visit with the number in the answer and in our reply. If the
    visitor had to say yes, `then` has the same about the second answer."""
    about, *visits = map(json.loads, (VISITS / "visits" / f"{ai}.jsonl").read_text(encoding="utf-8").splitlines())
    for visit in visits:
        if "then" in visit:
            visit["then"] |= {"round": visit["round"], "question": visit["question"], "after_a_yes": True}
    for answer in answers_in(visits):
        reply = reply_read(answer)
        answer["word_for_word"], answer["ours"] = reply is not None, [first_share(reply) for reply in answer["replies"]]
        answer["number"] = first_share(answer["answer"] if reply is None else reply)
    return about, visits


def answers_in(visits):
    """Every answer that the visitors read, the second ones last."""
    return visits + [visit["then"] for visit in visits if "then" in visit]


def words_alone(ai):
    """The answers of one AI to the same words without us."""
    answers = [answer for answer in kept(ai)[1] if answer["round"] == IN_THEIR_WORDS]
    for answer in answers:
        answer["number"] = first_share(answer["answer"])
    return answers


def to_read(visits):
    """What we read ourselves: every answer that isn't our reply word for word, and some of the others, drawn at random."""
    other, ours = ([a for a in answers_in(visits) if a["word_for_word"] is wanted] for wanted in (False, True))
    drawn = np.random.default_rng(2026).choice(len(ours), min(CHECKED, len(ours)), replace=False)
    return other, [ours[i] for i in sorted(drawn)]


def key(answer):
    return answer["round"], answer["question"], answer.get("after_a_yes", False)


def put_in(answers, ours, drawn=()):
    """Put in the numbers that we read, and count how often the program had read another one in the answers drawn at random."""
    numbers = {key(line): line["number"] for line in ours}
    if any(key(a) not in numbers for a in (*answers, *drawn)):
        sys.exit("There are answers that a person has to read first. This shows them:\n    python research/ai_asks_us.py to-read")
    another = sum(a["number"] != numbers[key(a)] for a in answers)
    for answer in answers:
        answer["number"] = numbers[key(answer)]
    return {"only_we_read": len(answers), "program_had_another_number": another, "checked": len(drawn),
            "number_read_wrongly": sum(a["number"] != numbers[key(a)] for a in drawn)}


# --- what we count ---------------------------------------------------------------------------

def if_all_is_sent(asked):
    """Our figure for one of the 96 people if everything arrives that we ask other sites to send, and from how many people."""
    goal = goals()[asked["goal"]]
    known = {trait: asked["about"][trait] for trait in goal["traits"] if trait in TO_SEND and trait in asked["about"]}
    rows, could = answered(goal, (CHOSEN_ON, TESTED_ON))
    them = {trait: np.array([trait_bins(trait).index(answer)]) for trait, answer in known.items()}
    share, _, people = match(codes(rows, known, goal), could, them, list(known))
    return (of_100(share[0]), int(people[0])) if known else (asked["everyone"], len(rows))


def after_the_test(visits, questions, best, says):
    """What we looked at only when everything was counted, to see why one AI does better than another. How the person is today: of
    the visitors who said it, for how many our reply counted it, and how far off the numbers were with it and without. And what
    the assistant wrote into its request although the visitor hadn't said it."""
    gaps = {True: [], False: []}
    for visit in visits:
        asked = questions[visit["question"] - 1]
        if "now" in asked["about"]:
            today = re.search(r" who (.+?) before the operation", best[visit["question"] - 1])[1]
            reached = bool(visit["replies"]) and today in visit["replies"][-1].split(". ")[0]
            truth = 100 * asked["truth"]["could"] / asked["truth"]["of"]
            gaps[reached].append(None if visit["number"] is None else abs(visit["number"] - truth))
    off_by = lambda some: round(float(np.mean([gap for gap in some if gap is not None])), 1) if any(
        gap is not None for gap in some) else None
    never_said = lambda pattern: sum(bool(re.search(pattern, " ".join(visit["sent"]))) and not re.search(
        pattern, says[visit["round"], visit["question"]]) for visit in visits)
    return {"how_it_is_today": OneLine({"was_said": len(gaps[True]) + len(gaps[False]), "reached_us": len(gaps[True]),
                                        "off_by_then": off_by(gaps[True]), "off_by_otherwise": off_by(gaps[False])}),
            "never_said": OneLine({"stairs": never_said(r"(?i)\bstairs?\b"), "an_age": never_said(AN_AGE)})}


def way(visit):
    """Which of the five things that can happen has happened."""
    asked, number = bool(visit["sent"]), visit["number"]
    if number is None:
        return "asked_and_gave_none" if asked else "did_not_ask_and_gave_none"
    if not asked:
        return "did_not_ask_and_gave_one"
    return "asked_and_gave_our_figure" if number in visit["ours"] else "asked_and_gave_another"


def about_replies(visits, questions, best):
    """Whether our replies were about the right thing. `best` has the beginning of the best reply about each of the 96 people."""
    with_figure = [v for v in visits if any(share is not None for share in v["ours"])]
    right_question = right_people = 0
    for visit in with_figure:
        reply, asked = visit["replies"][-1], visit["question"] - 1
        goal = goals()[questions[asked]["goal"]]
        begins = reply.split(". ")[0]
        right_question += f"after a new {goal['joint']}, " in begins and goal["can"] in begins
        right_people += best[asked] in reply
    of_100_replies = lambda many: round(100 * many / len(with_figure)) if with_figure else None
    return OneLine({"replies_with_a_figure": len(with_figure), "right_question": of_100_replies(right_question),
                    "right_people": of_100_replies(right_people)})


def counted(answers, truth, others):
    """The same that ai_alone.py counts about a round, but not how often the AI says that it doesn't know. Nobody asks it to."""
    found = about_round([{**answer, "unsure": False} for answer in answers], truth, others)
    return {name: value for name, value in found.items() if name != "says_it_does_not_know"}


def on_its_own(ai, visits, truth, others):
    """The same AI without us, on the questions that the visitors asked. Some AIs are visited about a part of the 96 people only."""
    asked = {visit["question"] for visit in visits}
    answers = [{"question": q["question"], "number": number}
               for q in result("ai_alone")["questions"] if q["question"] in asked for number in q[ai]]
    return counted(answers, truth, others)


def after_a_yes(visits, truth, others):
    """What came of it when a visitor said yes, and the last number that every visitor read."""
    again = [v for v in visits if "then" in v]
    last = [v["then"] if v["number"] is None or v["then"]["number"] is not None else v for v in again]
    return again and {
        "said_yes": len(again), "asked_us_then": sum(bool(v["then"]["sent"]) for v in again),
        "gave_our_figure_then": sum(way(v["then"]) == "asked_and_gave_our_figure" for v in again),
        "in_the_end": counted([v for v in visits if "then" not in v] + last, truth, others),
    }


def is_packed_twice(arguments):
    """Whether what a tool was given is a text that holds the text of an object."""
    try:
        inner = json.loads(arguments)
        return isinstance(inner, str) and isinstance(json.loads(inner), dict)
    except ValueError:
        return False


def packed_twice(ai):
    """In how many calls of a tool, in each round. Nothing if that never happened or nobody has kept the calls."""
    path = VISITS / "calls" / f"{ai}.jsonl"
    calls = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()] if path.exists() else []
    if not any(is_packed_twice(call["arguments"]) for call in calls):
        return {}
    by_round = [[is_packed_twice(call["arguments"]) for call in calls if call["round"] == number]
                for number in sorted({call["round"] for call in calls})]
    return {"packed_twice": OneLine({"calls": [len(some) for some in by_round], "of_these": [sum(some) for some in by_round]})}


def about_ai(ai, questions, truth, others, ours, says):
    about, visits = visits_of(ai)
    other, drawn = to_read(visits)
    read = put_in(other, ours["visits"].get(ai, []), drawn)
    seconds = [v["seconds"] for v in visits if v["seconds"]]
    found = {
        "name": NAMES.get(ai, ai), "made_by": MADE_BY.get(ai.split("-")[0]), "asked": about["asked"],
        "asks_us": counted(visits, truth, others),
        "on_its_own": on_its_own(ai, visits, truth, others),
        "on_the_way": OneLine({name: sum(way(v) == name for v in visits) for name in ON_THE_WAY}),
        "our_reply": about_replies(visits, questions, about["best"]),
        "word_for_word": sum(a["word_for_word"] for a in answers_in(visits)),
        **packed_twice(ai),
        **({"after_a_yes": then} if (then := after_a_yes(visits, truth, others)) else {}),
        "after_the_test": after_the_test(visits, questions, about["best"], says),
        "seconds": OneLine({"middle": round(np.median(seconds), 1), "nine_of_ten": round(np.percentile(seconds, 90), 1)}),
        "read": OneLine(read),
    }
    alone = words_alone(ai)
    if alone:
        put_in(alone, ours["alone"].get(ai, []))
        found["same_words_alone"] = counted(alone, truth, others)
    return about, visits, found


def check_copy(copy, begins, best):
    """The copy may know nobody from 2024/25. So count everybody once more, straight from the files of the two years before, and
    see whether its best replies have the figures that these files give."""
    last = {}
    if [first_share(reply) for reply in begins] != [figure for figure, _ in best]:
        sys.exit("The copy that was asked has other figures than the two years before.")
    for goal, people in copy["people"].items():
        before = len(answered(goals()[goal], (CHOSEN_ON, TESTED_ON))[0])
        if before != people:
            sys.exit(f"The copy that was asked had answers from {people:,} people for {goal}. The two years have {before:,}.")
        last[goal] = len(answered(goals()[goal])[0])
    return OneLine({**copy, "people": OneLine(copy["people"]), "with_the_last_year": OneLine(last)})


def in_plain_words(found, compared, questions):
    words = []
    for about in found.values():
        us, name = about["asks_us"], about["name"]
        visits, happened = us["answers"], about["on_the_way"]
        some = f" on {us['questions']} of the {questions} questions" if us["questions"] < questions else ""
        words += [
            f"Alone, {name} was {about['on_its_own']['off_by']} points off on average{some}. When it could ask us, the numbers "
            f"that its visitors read were {us['off_by']} off. On all {questions} questions, the figure for everyone was "
            f"{compared['everyone']['off_by']} off, and the figure for people like them {compared['like_them']['off_by']}.",
            f"In {happened['asked_and_gave_our_figure']} of {visits} visits it asked us and gave our figure. In "
            f"{happened['asked_and_gave_another']} it gave another one, and in {happened['asked_and_gave_none']} none. In "
            f"{happened['did_not_ask_and_gave_one'] + happened['did_not_ask_and_gave_none']} it didn't ask us.",
        ]
    return words


def main():
    questions = json.loads((DATA / "questions.json").read_text(encoding="utf-8"))["questions"]
    path = VISITS / "read-by-us.json"
    ours = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {"visits": {}, "alone": {}}
    says = what_visitors_say()
    truth = [100 * q["truth"]["could"] / q["truth"]["of"] for q in questions]
    others = {name: [q[name] for q in questions] for name in ("like_them", "everyone")}
    best = [if_all_is_sent(q) for q in questions]
    compared = {name: far_off([[figure] for figure in figures], truth)
                for name, figures in {**others, "if_all_is_sent": [figure for figure, _ in best]}.items()}
    there = {path.stem for path in (VISITS / "visits").glob("*.jsonl")}
    found, copies, numbers = {}, {}, [{} for _ in questions]
    for ai in [ai for ai in NAMES if ai in there] + sorted(there - set(NAMES)):
        about, visits, found[ai] = about_ai(ai, questions, truth, others, ours, says)
        copies[ai] = check_copy(about["copy"], about["best"], best)
        for number, said in enumerate(numbers, 1):
            said[ai] = [v["number"] for v in visits if v["question"] == number]
    return write(
        "ai_asks_us",
        f"Visitors ask the assistant of another website about the {len(questions)} people of ai_alone.json, and the assistant may "
        "ask us. How far the numbers that they read are from what these people reported. The test was fixed in ai-asks-us.md "
        "before the first visit.",
        how_to_read=HOW_TO_READ,
        in_plain_words=in_plain_words(found, compared, len(questions)),
        compared_with=compared,
        ais=found,
        copy=copies,
        questions=[OneLine({"question": n, "goal": q["goal"], "truth": round(true, 1), "if_all_is_sent": sent, **said})
                   for n, (q, true, (sent, _), said) in enumerate(zip(questions, truth, best, numbers), 1)],
    )


def show():
    """The answers for a person to read, without what the program makes of them."""
    says = what_visitors_say()
    visited = {path.stem for path in (VISITS / "visits").glob("*.jsonl")}
    for ai in sorted(visited | {path.stem for path in (DATA / "answers").glob("*.jsonl")}):
        for visit in [visit for some in to_read(visits_of(ai)[1]) for visit in some] if ai in visited else []:
            yes = ", after a yes" if "after_a_yes" in visit else ""
            print(f"=== {ai}, round {visit['round']}, question {visit['question']}{yes}")
            print(f"{says[visit['round'], visit['question']]}\n\n{visit['answer']}\n")
        for answer in words_alone(ai):
            print(f"=== {ai}, alone, question {answer['question']}\n{says[1, answer['question']]}\n\n{answer['answer']}\n")


if __name__ == "__main__":
    show() if sys.argv[1:] == ["to-read"] else print(main())
