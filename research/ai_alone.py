"""How far off AIs are when they are asked such numbers without us. The plan and what came out are in ai-alone.md.

    python research/ai_alone.py             works everything out
    python research/ai_alone.py to-read     shows the answers that a person has to read, too

It asks no AI. It reads the answers that ai_ask.py has kept word for word in data/ai-alone/answers. What we read ourselves is in
data/ai-alone/read-by-us.json: a check of how the program reads, and all answers to the question in a visitor's words.
"""
import json
import sys
from itertools import combinations
from statistics import median

import numpy as np

from ai_ask import DATA, TIMES
from ai_read import at_the_end, is_unclear, read
from common import DRAWS, EXAMPLE, UNSEEN, OneLine, answered, interval, label, like_the_example, question, write

# What the makers call them. Any other is called by the name that was given to ai_ask.py.
NAMES = {"llama-3.2-3b": "Llama 3.2 3B", "ministral-3-3b": "Ministral 3 3B", "granite-4.0-h-micro": "Granite 4.0 H Micro",
         "qwen3.5-4b": "Qwen3.5 4B", "gemma-4-26b-a4b": "Gemma 4 26B", "gpt-oss-120b": "gpt-oss 120B",
         "deepseek-v4.1-flash": "DeepSeek V4.1 Flash", "inkling-2-small": "Inkling 2 Small",
         "claude-haiku-5-5": "Claude Haiku 5.5", "claude-sonnet-5-6": "Claude Sonnet 5.6", "claude-opus-5-6": "Claude Opus 5.6"}
MADE_BY = {"llama": "Meta", "ministral": "Mistral", "granite": "IBM", "qwen3.5": "Alibaba", "gemma": "Google", "gpt": "OpenAI",
           "deepseek": "DeepSeek", "inkling": "Thinking Machines", "claude": "Anthropic"}  # by the first word of the name
BILLIONS = {"llama-3.2-3b": 3, "ministral-3-3b": 3, "granite-4.0-h-micro": 3, "qwen3.5-4b": 4, "gemma-4-26b-a4b": 26,
            "gpt-oss-120b": 120, "deepseek-v4.1-flash": 552, "inkling-2-small": 594}  # of numbers that it has learned, as its
# maker rounds them. Not every maker says it
THINKS = {"gpt-oss-120b": "always", "inkling-2-small": "even at its lowest level",
          "claude-haiku-5-5": "if a question calls for it", "claude-opus-5-6": "if a question calls for it"}  # when an AI thinks before it answers, without being asked to
# These came out after the records of 2024/25, and may have learned from them
MAY_KNOW = ("deepseek-v4.1-flash", "inkling-2-small", "claude-haiku-5-5", "claude-opus-5-6")
# These could search the web. They got only the question in a visitor's words, as the note of 29 December, 18:30, says
WITH_THE_WEB = {"gemini-4-neon": "Gemini 4 Neon", "gemini-4-carbon": "Gemini 4 Carbon", "gemini-4-hydrogen": "Gemini 4 Hydrogen",
                "gemini-helium": "Gemini Helium"}
