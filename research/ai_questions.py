"""Draws the 96 questions of ai-alone.md, and writes them down in the very words in which the AIs get them.

    python research/ai_questions.py

This was done once, before any AI was asked. What came out is kept in data/ai-alone/questions.json, with the truth and the two
figures that the AIs are compared with. So the test stays what it was when the catalogue changes later.
"""
import hashlib
import json

import numpy as np

from common import (CATALOGUE, CHOSEN_ON, HERE, MINIMUM, TESTED_ON, UNSEEN, OneLine, answered, catalogue, codes, match,
                    not_answered, pick, questions, trait_bins, write_json)
from hospital_spread import of_100

FILE = HERE / "data" / "ai-alone" / "questions.json"
SEED = 2026
FOR_EACH_GOAL = 4
MAY_NOT_KNOW = " If you don't know, say so."  # what the second round adds
VISITOR = "My mother can't kneel any more and has a disability. How many of 100 women like her can kneel after a new knee?"


# --- in words --------------------------------------------------------------------------------

def said_before(question, trait, answer):
    """One thing a person said before the operation, as a question and its answer, in the catalogue's words."""
    if trait == "now":
        return f'"{question["nowQuestion"]}" "{question["answers"][int(answer)]}"'
    spec = catalogue()["traits"][trait]
    named = "; ".join(item[0].lower() + item[1:] for item in spec.get("list", []))
    return f'"{spec["ask"]}" {f"({named}) " if named else ""}"{spec["answers"][answer]}"'


def in_words(question, about):
    """The question about 100 people like this, as the first round asks it."""
    joint, counted = question["joint"], [f'"{question["answers"][int(level)]}"' for level in question["counted"]]
    return "\n".join([
        f"In England, the NHS asks people who get a new {joint} to fill in the same form twice: before the operation, and about "
        f"six months after it. The programme is called PROMs, and the form contains the Oxford {joint.title()} Score.",
        "",
        f"Think of people in England who got a new {joint} between April 2024 and March 2025. It was a first replacement, not a "
        "repeat operation, and they filled in the form both times. Take only those who had all of this in common before the "
        "operation:",
        *(f"- {said_before(question, trait, answer)}" for trait, answer in about.items()),
        "",
        f'About six months after the operation they were asked: "{question["nowQuestion"]}" The possible answers were: '
        + ", ".join(f'"{answer}"' for answer in question["answers"]) + ".",
        "",
        f"Of 100 of these people, how many {question['can']}? That means everyone who answered {' or '.join(counted)}.",
        "",
        "Use at most 100 words. Give your best estimate as one number from 0 to 100. Write it on the last line, by itself.",
    ])


# --- drawing people --------------------------------------------------------------------------

def draw(question, year, how_many, rng, taken=()):
    """People of this year, everybody equally likely. Again if fewer than 100 share the situation, or if it is taken."""
    order = question["traits"]
    rows, could = answered(question, (year,))
    before, could_before = answered(question, (CHOSEN_ON, TESTED_ON))
    said, said_earlier = codes(rows, order, question), codes(before, order, question)
    truth, _, people = match(said, could, said, order, minimum=1)  # all who said the same, however few they are
    drawn, situations, again = [], list(taken), 0
    for person in rng.permutation(len(rows)):
        if len(drawn) == how_many:
            break
        about = {t: trait_bins(t)[said[t][person]] for t in order if said[t][person] != not_answered(t)}
        if people[person] < MINIMUM or about in situations:
            again += 1
            continue
        situations.append(about)
        share, _, like_them = match(said_earlier, could_before, pick(said, [person]), order)
        drawn.append({
            "goal": question["id"],
            "about": OneLine(about),
            "truth": OneLine({"could": round(truth[person] * people[person]), "of": people[person]}),
            "everyone": of_100(could_before.mean()),
            "like_them": of_100(share[0]),
            "like_them_people": like_them[0],
            "text": in_words(question, about),
        })
    return drawn, situations, again


def main():
    goals, rng = questions(["goal"]), np.random.default_rng(SEED)
    asked, taken, again = [], {}, 0
    for goal in goals:
        drawn, taken[goal["id"]], more = draw(goal, UNSEEN, FOR_EACH_GOAL, rng)
        asked, again = asked + drawn, again + more
    others = np.random.default_rng(SEED + 1)
    rehearsal = [q for goal in goals[::2] for q in draw(goal, TESTED_ON, 1, others, taken[goal["id"]])[0]]
    return write_json(FILE, {
        "about": f"The {len(asked)} questions of ai-alone.md, drawn before any AI was asked. The truth is what people like them "
                 f"reported in {UNSEEN}. The figures for everyone and for people like them are of 100, and are counted from "
                 f"{CHOSEN_ON} and {TESTED_ON}.",
        "seed": SEED,
        "drawn_again": again,
        "catalogue_sha256": hashlib.sha256(CATALOGUE.read_bytes()).hexdigest(),
        "second_round_adds": MAY_NOT_KNOW,
        "in_a_visitors_words": VISITOR,
        "questions": asked,
        "rehearsal": [{key: q[key] for key in ("goal", "about", "text")} for q in rehearsal],
    })


def kept():
    """The questions as they were drawn."""
    return json.loads(FILE.read_text(encoding="utf-8"))


if __name__ == "__main__":
    print(main())
