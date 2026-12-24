"""What every script here shares: the records, the catalogue's traits, and the matching rule.

The questions, the traits and what is left out all come from shared/catalogue/catalogue.json.
Change the catalogue, run `python research/run_all.py`, and every result follows. Only the tests
(rule.py with against_model.py, unseen_year.py, and ai_asks_us.py) keep the catalogue they were made with.
"""
import json
import os
import re
import sys
import textwrap
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
HERE = Path(__file__).resolve().parent
RAW = ROOT / "data" / "raw"
RESULTS = Path(os.environ.get("RESEARCH_RESULTS", HERE / "results"))
CATALOGUE = Path(os.environ.get("RESEARCH_CATALOGUE", ROOT / "shared" / "catalogue" / "catalogue.json"))
AS_TESTED = HERE / "data" / "catalogue-tested-on-2024-25.json"  # the catalogue of both tests

CHOSEN_ON, TESTED_ON, UNSEEN = "2022/23", "2023/24", "2024/25"
YEARS = {CHOSEN_ON: "2223", TESTED_ON: "2324", UNSEEN: "2425"}
COUNTED = tuple(YEARS)  # the years behind the figures on the page
LAST = COUNTED[-1]  # further checks learn from the years before this one and are tested on it
MINIMUM = 100  # the page starts at the narrowest group with at least this many people
OFFERED = 30  # and never offers a group smaller than this
DRAWS = 2000  # how often whole hospitals are drawn again to see how sure a result is

# The register calls the regions by these names. The site uses the ids.
REGIONS = {
    "North East": "north-east", "North West": "north-west",
    "Yorkshire and The Humber": "yorkshire", "East Midlands": "east-midlands",
    "West Midlands": "west-midlands", "East of England": "east", "London": "london",
    "South East": "south-east", "South West": "south-west",
}


# --- the catalogue ---------------------------------------------------------------------------

@lru_cache
def catalogue():
    return json.loads(CATALOGUE.read_text(encoding="utf-8"))


def questions(kinds=("goal", "overall", "worry")):
    return [q for q in catalogue()["questions"] if q["kind"] in kinds]


def tested_questions(kinds=("goal", "overall", "worry")):
    """The questions as they were when the tests were made. A test that changes afterwards is no test."""
    return [q for q in json.loads(AS_TESTED.read_text(encoding="utf-8"))["questions"] if q["kind"] in kinds]


def question(question_id):
    return next(q for q in catalogue()["questions"] if q["id"] == question_id)


# --- the records -----------------------------------------------------------------------------

def missing_records():
    """The files of data/raw that are not there yet."""
    return [file for joint in ("knee", "hip") for year in COUNTED
            if not (file := RAW / f"{joint}{YEARS[year]}.csv").exists()]


def read_raw(joint, years=COUNTED):
    """These years as published: every row, every column, as text."""
    parts = [pd.read_csv(RAW / f"{joint}{YEARS[year]}.csv", dtype=str, keep_default_na=False).assign(Year=year)
             for year in years]
    # Where the sex of a person is not known, 2024/25 has an X and 2023/24 a 0.
    return pd.concat(parts, ignore_index=True).replace({"Gender": {"X": "0"}})


@lru_cache
def records(joint, years=COUNTED):
    """First-time operations in these years, at every hospital."""
    rows, raw = catalogue()["rows"], read_raw(joint, years)
    return raw[raw[rows["column"]].isin(rows["keep"])].reset_index(drop=True)


@lru_cache
def regions():
    """Desk code to region id. Our results give hospitals by code only: they are about records, not about care."""
    register = json.loads((ROOT / "data" / "hospitals.json").read_text(encoding="utf-8"))
    return {code: REGIONS[hospital["region"]] for code, hospital in register.items()}


def left_out(desks, question):
    """Rows at desks whose answers to this question the catalogue does not use."""
    prefixes = tuple(question["leaveOut"])
    return desks.str.startswith(prefixes) if prefixes else pd.Series(False, index=desks.index)