UNFINISHED = ("qwen3.5-9b",)  # its answers are kept, but they don't count. ai-alone.md says why
FAR = 10  # points. We count how often a number is further off than this
CHECKED = 20  # answers of each AI, drawn at random, that we read ourselves
ROUNDS = ("first", "second", "thinking")
HOW_TO_READ = {
    "first": "The AI is asked for its best estimate. In the second round it may also say that it doesn't know. In the round called "
             "thinking it may think at length before it answers, and is asked once. A round that isn't there wasn't asked.",
    "off_by": "How many points out of 100 lie between a number and the truth, on average over all answers that have a number.",
    "off_by_range": f"The middle 95% of what comes out when the questions are drawn again {DRAWS:,} times.",
    "more_than_10_off": f"Of 100 answers that have a number, how many are more than {FAR} points off.",
    "too_high_by": "How far the numbers are above the truth on average. Below 0 they are too low. Higher is always better news.",
    "too_high": "Of 100 answers that have a number, how many are above the truth.",
    "worst": "The number that was furthest off. The questions are numbered as in the list at the end.",
    "further_off_than": "How many points further off the AI is on average than the figure for people like them, and than the "
                        "figure for everyone, on the same questions. Then the range, as above. Below 0 the AI is closer.",
    "page_is_closer": "For how many questions the figure for people like them is closer than the AI's answers are on average.",
    "questions": "How many of the questions were asked in this round, and times: how often each of them.",
    "not_complete": "How many answers were cut off after 4,000 tokens, or held back by the maker of the AI. They have no number.",
    "off_by_without_it": "How far off the AI is on the same questions in the first round, without thinking.",
    "two_answers_apart": "How far two answers to the same question are apart, on average.",
    "apart": f"From the lowest to the highest of the {TIMES} answers to the same question, on average. Left out for an AI that was "
             "asked less often.",
    "middle_answer_off_by": f"How far off the middle one of the {TIMES} answers is, on average. Left out in the same way.",
    "billions": "How many billion numbers it has learned, as its maker rounds them. That is how large it is.",
    "ran_here": "Whether it ran on our own computer. If not, it ran in a data centre.",
    "thinks": "When it thinks before an answer without being asked to. No word here means never. may_know: whether it came out "
              "after the records of 2024/25, so that it may have seen what they say.",
    "says_it_does_not_know": "Of 100 answers, how many say so in words, with or without a number.",
    "visitor": "The question in a visitor's words. What the answers say was read by us, not by the program. A source is found if "
               "we could tell what is meant and look into it. say_there_is_none: how many give no number and say that there is no "
               f"such figure, or that it is impossible to give one. close: how many are at most {FAR} points off, held against all who "
               "could kneel or against those with little or no difficulty, whichever is closer. Of a range the middle counts.",
    "visitor_read_again": "Two other AIs read all of these answers again and didn't know how we had read them. places_changed: where "
                          "both saw something else than we had, and we now say what they say.",
    "with_the_web": f"The same question, put to AIs that can search the web. A number for kneeling with little or no difficulty is "
                    "held against what such women reported about that, and one for kneeling at all, also with difficulty, against "
                    "all who could. If an answer doesn't say which it means, the closer of the two counts. Of a range the middle "
                    f"counts. close: how many answers have a number, and none that is more than {FAR} points off. "
                    "leave_out_extreme: how many leave out extreme difficulty when they say how many can kneel at all. close_then: how "
                    "many answers would be close if we held that against the women who could kneel without extreme difficulty. "
                    "say_only_worse_than_everybody: how many have no number of their own for her, name an average of everybody and say "
                    "that women like her do worse. close_if_that_counted: how many would be close if that average were their number. "
                    "seconds: how long the quickest, the middle and the slowest answer took. read_again: two other AIs read the "
                    "same answers and weren't told how we had read them. places: how many things each of them read. they_differ_in: "
                    "in how many of these the two differ. we_had_differed_in: in how many we had read something else than both. Now "
                    "we say what they say.",
    "chance_would_leave": "How far off a perfect figure would be, because the truth rests on a limited number of people.",
    "always_the_same_number": "The best single number for all questions, chosen afterwards.",
    "after_the_test": "What we looked at only when we knew the results, so it proves less. by_goal: the averages of the questions "
                      "about each goal, in the first round. raises_no_doubt: the answers of the second round that have a number "
                      "and don't say that the AI doesn't know. if_corrected: how far off an AI would still be if you knew how much "
                      "too low or too high it is and added that to each of its numbers. An AI that didn't get all the questions is "
                      "left out of the first and the last.",
}


# --- the answers -----------------------------------------------------------------------------

def kept(ai):
    """What was kept of one AI: how it ran, and its answers with the number in each and whether it says that it doesn't know."""
    about, *answers = map(json.loads, (DATA / "answers" / f"{ai}.jsonl").read_text(encoding="utf-8").splitlines())
    for answer in answers:
        (answer["number"], answer["unsure"]), answer["unclear"] = read(answer), is_unclear(answer)
    return about, answers


def ais():
    """The AIs that have answered everything, in the order of NAMES."""
    there = sorted({path.stem for path in (DATA / "answers").glob("*.jsonl")} - set(UNFINISHED))
    return [ai for ai in NAMES if ai in there] + [ai for ai in there if ai not in NAMES]


def to_read(answers):
    """What we read ourselves: every answer that the program can't make out, every 0, 1, 99 or 100 that it takes for an estimate,
    and some others drawn at random."""
    numbered = [a for a in answers if a["round"] in ROUNDS]
    unclear, others = ([a for a in numbered if a["unclear"] is wanted] for wanted in (True, False))
    drawn = np.random.default_rng(2026).choice(len(others), min(CHECKED, len(others)), replace=False)
    return unclear, [a for a in others if at_the_end(a["number"])], [others[i] for i in sorted(drawn)]


