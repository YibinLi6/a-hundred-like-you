"""Holds every row of "Why 12 and not 30?" against a count of its own.

The page counts a figure again for other people: for women, for each age, for everybody who has one thing in common with the
visitor. compared.mjs lets the page's own code say all of these rows. Here the same groups are counted from NHS England's
files. This program has no code in common with the page or with records.py: it reads the files anew. Two things are the
project's own: which region a hospital is in, and whose answers to a question are left out.

    python research/recount/compared.py                      all forty questions, in less than a minute
    python research/recount/compared.py --without london     the same with a region left out, as when it does not answer
    python research/recount/compared.py --only knee-kneel    only these questions

The columns of the files and the answers that count were typed in from the words of the questionnaires.
"""

import argparse
import collections
import csv
import json
import re
import subprocess
import sys
import tempfile
from fractions import Fraction
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
YEARS, JOINTS = ("2223", "2324", "2425"), ("knee", "hip")
ENOUGH = 100  # the page shows no group with fewer people
CLOSE = 2  # points, and up to here the page calls two figures much the same

# The twelve questions about the joint: ours, and the word in the name of the column. 3 and 4 are the two best answers
OXFORD = {
    "knee": dict(kneel="Kneeling", pain="Pain", night="Night Pain", wash="Washing", transport="Transport", walk="Walking",
                 stand="Standing", limp="Limping", work="Work", giveway="Confidence", shop="Shopping", stairs="Stairs"),
    "hip": dict(pain="Pain", sudden="Sudden Pain", night="Night Pain", wash="Washing", transport="Transport", walk="Walking",
                stand="Standing", limp="Limping", work="Work", socks="Dressing", shop="Shopping", stairs="Stairs"),
}
# The other questions after the operation: the column, the answers that the page counts, and all that are answers
AFTERWARDS = dict(better=("Sucess", "1", "12345"), result=("Satisfaction", "123", "12345"), again=("Further Surgery", "1", "12"),
                  readmitted=("Readmitted", "1", "12"), wound=("Wound", "1", "12"), urine=("Urine", "1", "12"),
                  bleeding=("Bleeding", "1", "12"), allergy=("Allergy", "1", "12"))
ILLNESSES = ["Heart Disease", "High Bp", "Stroke", "Circulation", "Lung Disease", "Diabetes", "Kidney Disease", "Nervous System",
             "Liver Disease", "Cancer", "Depression"]
FACTS = ["now", "disability", "sex", "anxious", "long", "conditions", "age"]
# Whose answers to a question the project leaves out, because something went wrong when they were recorded. That is its
# decision and not a count, so it is taken from there: the beginning of a hospital's code
LEFT_OUT = {
    "knee-giveway": ["NVC", "RCB"],
    **{f"hip-{one}": ["NVC"] for one in ("sudden", "night", "stand", "limp", "work")},
    **{f"{joint}-better": ["NT3", "NT4", "RRJ"] for joint in JOINTS},
    **{f"{joint}-{one}": ["NT3", "NT4"] for joint in JOINTS for one in ("wound", "urine", "bleeding")},
    **{f"{joint}-allergy": ["NT3", "NT4", "RGR"] for joint in JOINTS},
}
REGION_OF = {desk["code"]: desk["region"] for desk in json.loads((ROOT / "data" / "desks.json").read_text(encoding="utf-8"))}


def region(provider):
    """Where a hospital is. A site's code begins with that of its trust."""
    return next(REGION_OF[provider[:size]] for size in range(len(provider), 1, -1) if provider[:size] in REGION_OF)


def age(band):
    years = re.match(r"\d+", band)  # "70 to 79", or a star where the file doesn't tell it
    if not years:
        return None
    years = int(years.group())
    return "under 60" if years < 60 else "60 to 69" if years < 70 else "70 to 79" if years < 80 else "80 or over"


def about(row):
    """What somebody said about themselves before the operation. Whatever they left open is None."""
    illnesses = sum(row[one] == "1" for one in ILLNESSES)
    return {
        "disability": {"1": "yes", "2": "no"}.get(row["Pre-Op Q Disability"]), "sex": {"1": "man", "2": "woman"}.get(row["Gender"]),
        "anxious": {"1": "no", "2": "yes", "3": "yes"}.get(row["Pre-Op Q Anxiety"]),
        "long": {"1": "no", "2": "no", "3": "yes", "4": "yes"}.get(row["Pre-Op Q Symptom Period"]),
        "conditions": "2+" if illnesses > 1 else str(illnesses), "age": age(row["Age Band"]),
    }


def answers(row, joint):
    """What somebody said afterwards: (question, answer, the ones that count, all there are, how it was before)"""
    side = f"{joint.capitalize()} Replacement"
    for goal, item in OXFORD[joint].items():
        yield f"{joint}-{goal}", row[f"{side} Post-Op Q {item}"], "34", "01234", row[f"{side} Pre-Op Q {item}"]
    for goal, (item, good, valid) in AFTERWARDS.items():
        yield f"{joint}-{goal}", row[f"Post-Op Q {item}"], good, valid, ""


def operations(without):
    """Every first operation in the six files: (joint, row). A region can be left out."""
    for joint in JOINTS:
        for year in YEARS:
            with open(ROOT / "data" / "raw" / f"{joint}{year}.csv", encoding="utf-8-sig", newline="") as file:
                for row in csv.DictReader(file):
                    if row["Revision Flag"] == "0" and region(row["Provider Code"]) != without:
                        yield joint, row


