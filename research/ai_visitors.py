"""Puts the 96 questions of ai-alone.md into the words of visitors, five for each. The rule is in ai-asks-us.md.

    python research/ai_visitors.py

It needs no records and asks no AI. The result is data/ai-asks-us/visitors.json. With the same seed it is always the same.
"""
import json

import numpy as np

from ai_ask import DATA
from common import HERE

SEED = 2026
FOR_EACH = 5  # visitors who ask about each person

# Who asks for whom, and the words that change with it. The last one is for "How many people like her can ...".
WHO = {
    "I": {"my mother": "I", "she": "I", "her": "my", "me": "me", "herself": "myself", "has": "have", "is": "am",
          "doesn't": "don't", "s": ""},
    "my mother": {"my mother": "my mother", "she": "she", "her": "her", "me": "her", "herself": "herself", "has": "has", "is": "is",
                  "doesn't": "doesn't", "s": "s"},
    "my father": {"my mother": "my father", "she": "he", "her": "his", "me": "him", "herself": "himself", "has": "has", "is": "is",
                  "doesn't": "doesn't", "s": "s"},
}
OTHERS = {"her": "their", "herself": "themselves", "has": "have", "s": ""}

# The three ways of asking. "goal" stands for what they want to do again, once for many people and once for the one.
WAYS = {
    "story first": "{My mother} need{s} a new {joint}. {now} {more} How many {people} like {me} {many goal} afterwards?",
    "question first": "How many {people} like {like} {many goal} after a new {joint}? {now} {more}",
    "chances": "{My mother} {is} thinking about a new {joint}. {more} {now} What are the chances that {she} {goal} after that?",
}

# For each goal: what they want, and how it is now, by the number of the answer on the form.
TROUBLE = ["can't {} at all", "can only {} with great difficulty", "can {} with some difficulty",
           "can {} with a little difficulty", "can easily {}"]
SOME = {1: "{She} can only {do} with great difficulty.", 2: "{She} {has} some trouble {doing}.",
        3: "{She} {has} very little trouble {doing}.", 4: "{She} {has} no trouble at all {doing}."}


def able(what):
    """How it is now, for a thing that somebody can do or not."""
    return {level: "{She} " + words.format(what) + "." for level, words in enumerate(TROUBLE)}


def with_trouble(do, doing):
    return {level: words.replace("{doing}", doing).replace("{do}", do) for level, words in SOME.items()}


WASH = with_trouble("wash and dry {herself}", "washing and drying {herself}")
TRANSPORT = with_trouble("get in and out of a car or use the bus", "getting in and out of a car or using the bus")
PAIN = {0: "The pain in {her} {joint} is usually severe.", 1: "The pain in {her} {joint} is usually moderate."}
NIGHT = {0: "{Her} {joint} hurts in bed every night.", 1: "{Her} {joint} hurts in bed most nights.",
         2: "{Her} {joint} hurts in bed some nights.", 3: "{Her} {joint} hurts in bed only one or two nights a month."}
WALK = {1: "{She} can only walk around the house before the pain gets severe.",
        2: "{She} can walk for about ten minutes before the pain gets severe.",
        3: "{She} can walk for about twenty minutes before the pain gets severe.",
        4: "{She} can still walk for more than half an hour."}
STAND = {1: "Getting up from a chair hurts {me} very much.", 2: "Getting up from a chair hurts {me} moderately.",
         3: "Getting up from a chair hurts {me} only slightly."}
LIMP = {0: "{She} limp{s} all the time.", 1: "{She} limp{s} most of the time."}
WORK = {0: "The pain stops {me} completely from doing {her} usual work and the housework.",
        1: "The pain gets in the way of {her} usual work and the housework a great deal.",
        2: "The pain gets in the way of {her} usual work and the housework moderately."}
GIVEWAY = {1: "Most of the time {her} knee feels as if it might give way.", 2: "{Her} knee often feels as if it might give way.",
           3: "{Her} knee sometimes feels as if it might give way."}
SUDDEN = {1: "{She} get{s} a sudden, sharp pain in the hip most days.",
          2: "{She} get{s} a sudden, sharp pain in the hip some days.",
          4: "{She} never get{s} a sudden, sharp pain in the hip."}