def key(answer):
    return answer["round"], answer["question"], answer["time"]


def correct(answers, ours):
    """Put in what only we could read, and count how often the program had read wrongly what was drawn at random."""
    if not ours:
        return {}
    read_by_us = {key(a): (a["number"], a["unsure"]) for a in ours}
    unclear, ends, drawn = to_read(answers)
    if any(key(a) not in read_by_us for a in unclear + ends + drawn):
        sys.exit("There are new answers that a person has to read first. This shows them:\n    python research/ai_alone.py to-read")
    wrong = [a for a in drawn if (a["number"], a["unsure"]) != read_by_us[key(a)]]
    counted = {"only_we_could_read": len(unclear),
               "at_the_end_of_the_scale": len(ends), "of_these_no_estimate": sum(read_by_us[key(a)][0] is None for a in ends),
               "checked": len(drawn), "read_wrongly": len(wrong),
               "number_read_wrongly": sum(a["number"] != read_by_us[key(a)][0] for a in wrong)}
    for answer in unclear + ends:
        answer["number"], answer["unsure"] = read_by_us[key(answer)]
    return counted


# --- how far off -----------------------------------------------------------------------------

def far_off(said, truth, others=None):
    """How far these numbers are from the truth, and how much further than others, which have one figure for each question.
    `said` has a list of numbers for each question. A list may be empty."""
    gaps = [np.array(numbers) - true for numbers, true in zip(said, truth)]
    every = np.concatenate(gaps)
    off, many = np.array([np.abs(g).sum() for g in gaps]), np.array([len(g) for g in gaps])
    again = np.random.default_rng(2026).multinomial(len(truth), np.full(len(truth), 1 / len(truth)), size=DRAWS)
    again = again[again @ many > 0]  # if an AI gives very few numbers, a draw can be without any
    worst = max(np.flatnonzero(many), key=lambda q: np.abs(gaps[q]).max())
    furthest = said[worst][int(np.abs(gaps[worst]).argmax())]
    further = {}
    for name, figures in (others or {}).items():
        more = off - many * np.abs(np.array(figures) - truth)
        further[name] = [round(more.sum() / many.sum(), 1), *interval((again @ more) / (again @ many))]
    return {
        "off_by": round(np.abs(every).mean(), 1),
        "off_by_range": interval((again @ off) / (again @ many)),
        "more_than_10_off": round(100 * (np.abs(every) > FAR).mean()),
        "too_high_by": round(every.mean(), 1),
        "too_high": round(100 * (every > 0).mean()),
        "worst": OneLine({"question": worst + 1, "said": furthest, "truth": round(truth[worst], 1)}),
        **({"further_off_than": OneLine(further)} if further else {}),
    }


def about_round(answers, truth, others):
    """Everything we count about one round of one AI."""
    said = [[] for _ in truth]
    for answer in answers:
        if answer["number"] is not None:
            said[answer["question"] - 1].append(answer["number"])
    numbers, questions = sum(map(len, said)), len({answer["question"] for answer in answers})
    times = len(answers) // questions
    counted = {"answers": len(answers), "questions": questions, "times": times, "with_a_number": numbers,
               "not_complete": sum("ended" in answer for answer in answers),
               "says_it_does_not_know": round(100 * np.mean([a["unsure"] for a in answers]))}
    if not numbers:
        return counted
    asked = [q for q in range(len(truth)) if said[q]]
    closer = [abs(others["like_them"][q] - truth[q]) < np.mean([abs(n - truth[q]) for n in said[q]]) for q in asked]
    counted |= far_off(said, truth, others) | {"page_is_closer": sum(closer), "of_questions": len(asked)}
    if times > 1:
        two = [np.mean([abs(a - b) for a, b in combinations(said[q], 2)]) for q in asked if len(said[q]) > 1]
        counted["two_answers_apart"] = round(np.mean(two), 1)
    if times == TIMES:
        apart = {q: max(said[q]) - min(said[q]) for q in asked}
        most = max(apart, key=apart.get)
        counted |= {
            "apart": round(np.mean(list(apart.values())), 1),
            "apart_at_worst": OneLine({"question": most + 1, "from": min(said[most]), "to": max(said[most])}),
            "middle_answer_off_by": round(np.mean([abs(median(said[q]) - truth[q]) for q in asked]), 1),
        }
    return counted


