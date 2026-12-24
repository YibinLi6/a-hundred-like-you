"""The six files of NHS England, read a second time.

Nothing in this folder uses the project's own code. What a column means comes from the questionnaires that the files
hold (Oxford Knee Score, Oxford Hip Score, EQ-5D-3L and the NHS's own questions) and from NHS England's names for the
columns. `codes.py` then proves the reading on the files themselves.
"""

import csv
import json
import math
import re
from functools import lru_cache
from itertools import product
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
RAW = ROOT / "data" / "raw"
RESULTS = HERE / "results"
YEARS = ["2223", "2324", "2425"]
JOINTS = ["knee", "hip"]

# The twelve questions of each Oxford score, by the last words of their column. 0 is the worst answer, 4 the best.
OXFORD = {
    "knee": ["Pain", "Night Pain", "Washing", "Transport", "Walking", "Standing", "Limping", "Kneeling", "Work",
             "Confidence", "Shopping", "Stairs"],
    "hip": ["Pain", "Sudden Pain", "Night Pain", "Washing", "Transport", "Dressing", "Shopping", "Walking", "Limping",
            "Stairs", "Standing", "Work"],
}

# EQ-5D-3L. 1 is no problem, 3 is the worst.
EQ5D = ["Mobility", "Self-Care", "Activity", "Discomfort", "Anxiety"]

# A doctor's diagnoses. Only a tick is recorded (1). 9 is both "no" and "left out".
CONDITIONS = ["Heart Disease", "High Bp", "Stroke", "Circulation", "Lung Disease", "Diabetes", "Kidney Disease",
              "Nervous System", "Liver Disease", "Cancer", "Depression"]

# 9 is no answer, * is blanked out by NHS England, X and 0 for the sex are "not known".
NONE = -1


def _codes(values, sex=False):
    missing = {"9", "*", "", "X"} | ({"0"} if sex else set())
    return np.array([NONE if v in missing else int(v) for v in values], dtype=np.int8)


def _numbers(values, missing=()):
    return np.array([np.nan if v == "" or v in missing else float(v) for v in values])


@lru_cache(maxsize=None)
def people(joint, first_only=True):
    """The columns of one joint, all three years. `first_only`: Revision Flag 0, this joint was replaced for the first
    time. Answers are whole numbers, -1 where there is none."""
    columns = {}
    for year in YEARS:
        with open(RAW / f"{joint}{year}.csv", encoding="utf-8-sig", newline="") as handle:
            reader = csv.reader(handle)
            names = next(reader)
            rows = list(reader)
        for name, values in zip(names, zip(*rows)):
            columns.setdefault(name, []).extend(values)
        columns.setdefault("file", []).extend([year] * len(rows))
    side = joint.capitalize() + " Replacement "
    out = {"file": np.array(columns["file"]), "code": np.array(columns["Provider Code"]),
           "age": np.array(columns["Age Band"]), "sex": _codes(columns["Gender"], sex=True),
           "sex as written": np.array(columns["Gender"]), "revision": _codes(columns["Revision Flag"])}
    for item in OXFORD[joint] + ["Score"]:
        read = _numbers if item == "Score" else _codes
        out["before " + item] = read(columns[side + "Pre-Op Q " + item])
        out["after " + item] = read(columns[side + "Post-Op Q " + item])
    for when, prefix in (("before ", "Pre-Op Q "), ("after ", "Post-Op Q ")):
        for item in EQ5D + ["Disability", "Living Arrangements", "Assisted"]:
            out[when + item] = _codes(columns[prefix + item])
        out[when + "Index"] = _numbers(columns[prefix + "EQ5D Index"])
        out[when + "VAS"] = _numbers(columns[prefix + "EQ VAS"], missing=("999",))
    for item in ("Symptom Period", "Previous Surgery"):
        out["before " + item] = _codes(columns["Pre-Op Q " + item])
    for item in ("Satisfaction", "Sucess", "Allergy", "Bleeding", "Wound", "Urine", "Further Surgery", "Readmitted"):
        out["after " + item] = _codes(columns["Post-Op Q " + item])
    for item in CONDITIONS + ["Arthritis"]:
        out[item] = _codes(columns[item])
    # The whole row as it stands in the file, to find rows that are there twice.
    if first_only:
        keep = out["revision"] == 0
        out = {name: column[keep] for name, column in out.items()}
    return out


# What the page asks people about themselves, put into the page's groups. -1: no answer.