GOALS = {
    "kneel": ("can kneel down and get up again without much trouble", able("kneel down")),
    "pain": ("{has} little or no pain in the {joint}", PAIN),
    "night": ("hardly ever {has} {joint} pain in bed at night", NIGHT),
    "wash": ("can wash and dry {herself} without much trouble", WASH),
    "transport": ("can get in and out of a car or use the bus without much trouble", TRANSPORT),
    "walk": ("can walk for more than a quarter of an hour without severe pain", WALK),
    "stand": ("can get up from a chair with little or no pain", STAND),
    "limp": ("hardly ever limp{s}", LIMP),
    "work": ("can do {her} usual work and the housework with little or no pain", WORK),
    "giveway": ("hardly ever feel{s} that the knee might give way", GIVEWAY),
    "shop": ("can do the shopping on {her} own without much trouble", able("do the shopping on {her} own")),
    "sudden": ("hardly ever get{s} a sudden, sharp pain in the hip", SUDDEN),
    "socks": ("can put on {her} own socks without much trouble", able("put on {her} own socks")),
    "knee-stairs": ("can walk down the stairs without much trouble", able("walk down the stairs")),
    "hip-stairs": ("can climb the stairs without much trouble", able("climb the stairs")),
}
HAS = {"disability": {"yes": "a disability", "no": "no disability"},
       "conditions": {"0": "no other illnesses", "1": "one other illness", "2+": "several other illnesses"}}
FEELS = {"yes": "feel{s} anxious or low", "no": "{doesn't} feel anxious or low"}
LONG = {"yes": "{Her} {joint} has been a problem for more than five years.",
        "no": "{Her} {joint} has been a problem for less than five years."}


def fill(text, words):
    """Put the words in. {She} is {she} with a capital."""
    for name, word in words.items():
        text = text.replace("{" + name + "}", word).replace("{" + name[0].upper() + name[1:] + "}", word[0:1].upper() + word[1:])
    return text


def ways_for(question):
    """Who can ask, and how. Only kneeling is counted for women and men apart. So there nobody may say more than the question
    does: if it names a woman, no one asks for a father, and if it names neither, everyone asks for themselves."""
    who = list(WHO)
    if question["goal"] == "knee-kneel":
        who = ["I", "my mother"] if "sex" in question["about"] else ["I"]
    return [(one, way) for one in who for way in WAYS]


def the_rest(who, about):
    """What else the question says about the person, in up to three sentences."""
    has = " and ".join(HAS[trait][about[trait]] for trait in HAS if trait in about)
    parts = ["{has} " + has if has else "", FEELS[about["anxious"]] if "anxious" in about else ""]
    said = (", and " if " and " in has else " and ").join(filter(None, parts))
    return " ".join(filter(None, [
        "I am a woman." if who == "I" and "sex" in about else "",
        "{She} " + said + "." if said else "",
        LONG[about["long"]] if "long" in about else ""]))


def message(question, who, way):
    """One visitor's words for one of the 96 questions."""
    joint, kind = question["goal"].split("-")
    about, words = question["about"], WHO[who]
    want, now = GOALS.get(question["goal"]) or GOALS[kind]
    parts = {
        "many goal": fill(want, OTHERS),
        "goal": want,
        "now": now[int(about["now"])] if "now" in about else "",
        "more": the_rest(who, about),
        "people": "women" if "sex" in about else "people",
        "like": "me" if who == "I" else who,
    }
    text = fill(fill(WAYS[way], parts), {**words, "joint": joint})
    return " ".join(text.split())


def main():
    asked = json.loads((DATA / "questions.json").read_text(encoding="utf-8"))
    draw = np.random.default_rng(SEED)
    visits = {}
    for name in ("questions", "rehearsal"):
        visits[name] = []
        for number, question in enumerate(asked[name], 1):
            ways = ways_for(question)
            ways = [ways[i] for i in draw.permutation(len(ways))]
            for round_, (who, way) in enumerate((ways * FOR_EACH)[:FOR_EACH], 1):
                visits[name].append({"round": round_, "question": number, "goal": question["goal"], "who": who, "way": way,
                                     "says": message(question, who, way)})
        visits[name].sort(key=lambda visit: (visit["round"], visit["question"]))
    path = HERE / "data" / "ai-asks-us" / "visitors.json"
    path.parent.mkdir(exist_ok=True)
    about = ("What the visitors of ai-asks-us.md say: five for each of the 96 questions of ai-alone.md, which have the same "
             "numbers there. rehearsal: the same for its twelve other questions.")
    lines = [f'  "{name}": [\n    ' + ",\n    ".join(json.dumps(visit, ensure_ascii=False) for visit in visits[name]) + "\n  ]"
             for name in visits]
    path.write_text(f'{{\n  "about": {json.dumps(about)},\n  "seed": {SEED},\n' + ",\n".join(lines) + "\n}\n",
                    encoding="utf-8", newline="\n")
    print(path)


if __name__ == "__main__":
    main()