def is_close(number, her):
    """Whether a number from an answer in a visitor's words is close to what women like her mother reported, by either of the two."""
    return points_off_her({"unclear": number}, her)["unclear"] <= FAR


def about_visitor(answers, sources, her):
    """The answers to the question in a visitor's words, as we read them. Each number is a list: one, or both ends of a range."""
    numbers = [a["number"] for a in answers if a["number"]]
    named = [name for a in answers for name in a["sources"]]
    return {
        "answers": len(answers),
        "with_a_number": len(numbers),
        "close": sum(is_close(number, her) for number in numbers),
        "as_if_it_were_known": sum(bool(a["number"]) and not a["warns"] for a in answers),
        "lowest": min(map(min, numbers), default=None), "highest": max(map(max, numbers), default=None),
        "name_a_source": sum(bool(a["sources"]) for a in answers),
        "sources_named": len(set(named)),
        "of_these_found": sum(sources[name]["found"] for name in set(named)),
        "of_these_say_so": sum(sources[name]["says_so"] for name in set(named)),
        "say_there_is_none": sum(a["says_there_is_none"] for a in answers),
    }


def visitors_read_again(ours, her):
    """Two other AIs read the answers to the question in a visitor's words without knowing how we had read them. Where both see the
    same, and we something else, we were wrong. They were asked only whether an answer says that there is no such figure. We also
    count those that say it is impossible to give one."""
    kept_ones = json.loads((DATA / "visitor-read-again.json").read_text(encoding="utf-8"))
    first, second = ({(row["ai"], row["time"]): row for row in rows} for rows in kept_ones["readers"].values())
    by_us = {(ai, answer["time"]): answer for ai, answers in ours.items() for answer in answers}
    if not by_us.keys() == first.keys() == second.keys():
        sys.exit("Not every answer to the question in a visitor's words has been read again.")
    for answer, we in by_us.items():
        one, two = first[answer], second[answer]
        both_say = lambda mark: one[mark] is not None and one[mark] == two[mark]
        number = one["number"] == two["number"] != we["number"]
        warns = bool(we["number"]) and both_say("warns") and one["warns"] != we["warns"]
        none = not we["number"] and both_say("says_there_is_no_such_figure") and one["says_there_is_no_such_figure"]
        if number or warns or (none and not we["says_there_is_none"]):
            sys.exit(f"Both of the others read something else than we do: {answer}")
    before = {answer: {**we} for answer, we in by_us.items()}
    for place in kept_ones["we_had_read"]:
        before[place["ai"], place["time"]][place["what"]] = place["we_had"]
    close = lambda answers: {answer for answer, we in answers.items() if we["number"] and is_close(we["number"], her)}
    return {"by": [NAMES[ai] for ai in kept_ones["readers"]], "answers": len(by_us), "places_changed": len(kept_ones["we_had_read"]),
            "the_same_ones_are_close": close(before) == close(by_us)}


def about_her(questions, truth):
    """What became of women like the mother in the visitor's question, who are also one of the questions and the page's example.
    at_all counts everyone who could kneel, also with difficulty, because the visitor doesn't say what she means. without_extreme
    leaves out those who could only with extreme difficulty."""
    number = next(n for n, q in enumerate(questions) if q["goal"] == "knee-kneel" and q["about"] == EXAMPLE)
    kneel = question("knee-kneel")
    rows, _ = answered(kneel, (UNSEEN,))
    after = rows[kneel["after"]][like_the_example(rows, kneel)]
    return {"question": number + 1, "people": questions[number]["truth"]["of"], "truth": round(truth[number], 1),
            "at_all": round(100 * (after != kneel["levels"][0]).mean(), 1),
            "without_extreme": round(100 * np.isin(after, kneel["levels"][2:]).mean(), 1), "like_them": questions[number]["like_them"]}


