"""Rows, operations and people: what is counted, what is left out, and what may be counted twice."""

import csv
import json
from collections import defaultdict

import numpy as np

from records import EQ5D, GOALS, JOINTS, NONE, OXFORD, RAW, YEARS, Question, people, save

out = {}
rows = {joint: len(people(joint, first_only=False)["code"]) for joint in JOINTS}
first = {joint: len(people(joint)["code"]) for joint in JOINTS}
out["rows in the files"] = rows | {"both": sum(rows.values())}
out["first operations"] = first | {"both": sum(first.values())}
out["repeat operations, not counted"] = sum(rows.values()) - sum(first.values())
flags = np.concatenate([people(joint, first_only=False)["revision"] for joint in JOINTS])
out["what the column for repeat operations holds"] = {str(int(flag)): int((flags == flag).sum()) for flag in np.unique(flags)}

# Did everybody in the files send the second form?
out["first operations without any answer on the second form"] = {}
out["first operations that left out something about the joint afterwards"] = {}
for joint in JOINTS:
    p = people(joint)
    items = np.array([p["after " + item] for item in OXFORD[joint]])
    rest = np.array([p["after " + item] for item in EQ5D + ["Satisfaction", "Sucess", "Disability", "Assisted", "Wound", "Readmitted"]])
    out["first operations without any answer on the second form"][joint] = int(((items == NONE).all(0) & (rest == NONE).all(0)).sum())
    out["first operations that left out something about the joint afterwards"][joint] = int((items == NONE).any(0).sum())

def plain(value):
    """0.5160000 in one year's file is 0.516 in another's."""
    try:
        return float(value)
    except ValueError:
        return value


# The same row in the files of two years, or twice in one. Compared is everything that a patient or a hospital wrote. NHS
# England works out its predicted scores anew each year, and hides age and sex year by year, so these columns don't count.
# Only rows that say enough to be recognised: all twelve answers before and after, and both points on the health scale
seen, shown = defaultdict(list), defaultdict(int)
for joint in JOINTS:
    for year in YEARS:
        with open(RAW / f"{joint}{year}.csv", encoding="utf-8-sig", newline="") as handle:
            for row in csv.DictReader(handle):
                side = f"{joint.capitalize()} Replacement "
                if row["Gender"] != "*":
                    shown[year, joint, row["Provider Code"], row["Age Band"], row["Gender"]] += 1
                key = tuple(plain(value) for name, value in row.items() if name not in ("Year", "Age Band", "Gender") and "Predicted" not in name)
                told = [row[f"{side}{when}-Op Q {item}"] for when in ("Pre", "Post") for item in OXFORD[joint]]
                scale = [row[f"{when}-Op Q EQ VAS"] for when in ("Pre", "Post")]
                if "9" not in told and "" not in told and "999" not in scale:
                    seen[joint, key].append((year, row["Provider Code"], row["Revision Flag"]))
twice = {key: where for key, where in seen.items() if len(where) > 1}
across = [where for where in twice.values() if len({year for year, _, _ in where}) > 1]
within = [where for where in twice.values() if len({year for year, _, _ in where}) == 1]
out["the same row in two years"] = {"first operations": sum(where[0][2] == "0" for where in across), "repeat operations": sum(where[0][2] != "0" for where in across)}
codes = defaultdict(int)
for where in within:
    codes[where[0][1]] += len(where) - 1
out["the same row twice in one year"] = {"rows too many": sum(codes.values()), "at": dict(sorted(codes.items(), key=lambda item: -item[1])[:5])}

# Whose age and sex are blanked out: people who are so few of their age band and sex at a hospital. How few are still shown?
# First and repeat operations count together there: apart, there would be groups of one to five in sight
sizes = np.array(sorted(shown.values()))
out["the smallest groups of one age band and sex at a hospital that are still shown, by people"] = {
    str(size): int((sizes == size).sum()) for size in range(1, 9)}

# Who drops out of a figure, and why: kneeling
q = Question("knee-kneel")
out["knee-kneel"] = {"first operations": len(q.answer), "gave no answer afterwards": int((q.answer == NONE).sum()), "counted": int(q.used.sum()),
                     "no answer before": int((q.used & (q.now == NONE)).sum()), "sex blanked out": int((q.used & (q.about("sex") == NONE)).sum()),
                     "disability left out": int((q.used & (q.about("disability") == NONE)).sum())}
like = q.like(now=0, disability=1)
out["could not kneel, with a disability"] = {}
for title, sex in (("women", 2), ("men", 1), ("sex blanked out", NONE)):
    n, can, _ = q.count(like & (q.about("sex") == sex))
    out["could not kneel, with a disability"][title] = {"people": n, "of 100": 100 * can / n}
n, can, _ = q.count(q.used & ~q.like(now=0, disability=1, sex=2))
out["everyone but the example's own group"] = {"people": n, "of 100": 100 * can / n}

# How many answers are missing, goal by goal
out["no answer afterwards, of 100"] = {name: 100 * float((Question(name).answer == NONE).mean()) for name in GOALS}

save("rows", out)

if __name__ == "__main__":
    print(json.dumps(out, indent=1, default=lambda x: x.item()))
