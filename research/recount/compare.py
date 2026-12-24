"""Holds the recount against everything the project publishes, not only the figures in figures.py.

1. Does the catalogue say what records.py was typed from: columns, good answers, order of matching, hospitals left out?
2. Is every number in shared/catalogue/facts.json that comes from the records the same as here?
3. Is every row of the two tables in research/README.md the same as here?
It opens the project's own results, and counts nothing with the project's code. Run range_rule.py and missing.py first: what
they found is held against the project's own numbers, too.
"""

import json
import re

import numpy as np

from records import (CONDITIONS, GOALS, JOINTS, NONE, QUESTIONS, RESULTS, ROOT, YEARS, Question, give_or_take, of100, people,
                     save, told_everyone)

catalogue = json.loads((ROOT / "shared/catalogue/catalogue.json").read_text(encoding="utf-8"))
facts = json.loads((ROOT / "shared/catalogue/facts.json").read_text(encoding="utf-8"))
facts = facts.get("facts", facts)
readme = (ROOT / "research/README.md").read_text(encoding="utf-8")
out = {"catalogue": [], "facts": [], "research/README.md": []}
looked = {"catalogue": 0, "facts": 0, "research/README.md": 0}


def hold(where, what, says, counted):
    looked[where] += 1
    if says != counted:
        out[where].append({"what": what, "says": says, "counted": counted})


held = set()


def fact(name, counted):
    """One line of facts.json, if it is there."""
    if name in facts:
        held.add(name)
        hold("facts", name, facts[name]["value"], counted)


def house(share):
    """How the page rounds: under 1 of 100 it says "fewer than 1", over 99 "more than 99". The facts hold 0 and 100 there."""
    return 0 if share < 0.01 else 100 if share > 0.99 else of100(share)


def adds_up(parts, first=None):
    """Three shares of the same people that stand in one sentence make 100 together: whoever lost most by rounding down
    gets the one that is missing. `first` is the headline, if it is rounded for itself: then only the others give way."""
    exact = [100 * part / sum(parts) for part in parts]
    whole = [int(np.floor(share)) for share in exact]
    if first is not None:
        whole[0], exact[0] = first, first
    for place in sorted(range(len(parts)), key=lambda i: whole[i] - exact[i])[:100 - sum(whole)]:
        whole[place] += 1
    return whole


# 1. The catalogue
listed = {q["id"]: q for q in catalogue["questions"]}
hold("catalogue", "the questions", sorted(listed), sorted(QUESTIONS))
hold("catalogue", "conditions", catalogue["traits"]["conditions"]["countOf"], CONDITIONS)
for name in QUESTIONS:
    q, theirs = Question(name), listed[name]
    side = q.joint.capitalize() + " Replacement "
    item = GOALS[name][0] if name in GOALS else None
    hold("catalogue", f"{name}: order of matching", theirs["traits"], q.traits)
    hold("catalogue", f"{name}: answers that count", sorted(map(int, theirs["counted"])), sorted(q.counted))
    hold("catalogue", f"{name}: hospitals left out", sorted(theirs["leaveOut"]), sorted(q.leave_out))
    if item:
        hold("catalogue", f"{name}: column after", theirs["after"], side + "Post-Op Q " + item)
        hold("catalogue", f"{name}: column before", theirs["before"], side + "Pre-Op Q " + item)

# 2. The facts, and 3. the tables of the README
tables = {}
for line in readme.splitlines():
    cells = [c.strip() for c in line.strip("|").split("|")]
    if len(cells) == 7 and re.fullmatch(r"\d+", cells[1]):
        tables.setdefault(cells[0], []).append(cells)
order = {"knee": 0, "hip": 0}
seen = {}
for name in QUESTIONS:
    q = Question(name)
    n, can, levels = q.count(q.used)
    for ending, counted in (("people", n), ("can", can), ("everyone", house(can / n))):
        fact(f"{name}-{ending}", counted)
    # "41 more could, but with more difficulty. 29 could not." Which answers these are is typed in from the sentences
    short = name.split("-")[1]
    middle = [1, 2] if short in ("kneel", "wash", "transport", "shop", "stairs", "socks") else [4] if short == "result" else [2]
    if f"{name}-next" in facts:
        after = sum(levels[q.levels.index(level)] for level in middle)
        _, following, rest = adds_up([can, after, n - can - after], first=of100(can / n))
        fact(f"{name}-next", 0 if after < n / 100 else following)
        fact(f"{name}-last", 0 if n - can - after < n / 100 else rest)
    if name not in GOALS:
        continue
    known = q.used & (q.now != NONE)
    fact(f"{name}-before", house((known & np.isin(q.now, [3, 4])).sum() / known.sum()))  # hip-limp has none
    title = listed[name]["name"]
    # The knee table comes first, so a name that both have is the knee's the first time
    rows = tables[title]
    row = rows[0] if len(rows) == 1 or q.joint == "knee" else rows[1]
    shown = 100 * told_everyone(q, q.used, np.ones(len(q.used), dtype=bool))
    low, high = np.quantile(shown, [0.05, 0.95])
    hold("research/README.md", f"{name}: everyone", int(row[1]), of100(can / n))
    hold("research/README.md", f"{name}: nine in ten are shown", row[2], f"{of100(low / 100)} to {of100(high / 100)}")
    hold("research/README.md", f"{name}: better than before", int(row[3]), of100((known & (q.answer > q.now)).sum() / known.sum()))
    seen[name] = {"everyone": 100 * can / n, "nine in ten": [low, high], "better": 100 * (known & (q.answer > q.now)).sum() / known.sum()}