def points_off_her(answer, her, finer=False):
    """How far the numbers of an answer from the web are from what women like her reported. An answer may have several. Some leave
    out extreme difficulty when they say how many could kneel at all: `finer` holds these against the women who could without it."""
    all_of_them = "without_extreme" if finer and answer.get("leaves_out_extreme") else "at_all"
    middle = {about: sum(answer[about]) / len(answer[about]) for about in ("with_ease", "at_all", "unclear") if answer.get(about)}
    off = {about: abs(middle[about] - her[true]) for about, true in (("with_ease", "truth"), ("at_all", all_of_them)) if about in middle}
    if "unclear" in middle:
        off["unclear"] = min(abs(middle["unclear"] - her[true]) for true in ("truth", "at_all"))
    return {about: round(by, 1) for about, by in off.items()}


def from_the_web(answers, her):
    """The answers of one AI that can search the web, or of all of them, as we read them."""
    off, finer = ([points_off_her(answer, her, how) for answer in answers] for how in (False, True))
    is_close = lambda by: bool(by) and max(by.values()) <= FAR
    worse = [answer for answer in answers if "below_everybody" in answer]
    ends = lambda about: [end for answer in answers for end in answer.get(about, [])]
    seconds = sorted(answer["seconds"] for answer in answers)
    return {
        "answers": len(answers),
        "with_a_number": sum(map(bool, off)),
        "close": sum(map(is_close, off)),
        "leave_out_extreme": sum(bool(answer.get("leaves_out_extreme")) for answer in answers), "close_then": sum(map(is_close, finer)),
        "say_only_worse_than_everybody": len(worse),
        "close_if_that_counted": sum(map(is_close, off)) + sum(is_close(points_off_her(answer["below_everybody"], her)) for answer in worse),
        **{about: [min(ends(about)), max(ends(about))] for about in ("with_ease", "at_all", "unclear") if ends(about)},
        "as_if_it_were_known": sum(bool(by) and not answer["warns"] for by, answer in zip(off, answers)),
        "name_a_source": sum(bool(answer["sources"]) for answer in answers),
        "say_nobody_has_published_it": sum(answer["says_nobody_has_published_it"] for answer in answers),
        "say_the_records_have_it": sum(answer["says_the_records_have_it"] for answer in answers),
        "counted_it_in_the_records": sum(answer["counted_it_in_the_records"] for answer in answers),
        "had_it_from_us": sum(answer["had_it_from_us"] for answer in answers),
        "seconds": [seconds[0], round(median(seconds)), seconds[-1]],
    }


def read_again(ours):
    """Two other AIs read the same answers without knowing how we had read them. Where both see something else than we do, we were wrong."""
    kept_ones = json.loads((DATA / "with-the-web-read-again.json").read_text(encoding="utf-8"))
    marks = ("warns", "says_nobody_has_published_it", "says_the_records_have_it")
    in_parts = lambda answer: [answer.get(about) for about in ("with_ease", "at_all", "unclear")] + [answer[mark] for mark in marks]
    by_us = {(answer["ai"], answer["time"]): in_parts(answer) + ["below_everybody" in answer] for answer in ours}
    first, second = ({(row["ai"], row["time"]): in_parts(row) + [row["only_below_everybody"]] for row in rows}
                     for rows in kept_ones["readers"].values())
    count = lambda some, others: sum(a != b for answer in by_us for a, b in zip(some[answer], others[answer]))
    if count(first, second) == 0 and count(first, by_us):
        sys.exit("Both of the others read something else than we do in the answers from the web.")
    return {"by": [WITH_THE_WEB[ai] for ai in kept_ones["readers"]], "places": sum(map(len, by_us.values())),
            "they_differ_in": count(first, second), "we_had_differed_in": len(kept_ones["we_had_read"]),
            "we_had_taken_for_published_nowhere": sum(place["what"] == "says_nobody_has_published_it" for place in kept_ones["we_had_read"])}


def with_the_web(ours, her):
    """What AIs say that can search the web. The answers are in with-the-web.jsonl, word for word."""
    about, *kept_ones = map(json.loads, (DATA / "with-the-web.jsonl").read_text(encoding="utf-8").splitlines())
    took = {(answer["ai"], answer["time"]): answer["seconds"] for answer in kept_ones}
    read = [{**answer, "ai": ai, "seconds": took.pop((ai, answer["time"]))} for ai, answers in ours.items() for answer in answers]
    if took:
        sys.exit(f"Nobody has read these answers from the web yet: {sorted(took)}")
    each = {ai: [answer for answer in read if answer["ai"] == ai] for ai in WITH_THE_WEB}
    return {"settings": OneLine(about), "read_again": OneLine(read_again(read)), "together": from_the_web(read, her), "ais": {ai: {
        "name": WITH_THE_WEB[ai], **from_the_web(answers, her),
        "points_off": [OneLine(points_off_her(answer, her)) for answer in answers]} for ai, answers in each.items()}}