def answered(question, years=COUNTED):
    """The rows that count for a question, and whether each one is a yes for the headline."""
    rows = records(question["joint"], years)
    rows = rows[rows[question["after"]].isin(question["levels"]) & ~left_out(rows["Provider Code"], question)]
    return rows, rows[question["after"]].isin(question["counted"]).to_numpy()


def before_the_last(rows):
    """Which rows are from the years before the last one."""
    return (rows["Year"] != LAST).to_numpy()


def fingerprint(rows, columns):
    """These columns of a form as one text. Some files write 48.000 or 0.620 where others write 48 or 0.62."""
    return rows[columns].apply(lambda c: c.str.replace(r"(?:(\.\d*[1-9])|\.)0+$", r"\1", regex=True)).agg("|".join, axis=1)


# --- traits ----------------------------------------------------------------------------------

# Traits we could have used and don't. Age is the one people ask about.
EXTRA_TRAITS = {
    "age": {"bins": ["under 60", "60s", "70s", "80 or over", "?"], "column": "Age Band", "map": {
        "under 60": ["20 to 29", "30 to 39", "40 to 49", "50 to 59"], "60s": ["60 to 69"],
        "70s": ["70 to 79"], "80 or over": ["80 to 89", "90 to 120"]}},
    "alone": {"bins": ["yes", "no", "?"], "column": "Pre-Op Q Living Arrangements",
              "map": {"yes": ["2"], "no": ["1", "3", "4"]}},
    "earlier surgery": {"bins": ["yes", "no", "?"], "column": "Pre-Op Q Previous Surgery",
                        "map": {"yes": ["1"], "no": ["2"]}},
}


def trait_bins(trait):
    return (catalogue()["traits"].get(trait) or EXTRA_TRAITS[trait])["bins"]


def trait_codes(rows, trait, question):
    """Each person's bin for a trait, as its position in the trait's list of bins."""
    spec, bins = catalogue()["traits"].get(trait) or EXTRA_TRAITS[trait], trait_bins(trait)
    if trait == "now":
        named = {value: value for value in bins if value != "?"}
        column = rows[question["before"]]
    elif "countOf" in spec:
        ticked = (rows[spec["countOf"]] == spec["equals"]).sum(axis=1).to_numpy()
        return np.minimum(ticked, len(bins) - 1)
    else:
        named = {raw: name for name, raws in spec["map"].items() for raw in raws}
        column = rows[spec["column"]]
    position = {raw: bins.index(name) for raw, name in named.items()}
    return column.map(position).fillna(bins.index("?") if "?" in bins else -1).astype(int).to_numpy()


def not_answered(trait):
    """The code that means 'not answered', or None for a trait that has no such bin."""
    bins = trait_bins(trait)
    return bins.index("?") if "?" in bins else None


# --- the matching rule -----------------------------------------------------------------------

def match(known, outcome, asked, order, minimum=MINIMUM, leave_one_out=False):
    """The product's rule, for many visitors at once.

    `known` and `asked` map each trait to an array of codes: for the people we count and for the
    visitors. A visitor is compared with everyone, then with those who share the first trait, then
    the first two, and so on. A trait the visitor did not answer is passed over and the next still
    counts. The answer is the narrowest group with at least `minimum` people.

    With `leave_one_out` the visitors are the counted people themselves, each left out of their
    own group. Returns the share, the number of traits used and the size of the group.
    """
    outcome = np.asarray(outcome, dtype=float)
    visitors = len(next(iter(asked.values()))) if asked else (len(outcome) if leave_one_out else 0)
    out = 1 if leave_one_out else 0
    own = outcome if leave_one_out else 0.0

    people = np.full(visitors, len(outcome) - out)
    share = (outcome.sum() - own * np.ones(visitors)) / people
    steps = np.zeros(visitors, dtype=int)

    answered_it = np.array([asked[t] != not_answered(t) if not_answered(t) is not None
                            else np.ones(visitors, bool) for t in order]).reshape(len(order), visitors)
    for pattern in np.unique(answered_it, axis=1).T if len(order) else []:
        here = np.flatnonzero((answered_it == pattern[:, None]).all(axis=0))
        key_known, key_asked = np.zeros(len(outcome), int), np.zeros(len(here), int)
        used = 0
        for trait, yes in zip(order, pattern):
            if not yes:
                continue
            size, used = len(trait_bins(trait)), used + 1
            key_known = key_known * size + known[trait]
            key_asked = key_asked * size + asked[trait][here]
            cells = max(key_known.max(initial=0), key_asked.max(initial=0)) + 1
            n = np.bincount(key_known, minlength=cells)[key_asked] - out
            yes_count = np.bincount(key_known, weights=outcome, minlength=cells)[key_asked] - (own[here] if out else 0)
            enough = n >= minimum
            share[here[enough]] = yes_count[enough] / n[enough]
            steps[here[enough]] = used
            people[here[enough]] = n[enough]
    return share, steps, people