# 4. The other numbers of facts.json that come from the records: hospitals and their sizes, blanked out, ages, pain, the
# example, the years. What lies in which region is the project's own list, so the regions are left out
both = {joint: people(joint) for joint in JOINTS}
fact("operations", sum(len(p["code"]) for p in both.values()))
for joint, p in both.items():
    fact(f"operations-{joint}", len(p["code"]))
    for year in YEARS:
        fact(f"operations-{joint}-20{year[:2]}-{year[2:]}", int((p["file"] == year).sum()))
    # Fewer than 30 is also none at all: some hospitals are only in the files for the other joint
    hospitals = np.unique(np.concatenate([other["code"] for other in both.values()]))
    fact(f"desks-under-30-{joint}", len(hospitals) - int((np.unique(p["code"], return_counts=True)[1] >= 30).sum()))
    aged = p["age"][p["age"] != "*"]
    old = np.array([int(re.match(r"\d+", band).group()) for band in aged])
    young, middle_aged, oldest = adds_up([int((old < 60).sum()), int(((old >= 60) & (old < 80)).sum()), int((old >= 80).sum())])
    for title, share in (("under-60", young), ("60-to-79", middle_aged), ("80-or-over", oldest)):
        fact(f"aged-{title}-{joint}", share)
    pain = Question(f"{joint}-pain")
    known = pain.used & (pain.now != NONE)
    less, same, more = (int((known & test).sum()) for test in (pain.answer > pain.now, pain.answer == pain.now, pain.answer < pain.now))
    fact(f"{joint}-pain-both", int(known.sum()))
    for title, share in zip(("less", "same", "more"), adds_up([less, same, more])):
        fact(f"{joint}-pain-{title}", share)
codes, blank = (np.concatenate([p[column] for p in both.values()]) for column in ("code", "sex as written"))
blank = blank == "*"
_, place, size = np.unique(codes, return_inverse=True, return_counts=True)
hidden = np.bincount(place, weights=blank)
fact("desks", len(size))
fact("desk-median", int(np.floor(np.median(size) + 0.5)))
fact("desk-smallest", int(size.min()))
fact("desk-largest", int(size.max()))
fact("blanked", int(blank.sum()))
fact("blanked-share", of100(blank.mean()))
fact("blanked-half", int((hidden > size / 2).sum()))
fact("blanked-everybody", int((hidden == size).sum()))
for title, low, high in (("under-30", 1, 29), ("30-to-99", 30, 99), ("100-to-299", 100, 299), ("300-to-999", 300, 999), ("1000-or-more", 1000, 10 ** 9)):
    here = (size >= low) & (size <= high)
    fact(f"desks-{title}", int(here.sum()))
    fact(f"blanked-{title}", of100(hidden[here].sum() / size[here].sum()))
kneel = Question("knee-kneel")
example = kneel.like(now=0, disability=1, sex=2)
n, can, levels = kneel.count(example)
fact("example", house(can / n))
fact("example-next", adds_up([can, levels[1] + levels[2], levels[0]])[1])
fact("example-last", adds_up([can, levels[1] + levels[2], levels[0]])[2])
fact("example-easier", of100((example & (kneel.answer > kneel.now)).sum() / n))
fact("example-can", can)
fact("example-people", n)
low, high = give_or_take(can, n)
fact("example-low", low)
fact("example-high", high)
fact("example-could-not-kneel", int(kneel.like(now=0).sum()))
fact("example-with-disability", int(kneel.like(now=0, disability=1).sum()))
bands = np.array([int(re.match(r"\d+", band).group()) if band != "*" else NONE for band in kneel.people["age"]])
for title, test in (("under-60", (bands >= 0) & (bands < 60)), ("60-to-79", (bands >= 60) & (bands < 80)), ("80-or-over", bands >= 80)):
    n, can, _ = kneel.count(example & test)
    fact(f"example-{title}", of100(can / n))
for name in ("knee-kneel", "knee-pain"):
    q = Question(name)
    for number, year in enumerate(YEARS, 1):
        n, can, _ = q.count(q.used & (q.people["file"] == year))
        fact(f"{name}-year-{number}", of100(can / n))
rule = json.loads((RESULTS / "range_rule.json").read_text(encoding="utf-8"))["now, and with the rule"]["tried: 2024/25 told from both years before"]
fact("range-held", of100(rule["all goals"]["rule"] / 100))
for name in ("knee-kneel", "knee-pain"):
    fact(f"{name}-range-held", of100(rule[name]["rule"] / 100))

supposed = json.loads((RESULTS / "missing.json").read_text(encoding="utf-8"))["if everybody we don't see did like them"]
lower = {name: supposed[name]["counted"] - supposed[name]["had help with the second form"]["it would be"] for name in GOALS}
for name in GOALS:
    fact(f"{name}-if-worse", of100((supposed[name]["counted"] - lower[name]) / 100))
fact("points-if-worse", round(float(np.median(list(lower.values()))), 1))

save("compare", {"looked at": looked, "different": out, "before rounding": seen})
if __name__ == "__main__":
    for where, different in out.items():
        print(f"{where}: {looked[where]} looked at, {len(different)} different")
        for d in different:
            extra = seen.get(d["what"].split(":")[0], "")
            print("  ", d, extra if where.startswith("research") else "")
    print("not looked at:", ", ".join(name for name in facts if name not in held and not name.startswith("noise-")))