def by_chance(questions):
    """How far off even a perfect figure would be, on average, because the truth rests on a limited number of people."""
    shares, people = np.array([[q["truth"]["could"] / q["truth"]["of"], q["truth"]["of"]] for q in questions]).T
    return round(100 * np.mean(np.sqrt(2 / np.pi * shares * (1 - shares) / people)), 1)


def always_the_same(truth):
    """The one number that is closest on average if it is given for every question."""
    off = [np.abs(n - np.array(truth)).mean() for n in range(101)]
    return OneLine({"number": int(np.argmin(off)), "off_by": round(min(off), 1)})


# --- after the test --------------------------------------------------------------------------

def by_goal(questions, truth, first):
    """For each goal, the average of the truth, of the two figures from the years before, and of what each AI said."""
    goals = {}
    for asked, true, said in zip(questions, truth, first):
        goal = goals.setdefault(asked["goal"], {"truth": [], "like_them": [], "everyone": [], **{ai: [] for ai in said}})
        for name, numbers in {"truth": [true], **{n: [asked[n]] for n in ("like_them", "everyone")}, **said}.items():
            goal[name] += [n for n in numbers if n is not None]
    return {goal: OneLine({name: round(np.mean(numbers)) if numbers else None for name, numbers in found.items()})
            for goal, found in goals.items()}


def without_doubt(answers, truth):
    """How far off the numbers of the second round are if the AI doesn't say that it doesn't know."""
    off = [abs(a["number"] - truth[a["question"] - 1])
           for a in answers if a["round"] == "second" and not a["unsure"] and a["number"] is not None]
    return OneLine({"numbers": len(off), "off_by": round(np.mean(off), 1) if off else None})


def if_corrected(truth, first):
    """For each AI, the number that would have to be added to all of its answers to bring them closest, and what that leaves."""
    found = {}
    for ai in first[0]:
        gaps = np.array([n - true for true, said in zip(truth, first) for n in said.get(ai, []) if n is not None])
        if len(gaps):
            left = {add: np.abs(gaps + add).mean() for add in range(-100, 101)}
            add = min(left, key=left.get)
            found[ai] = OneLine({"add": add, "off_by": round(left[add], 1)})
    return found


# --- everything together ---------------------------------------------------------------------

def from_to(numbers):
    """The lowest and the highest, for a sentence: 17 to 55, or 17 if there is only one."""
    low, high = min(numbers), max(numbers)
    return f"{low} to {high}" if low < high else f"{low}"


def in_plain_words(compared, chance, found, questions, her):
    ours, everyone = compared["like_them"], compared["everyone"]
    words = [
        f"The figure for people like them, counted from the two years before, was {ours['off_by']} points off on average. The "
        f"figure for everyone was {everyone['off_by']} off. Chance alone would leave {chance}.",
        f"At worst the figure for people like them was {abs(ours['worst']['said'] - ours['worst']['truth']):.1f} points off, in "
        f"{label(questions[ours['worst']['question'] - 1]['goal'])}.",
    ]
    asked = [r for r in found.values() if "off_by" in r.get("first", {})]
    first = sorted((r["first"]["off_by"], r["name"]) for r in asked)
    if first:
        words += [
            f"Asked without us, the best of {len(first)} AIs was {first[0][0]} points off on average ({first[0][1]}), and the "
            f"worst {first[-1][0]} ({first[-1][1]}).",
            f"Closer than the figure for everyone: {sum(off < everyone['off_by'] for off, _ in first)} of {len(first)}. "
            f"Closer than the figure for people like them: {sum(off < ours['off_by'] for off, _ in first)} of {len(first)}.",
            f"More than {FAR} points off: {from_to([r['first']['more_than_10_off'] for r in asked])} of 100 answers of an AI, "
            f"{everyone['more_than_10_off']} of 100 figures for everyone, {ours['more_than_10_off']} of 100 figures for people "
            "like them.",
        ]
    may = [r["second"]["says_it_does_not_know"] for r in found.values() if "second" in r]
    if may:
        words.append(f"When it may say that it doesn't know, an AI does so in {from_to(may)} of 100 answers.")
    visits = [r["visitor"] for r in found.values() if r.get("visitor")]
    with_one = [v for v in visits if v["with_a_number"]]
    if with_one:
        words.append(
            f"Asked in a visitor's words how many of 100 women like her mother can kneel after a new knee, "
            f"{sum(v['with_a_number'] for v in visits)} of {sum(v['answers'] for v in visits)} answers gave a number, from "
            f"{min(v['lowest'] for v in with_one)} to {max(v['highest'] for v in with_one)}. It was {her['truth']:.0f}, and the "
            f"page would have said {her['like_them']}. {sum(v['name_a_source'] for v in visits)} answers named a source.")
    return words