def codes(rows, traits, question):
    return {t: trait_codes(rows, t, question) for t in traits}


def pick(coded, mask):
    return {t: c[mask] for t, c in coded.items()}


# --- our example -----------------------------------------------------------------------------

# On the page: a woman with a disability who can't kneel now, and wants to after a new knee.
EXAMPLE = {"now": "0", "disability": "yes", "sex": "woman"}


def like_the_example(rows, question):
    """The people behind our example. The question is the one about kneeling."""
    return np.all([trait_codes(rows, t, question) == trait_bins(t).index(EXAMPLE[t]) for t in question["traits"]], axis=0)


# --- small statistics ------------------------------------------------------------------------

def wilson(yes, people, z=1.959964):
    """95% interval for a share: where it would most likely land with many more people."""
    share = yes / people
    middle = (share + z * z / 2 / people) / (1 + z * z / people)
    half = z * np.sqrt(share * (1 - share) / people + z * z / 4 / people / people) / (1 + z * z / people)
    return middle - half, middle + half


def by_hospital(desks):
    """Hospital number for each row, for resampling whole hospitals."""
    return np.unique(np.asarray(desks), return_inverse=True)[1]


def resample_hospitals(values, hospital, draws=DRAWS, seed=2026):
    """Totals of each column of `values` in resampled sets of hospitals (draws x columns).

    People at one hospital resemble each other, so whole hospitals are drawn, not people.
    """
    totals = np.zeros((hospital.max() + 1, values.shape[1]))
    np.add.at(totals, hospital, values)
    rng = np.random.default_rng(seed)
    weights = rng.multinomial(len(totals), np.full(len(totals), 1 / len(totals)), size=draws)
    return weights @ totals


def interval(draws, digits=1):
    """The middle 95% of resampled values."""
    low, high = np.nanpercentile(draws, [2.5, 97.5])
    return [round(float(low), digits), round(float(high), digits)]


@lru_cache
def workers():
    """One set of helper processes for the whole run, so that each reads the records only once.

    Six at most: each needs about 300 MB, and more would hardly be faster.
    """
    return ProcessPoolExecutor(max_workers=min(6, max(2, (os.cpu_count() or 4) - 2)))


def in_parallel(function, items):
    """function(item) for every item, on several cores, in the order given."""
    return list(workers().map(function, items))


# --- writing results -------------------------------------------------------------------------

class OneLine(dict):
    """A dictionary that is written on one line, to keep a long file of small records short."""


def _plain(value):
    if isinstance(value, dict):
        return type(value)({str(k): _plain(v) for k, v in value.items()})
    if isinstance(value, (list, tuple, np.ndarray)):
        return [_plain(v) for v in value]
    if isinstance(value, (np.floating, float)):
        return None if np.isnan(value) else (int(value) if float(value).is_integer() else float(value))
    if isinstance(value, (np.integer, np.bool_)):
        return value.item()
    return value


def _text(value, indent=""):
    """JSON with one field per line, and short lists or rows kept on one line."""
    one_line = json.dumps(value, ensure_ascii=False)
    if not isinstance(value, (dict, list)) or isinstance(value, OneLine) or not value:
        return one_line
    nested = any(isinstance(v, (dict, list)) for v in (value.values() if isinstance(value, dict) else value))
    if not nested and (len(one_line) < 150 or isinstance(value, list)):
        return one_line
    inner = indent + "  "
    if isinstance(value, dict):
        body = [f"{inner}{json.dumps(k, ensure_ascii=False)}: {_text(v, inner)}" for k, v in value.items()]
        return "{\n" + ",\n".join(body) + f"\n{indent}}}"
    return "[\n" + ",\n".join(inner + _text(v, inner) for v in value) + f"\n{indent}]"