def read(without):
    """{ question: { what they said: [people, how many of them could] } }"""
    tables = collections.defaultdict(lambda: collections.defaultdict(lambda: [0, 0]))
    for joint, row in operations(without):
        told = about(row)
        for name, after, good, valid, before in answers(row, joint):
            if not after or after not in valid or row["Provider Code"].startswith(tuple(LEFT_OUT.get(name, ["-"]))):
                continue  # not answered, or not used
            told["now"] = before if before and before in "01234" else None
            group = tables[name][tuple(told[fact] for fact in FACTS)]
            group[0] += 1
            group[1] += after in good
    return tables


def figure(can, people):
    """Of 100, a half upwards. Under 1 it is 0 and over 99 it is 100. In fractions, so that nothing is lost on the way"""
    share = Fraction(100 * can, people)
    return 0 if share < 1 else 100 if share > 99 else int(share + Fraction(1, 2))


class Recount:
    def __init__(self, tables):
        self.tables, self.known, self.different = tables, {}, []

    def count(self, name, match):
        """[people, how many could, the figure], or three times None for fewer than 100 people, as the page has it"""
        key = name, tuple(sorted(match.items()))
        if key not in self.known:
            wanted = [(FACTS.index(fact), value) for fact, value in match.items()]
            some = [cell for told, cell in self.tables[name].items() if all(told[place] == value for place, value in wanted)]
            people, can = (sum(cell[i] for cell in some) for i in (0, 1))
            self.known[key] = [people, can, figure(can, people)] if people >= ENOUGH else [None, None, None]
        return self.known[key]

    def hold(self, name, match, says):
        """Notes a group for which the page says something else."""
        mine = self.count(name, match)
        if mine != says:
            self.different.append({"question": name, "who": match, "the page": says, "counted": mine})


def says_so(text, people, shown):
    """Whether the guide's sentence about a group has its figure, or that there are too few."""
    if people is None:
        return text.startswith("Fewer than 100 ")
    words = {0: "fewer than 1", 100: "more than 99"}.get(shown, str(shown))
    return re.match(rf"Of 100 .*?, {words} ", text) is not None


def is_staircase(figures):
    """Whether each figure goes on in the direction from everyone to the visitor, or stays."""
    way = 1 if figures[-1] > figures[0] else -1
    return all((b - a) * way >= 0 for a, b in zip(figures, figures[1:]))


def by_size(figures):
    """The rows between everyone and the visitor in the order in which they stood at first."""
    first, *between, last = figures
    return [first, *sorted(between, reverse=last < first), last]


def largest(figures):
    """How far the two rows go that go farthest from everyone towards the visitor. None if one goes even farther the other
    way, or if the two are equal: then the page never spoke of one largest difference."""
    first, *between, last = figures
    one, two, *_ = apart = sorted(((figure - first) * (1 if last > first else -1) for figure in between), reverse=True)
    return None if one == two or -apart[-1] > one else (one, two)


parser = argparse.ArgumentParser()
parser.add_argument("--without")
parser.add_argument("--only")
asked = parser.parse_args()
with tempfile.TemporaryDirectory() as folder:
    told = Path(folder) / "rows.json"
    options = [part for name, value in vars(asked).items() if value for part in (f"--{name}", value)]
    subprocess.run(["node", str(HERE / "compared.mjs"), str(told), *options], check=True, cwd=ROOT, stdout=subprocess.DEVNULL)
    page = json.loads(told.read_text(encoding="utf-8"))

mine = Recount(read(asked.without))
for name, match, people, can, shown, _ in page["rows"]:
    mine.hold(name, match, [people, can, shown])
rows, groups = sum(row[-1] for row in page["rows"]), len(mine.known)
in_rows = len(mine.different)
silent = [text for _, _, people, _, shown, text in page["several"] if not says_so(text, people, shown)]
for name, match, people, can, shown, _ in page["several"]:
    mine.hold(name, match, [people, can, shown])
# Rows between everyone and the visitor, where the two are more than two points apart
ladders = [figures for _, _, figures in page["ladders"] if len(figures) > 3 and abs(figures[-1] - figures[0]) > CLOSE]
farthest = list(filter(None, map(largest, ladders)))
found = {
    "rows of the page": rows,
    "different groups in them": groups,
    "rows that differ": in_rows,
    "groups with several things in common": len(page["several"]),
    "of them with fewer than 100 people": sum(one[2] is None for one in page["several"]),
    "groups that differ": len(mine.different) - in_rows,
    "sentences with another figure": len(silent),
    "comparisons with several rows in between": len(ladders),
    "that run like a staircase, sorted by size": sum(is_staircase(by_size(one)) for one in ladders),
    "that run like a staircase, as the page has them": sum(map(is_staircase, ladders)),
    "with one largest difference": len(farthest),
    "with another one at most two points behind it": sum(two > CLOSE and one - two <= CLOSE for one, two in farthest),
}
for what, many in found.items():
    print(f"{many:>7,}  {what}")
for one in mine.different[:20]:
    print("  ", json.dumps(one))
if not options:
    text = json.dumps({**found, "different": mine.different}, indent=1)
    (HERE / "results" / "compared.json").write_text(text + "\n", encoding="utf-8", newline="\n")
sys.exit("The page says something else." if mine.different or silent else 0)
