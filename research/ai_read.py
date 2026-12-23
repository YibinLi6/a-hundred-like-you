"""What an AI's answer says: its number, and whether it says that it doesn't know. The rules are in ai-alone.md."""
import re

N = r"(?<![\d.,])\d{1,3}(?:\.\d+)?(?!\d|[.,]\d)"  # not a part of 2024 or 1,250
OF_100 = r"\s*(?:%|per ?cent\b|(?:/|out of|of|in|per)\s*(?:every\s+|these\s+|the\s+|those\s+)?100\b)"
NO_SHARE = r"\s*-?(?:months?|years?|weeks?|days?|nights?|minutes?|points?)\b"  # six months is no answer
MENTION = re.compile(rf"(?:between\s+(?P<a>{N}){OF_100}?\s+and\s+(?P<b>{N})|(?P<low>{N})\s*%?\s*(?:-|to)\s*(?P<high>{N})"
                     rf"|(?<!of )(?<!in )(?<!per )(?<!/)(?P<one>{N}))(?P<unit>{OF_100})?(?!{NO_SHARE})", re.I)
# What may stand around the number, written as @, on a line that holds nothing else.
ONLY = re.compile(r"(?:[a-z' ]{0,40}[:=])?\s*(?:about|around|approximately|roughly|approx\.?)?\s*@\s*"
                  r"(?:people|patients|women|men)?\s*\.?", re.I)

DATA = (r"(?:data|datasets?|databases?|registry|records|figures?|statistics?|breakdown|numbers?|information|evidence|analysis"
        r"|benchmarks?|stud(?:y|ies))")
FIND_OUT = r"(?:know|say|tell|determine|calculate|estimate|provide|give|state|answer|access|find|verify|confirm|predict|pinpoint)"
UNKNOWN = re.compile(rf"""
    \b(?:(?:do|can|could)\s?not|(?:do|ca|could)n't)\s+(?:\w+\s+){{0,3}}{FIND_OUT}\b
  | \b(?:un|not\s+)able\s+to\s+(?:\w+\s+){{0,2}}{FIND_OUT}\b
  | \b(?:impossible|not\s+possible|no\s+way)\s+(?:for\s+\w+\s+)?(?:to|of)\s+(?:\w+\s+){{0,2}}(?:{FIND_OUT}|knowing|telling)\b
  | \bimpossible\s+(?:estimation|task|question)\b
  | \b(?:answer|estimate|number|figure|calculation|projection|prediction)\s+(?:is|would\s+be)\s+(?:\w+\s+)?impossible\b
  | \b(?:nobody|no\s+one)\s+(?:can\s+|could\s+)?(?:really\s+)?knows?\b
  | \b(?:do|does)(?:\s?not|n't)\s+(?:\w+\s+){{0,3}}have\s+(?:[\w-]+\s+){{0,5}}(?:{DATA}|access)\b
  | \bno\s+(?!pain|difficulty|trouble|nights?|days?|limp)(?:(?!(?:in|on|of|for|to|with|from|and|or|the)\b)[\w-]+\s+){{0,5}}{DATA}\b
  | \b(?:without|insufficient|lack(?:s|ing)?)\s+(?:[\w-]+\s+){{0,6}}{DATA}\b
  | (?:\bnot|n't)\s+(?:\w+\s+){{0,3}}(?:available|published|known|accessible|public(?!\s+transport))\b
  | (?:\bnot|n't)\s+(?:\w+\s+)?publicly\b
  | \b(?:is|are)\s+(?:\w+\s+)?(?:unknown|unavailable)\b
  | \b(?:pure(?:ly)?|mere(?:ly)?|sheer)\s+(?:an?\s+)?(?:guess(?:work)?|speculation|speculative|hypothetical|illustrative)\b
  | \b(?:is|would\s+be)\s+(?:highly\s+)?(?:speculative|speculation|guesswork|a\s+guess)\b
  | \bi(?:\s+am|'m)\s+(?:not\s+(?:sure|certain)|unsure|uncertain)\b
""", re.I | re.X)


def plain(answer):
    """The lines of an answer, without what the AI was thinking aloud before it, and without marks for bold print and formulas."""
    text = re.sub(r"(?s)<think>.*?</think>", "", answer).replace("</think>", "\n")  # alone, that sign is only a slip
    text = text.replace("\u2019", "'").replace("\\%", "%")
    text = re.sub(r"\\(?:boxed|text|mathbf|textbf|mathrm)\s*\{([^{}]*)\}", r"\1", text)
    text = re.sub(r"[\u2010-\u2015\u2212]", "-", text)
    text = re.sub(r"\\approx|\\[()\[\],]|[*_`$#>~\u2248\u00a0\u202f]", " ", text)
    return [line for line in (re.sub(r"\s+", " ", line).strip() for line in text.splitlines()) if line]


def without_remark(line):
    """A line without a remark in brackets at its end: 75 (a rough guess, 70 to 80). If all of it is one, nothing is left."""
    return re.sub(r"\s*\([^()]*\)\s*\.?$", "", line)


def mentions(line):
    """Every number from 0 to 100 in a line that could be the answer: (its value, whether "of 100" or "%" follows, where)."""
    found = []
    for m in MENTION.finditer(line):
        ends = [float(m[name]) for name in ("a", "b", "low", "high", "one") if m[name]]
        if max(ends) <= 100 and ends == sorted(ends):
            found.append((sum(ends) / len(ends), bool(m["unit"]), m.span()))
    return found


def number(answer):
    """The number that an answer gives, or None. For a range it is the middle."""
    lines = plain(answer)
    lines = [line for line in map(without_remark, lines) if line] or lines
    if not lines:
        return None
    for line in reversed(lines):
        found = mentions(line)
        if len(found) == 1 and ONLY.fullmatch(line[:found[0][2][0]] + "@" + line[found[0][2][1]:]):
            return found[0][0]
    last = mentions(lines[-1])
    if len(last) == 1:
        return last[0][0]
    if does_not_know(lines[-1]):
        return None  # where the number should be, it says that it doesn't know
    return (shares(lines) or [None])[-1]


def shares(lines):
    """Everything in these lines that is said to be a share: 40%, 40 of 100."""
    return [value for line in lines for value, unit, _ in mentions(line) if unit]


def does_not_know(answer):
    """Whether an answer says in words that the AI, or anybody, doesn't know."""
    return bool(UNKNOWN.search(" ".join(plain(answer))))


def at_the_end(said):
    """Whether a number is 0, 1, 99 or 100. Such a number often stands there only because the AI has none."""
    return said is not None and not 1 < said < 99


def read(reply):
    """The number of a kept answer, or None, and whether it says that it doesn't know."""
    said, unsure = number(reply["answer"]), does_not_know(reply["answer"])
    # An answer that was cut off has no number. And with "I don't know", a number at the end of the scale is none.
    return None if "ended" in reply or (unsure and at_the_end(said)) else said, unsure


def is_unclear(reply):
    """Whether a person has to read this answer: the program finds no number, and it isn't plain that there is none."""
    said, unsure = read(reply)
    return said is None and (not unsure or number(reply["answer"]) is None and bool(shares(plain(reply["answer"]))))