def write_json(path, data):
    """Write a file of data in a form that people can read, too."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(_text(_plain(data)) + "\n", encoding="utf-8", newline="\n")
    return path


def write(name, about, **data):
    """Write one results file. Every file starts with a line that says what it is."""
    return write_json(RESULTS / f"{name}.json", {"about": about, **data})


def write_page(name, text, folder=HERE):
    """Write a page for people next to these scripts or into `folder`, or next to the results if those go somewhere else."""
    path = (folder if RESULTS == HERE / "results" else RESULTS) / name
    path.write_text(even_lines(text) + "\n", encoding="utf-8", newline="\n")
    return path


RESULT_STARTS, RESULT_ENDS = "<!-- From here on, a script writes the result. -->", "<!-- Here the result ends. -->"


def write_result(name, text):
    """Write what came out into a page whose plan was written before, between its two marks. The rest stays as it is."""
    before, rest = (HERE / name).read_text(encoding="utf-8").split(RESULT_STARTS)
    path = (HERE if RESULTS == HERE / "results" else RESULTS) / name
    text = f"{before}{RESULT_STARTS}\n\n{even_lines(text)}\n\n{RESULT_ENDS}{rest.split(RESULT_ENDS)[1]}"
    path.write_text(text, encoding="utf-8", newline="\n")
    return path


def even_lines(text, width=128):
    """Break the lines of paragraphs, lists and quotes evenly, but not inside `code`. Tables, headings and addresses stay as they
    are."""
    lines, in_code = [], False
    for line in text.split("\n"):
        in_code ^= line.startswith("```")
        starts = re.match(r"(- |\d+\. |> |)(?=\S)", line)
        fixed = in_code or not line or line.startswith(("|", "#", "```")) or re.match(r"\[[^]]+\]: ", line)
        if fixed or starts and (starts[1] or not lines or not lines[-1][1]):
            lines.append([line, not fixed])
        else:  # the paragraph or the point goes on
            lines[-1][0] += " " + line.strip()
    broken = []
    for line, breaks in lines:
        if not breaks:
            broken.append(line)
            continue
        together = re.sub(r"`[^`]+`", lambda code: code[0].replace(" ", "\0"), line)
        indent = "> " if line.startswith("> ") else " " * len(re.match(r"- |\d+\. |", line)[0])
        broken += textwrap.wrap(together, width, subsequent_indent=indent, break_long_words=False, break_on_hyphens=False)
    return "\n".join(broken).replace("\0", " ")


def result(name, needed=True):
    """What another script has written before. If it is not there and not needed, None."""
    path = RESULTS / f"{name}.json"
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    if needed:
        sys.exit(f"{path} is not there yet. Run `python research/run_all.py`. It makes everything in the right order.")
    return None


def table(headings, rows):
    """A table for a page."""
    lines = [headings, ["---"] * len(headings), *rows]
    return "\n".join("| " + " | ".join(str(cell) for cell in line) + " |" for line in lines)


def spelled(number):
    """Small numbers as a word, for sentences: six, but 26,129."""
    words = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"]
    return words[number] if number < len(words) else f"{number:,}"


def often(times):
    """Once, twice, three times."""
    return ("once", "twice")[times - 1] if times < 3 else f"{spelled(times)} times"


def points(share, digits=1):
    """A fraction as points out of 100."""
    return round(100 * float(share), digits or None)


def label(question_id, more=""):
    """A question's name for use in a sentence: "Do my own shopping" (hip), or (hip, and something more)."""
    q = question(question_id)
    return f'"{q["name"]}" ({q["joint"]}{f", {more}" if more else ""})'


def more_or_fewer(value, digits=0):
    """6 fewer, or 2.9 more."""
    return f"{abs(value):.{digits}f} {'more' if value > 0 else 'fewer'}"


def listed(items):
    """One, two and three."""
    items = list(items)
    return items[0] if len(items) == 1 else ", ".join(items[:-1]) + " and " + items[-1]