def about(p, trait):
    if trait == "disability":  # 1 yes, 2 no
        return p["before Disability"]
    if trait == "anxious":  # 1 not anxious or low, 2 moderately, 3 extremely. Here: 1 yes, 2 no
        return np.select([p["before Anxiety"] >= 2, p["before Anxiety"] == 1], [1, 2], NONE)
    if trait == "sex":  # 1 man, 2 woman
        return p["sex"]
    if trait == "conditions":  # 0, 1, or 2 for two and more
        return np.minimum(sum((p[name] == 1).astype(int) for name in CONDITIONS), 2)
    if trait == "long":  # 1 under a year, 2 one to five years, 3 six to ten, 4 more than ten. Here: 1 yes, 2 no
        return np.select([p["before Symptom Period"] >= 3, p["before Symptom Period"] >= 1], [1, 2], NONE)
    raise KeyError(trait)


# The 40 questions, typed in from docs/ARCHITECTURE.md and the wording in the catalogue, not loaded from it.
# `compare.py` holds this list against the catalogue. Each: column, the order in which the page matches, and the
# hospitals whose answers the documents say they leave out.
GOALS = {
    "knee-kneel": ("Kneeling", ["now", "disability", "sex"], []),
    "knee-pain": ("Pain", ["anxious", "now", "conditions"], []),
    "knee-night": ("Night Pain", ["now", "disability"], []),
    "knee-wash": ("Washing", ["now", "disability", "anxious"], []),
    "knee-transport": ("Transport", ["now", "disability", "anxious"], []),
    "knee-walk": ("Walking", ["now", "disability", "anxious"], []),
    "knee-stand": ("Standing", ["now", "disability", "anxious"], []),
    "knee-limp": ("Limping", ["now", "disability", "anxious"], []),
    "knee-work": ("Work", ["now", "disability", "anxious"], []),
    "knee-giveway": ("Confidence", ["now", "anxious", "disability"], ["NVC", "RCB"]),
    "knee-shop": ("Shopping", ["now", "disability", "anxious"], []),
    "knee-stairs": ("Stairs", ["now", "disability", "conditions"], []),
    "hip-pain": ("Pain", ["now", "anxious", "disability"], []),
    "hip-sudden": ("Sudden Pain", ["now", "disability", "long"], ["NVC"]),
    "hip-night": ("Night Pain", ["now", "disability", "anxious"], ["NVC"]),
    "hip-wash": ("Washing", ["now", "disability", "anxious"], []),
    "hip-transport": ("Transport", ["now", "disability", "anxious"], []),
    "hip-walk": ("Walking", ["now", "disability", "conditions"], []),
    "hip-stand": ("Standing", ["now", "disability", "anxious"], ["NVC"]),
    "hip-limp": ("Limping", ["disability", "anxious", "conditions"], ["NVC"]),
    "hip-work": ("Work", ["now", "disability", "anxious"], ["NVC"]),
    "hip-socks": ("Dressing", ["now", "disability", "conditions"], []),
    "hip-shop": ("Shopping", ["now", "disability", "conditions"], []),
    "hip-stairs": ("Stairs", ["now", "disability", "conditions"], []),
}
OTHERS = {  # column, how many answers there are, the ones that count, left out, and the matching for each joint
    "better": ("Sucess", 5, [1], ["NT3", "NT4", "RRJ"], {"knee": ["anxious", "conditions"], "hip": ["conditions"]}),
    "result": ("Satisfaction", 5, [1, 2, 3], [], {"knee": ["anxious", "conditions"], "hip": ["anxious"]}),
    "again": ("Further Surgery", 2, [1], [], {"knee": [], "hip": []}),
    "readmitted": ("Readmitted", 2, [1], [], {"knee": [], "hip": ["disability"]}),
    "wound": ("Wound", 2, [1], ["NT3", "NT4"], {"knee": [], "hip": []}),
    "urine": ("Urine", 2, [1], ["NT3", "NT4"], {"knee": ["sex"], "hip": []}),
    "bleeding": ("Bleeding", 2, [1], ["NT3", "NT4"], {"knee": [], "hip": []}),
    "allergy": ("Allergy", 2, [1], ["NT3", "NT4", "RGR"], {"knee": ["sex"], "hip": ["sex"]}),
}
QUESTIONS = list(GOALS) + [f"{joint}-{short}" for joint in JOINTS for short in OTHERS]


class Question:
    """One question, and the people whose answer to it is counted."""

    def __init__(self, name):
        self.id = name
        self.joint, short = name.split("-")
        p = self.people = people(self.joint)
        if name in GOALS:
            item, self.traits, self.leave_out = GOALS[name]
            self.levels, self.counted, self.now = [0, 1, 2, 3, 4], [3, 4], p["before " + item]
        else:
            item, how_many, self.counted, self.leave_out, traits = OTHERS[short]
            self.levels, self.traits, self.now = list(range(1, how_many + 1)), traits[self.joint], None
        self.answer = p["after " + item]
        left_out = np.zeros(len(self.answer), dtype=bool)
        for code in self.leave_out:
            left_out |= np.char.startswith(p["code"], code)
        self.used = (self.answer != NONE) & ~left_out
        self.can = np.isin(self.answer, self.counted)

    def about(self, trait):
        return self.now if trait == "now" else about(self.people, trait)

    def like(self, **match):
        """The people the page would count. `match` holds the taps: now=0, disability=1, sex=2, ..."""
        group = self.used.copy()
        for trait, value in match.items():
            group &= self.about(trait) == value
        return group

    def count(self, group):
        """How many people, how many of them could, and how many gave each answer."""
        return int(group.sum()), int((group & self.can).sum()), [int((group & (self.answer == a)).sum()) for a in self.levels]