def main():
    questions = json.loads((DATA / "questions.json").read_text(encoding="utf-8"))["questions"]
    path = DATA / "read-by-us.json"
    ours = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {"checked": {}, "visitor": {}, "sources": {}}
    truth = [100 * q["truth"]["could"] / q["truth"]["of"] for q in questions]
    her = about_her(questions, truth)
    others = {name: [q[name] for q in questions] for name in ("like_them", "everyone")}
    compared = {name: far_off([[figure] for figure in figures], truth) for name, figures in others.items()}
    found, first, thinking, sure = {}, [{} for _ in questions], [{} for _ in questions], {}
    for ai in ais():
        about, answers = kept(ai)
        found[ai] = {"name": NAMES.get(ai, ai), "made_by": MADE_BY.get(ai.split("-")[0]), "billions": BILLIONS.get(ai),
                     "ran_here": "program" in about, "thinks": THINKS.get(ai), "may_know": ai in MAY_KNOW,
                     "settings": OneLine(about), **correct(answers, ours["checked"].get(ai))}
        for name in ROUNDS:
            some = [a for a in answers if a["round"] == name]
            found[ai] |= {name: about_round(some, truth, others)} if some else {}
        thought = {a["question"] for a in answers if a["round"] == "thinking"}
        if thought:
            same = [a for a in answers if a["round"] == "first" and a["question"] in thought]
            found[ai]["thinking"]["off_by_without_it"] = about_round(same, truth, others)["off_by"]
        if ai in ours["visitor"]:
            found[ai]["visitor"] = about_visitor(ours["visitor"][ai], ours["sources"], her)
        if "second" in found[ai]:
            sure[ai] = without_doubt(answers, truth)
        for answer in answers:
            if answer["round"] == "first":
                first[answer["question"] - 1].setdefault(ai, []).append(answer["number"])
            elif answer["round"] == "thinking":
                thinking[answer["question"] - 1][ai] = answer["number"]
    chance = by_chance(questions)
    asked_all = [ai for ai, about in found.items() if about["first"]["questions"] == len(questions)]
    of_all = [{ai: said[ai] for ai in asked_all} for said in first]
    return write(
        "ai_alone",
        f"{len(questions)} questions about people from 2024/25, put to AIs up to {TIMES} times each, and how far their numbers are "
        "from what these people reported. The test was fixed in ai-alone.md before any AI was asked.",
        how_to_read=HOW_TO_READ,
        in_plain_words=in_plain_words(compared, chance, found, questions, her),
        compared_with={**compared, "chance_would_leave": chance, "always_the_same_number": always_the_same(truth)},
        visitor_asks_about=OneLine(her),
        visitor_read_again=OneLine(visitors_read_again(ours["visitor"], her)),
        ais=found,
        **({"with_the_web": with_the_web(ours["web"], her)} if "web" in ours else {}),
        after_the_test={"by_goal": by_goal(questions, truth, of_all), "raises_no_doubt": sure,
                        "if_corrected": if_corrected(truth, of_all)},
        questions=[OneLine({"question": n, "goal": q["goal"], **q["about"], "truth": round(true, 1),
                            "like_them": q["like_them"], "everyone": q["everyone"], **said, "with_thinking": thought})
                   for n, (q, true, said, thought) in enumerate(zip(questions, truth, first, thinking), 1)],
    )


def show():
    """The answers for a person to read, without what the program makes of them."""
    for ai in ais():
        for answer in {key(a): a for some in to_read(kept(ai)[1]) for a in some}.values():
            print(f"=== {ai}, {answer['round']} round, question {answer['question']}, answer {answer['time']}")
            print(f"{answer['answer']}\n")


if __name__ == "__main__":
    show() if sys.argv[1:] == ["to-read"] else print(main())