def told(q, given, learned_from, traits=None, enough=100):
    """The figure the page would show somebody, counted from `learned_from`. `given` holds their answers to the
    question's traits, -1 where they skipped one. It asks for one answer after the other, passes over the skipped ones,
    and stops at the last group that still has `enough` people. Returns the share, the people, and the answers used."""
    base = q.used & learned_from
    group, used = base, 0
    for trait, value in zip(traits or q.traits, given):
        if value == NONE:
            continue
        narrower = group & (q.about(trait) == value)
        if narrower.sum() < enough:
            break
        group, used = narrower, used + 1
    n = int(group.sum())
    return float((group & q.can).sum() / n), n, used


def told_everyone(q, who, learned_from, traits=None, enough=100):
    """The same for every person in `who`, in one go: the share each would be shown."""
    traits = traits or q.traits
    given = np.array([q.about(trait) for trait in traits])[:, who]
    kinds, kind = np.unique(given, axis=1, return_inverse=True)
    shares = np.array([told(q, kinds[:, k], learned_from, traits, enough)[0] for k in range(kinds.shape[1])])
    return shares[kind.reshape(-1)]


def page_groups(q, learn):
    """Every different figure that the page can show for this question, with the people who are shown it: the answers
    it used, and the positions of these people. `learn` marks the people it is counted from."""
    place = np.flatnonzero(q.used)
    if not q.traits:
        return {(): place}
    given = np.array([q.about(trait) for trait in q.traits])[:, q.used]
    kinds, kind = np.unique(given, axis=1, return_inverse=True)
    kind = kind.reshape(-1)
    groups = {}
    for k in range(kinds.shape[1]):
        steps = [(t, v) for t, v in zip(q.traits, kinds[:, k]) if v != NONE]
        _, _, used = told(q, kinds[:, k], learn)
        groups.setdefault(tuple(steps[:used]), []).append(place[kind == k])
    return {key: np.concatenate(who) for key, who in groups.items()}


# The names that the catalogue gives to the answers. "any" is somebody who skipped the question.
ANSWERS = {"now": {answer: str(answer) for answer in range(5)}, "sex": {2: "woman", 1: "man"}, "conditions": {0: "0", 1: "1", 2: "2+"},
           **{trait: {1: "yes", 2: "no"} for trait in ("disability", "anxious", "long")}}


def groups_by_name(q):
    """Each group a visitor can land in, whatever they tap or skip, as (name, who is in it), such as "0 yes woman"."""
    for tapped in product(*({**ANSWERS[trait], NONE: "any"}.items() for trait in q.traits)):
        match = {trait: value for trait, (value, _) in zip(q.traits, tapped) if value != NONE}
        yield " ".join(name for _, name in tapped) or "any", q.like(**match)


def wilson(hits, n, z=1.959963984540054):
    """The 95% range of Wilson (1927) for a share."""
    p, spread = hits / n, z * z / n
    middle = (p + spread / 2) / (1 + spread)
    half = z / (1 + spread) * np.sqrt(p * (1 - p) / n + spread / (4 * n))
    return middle - half, middle + half


def give_or_take(hits, n):
    """The range that stands beside a figure on the page: Wilson's, one and a half points wider on each side, rounded
    outward. range_rule.py is where the one and a half comes from."""
    low, high = wilson(hits, n)
    return max(0, math.floor(100 * low - 1.5 + 1e-9)), min(100, math.ceil(100 * high + 1.5 - 1e-9))


def of100(share):
    """To the nearest whole person, a half upwards. Python's own round() takes a half to the even number."""
    return math.floor(100 * share + 0.5)


def save(name, data, short=False):
    """Writes results/<name>.json. `short`: lists of numbers stand in one line."""
    RESULTS.mkdir(exist_ok=True)
    text = json.dumps(data, indent=1, ensure_ascii=False, default=lambda number: number.item())
    if short:
        for inside in (r"[^\[\]{}]", r"(?:\[[^\[\]{}]*\]|[^\[\]{}])"):  # first the innermost, then the lists of those
            text = re.sub(rf"\[\s+({inside}*?)\s+\]", lambda found: "[" + re.sub(r",\s+", ", ", found.group(1)) + "]", text)
    (RESULTS / f"{name}.json").write_text(text + "\n", encoding="utf-8")
