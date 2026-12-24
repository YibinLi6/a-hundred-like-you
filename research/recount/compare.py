"""Holds the recount against everything the project publishes, not only the figures in figures.py.

1. Does the catalogue say what records.py was typed from: columns, good answers, order of matching, hospitals left out?
2. Is every count in shared/catalogue/facts.json the same as here?
3. Is every row of the two tables in research/README.md the same as here?
This is the only script here that opens the project's own results. It counts nothing with the project's code.
"""

import json
import re

import numpy as np

from records import (CONDITIONS, GOALS, NONE, QUESTIONS, ROOT, Question, of100, save, told_everyone)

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
    for ending, counted in (("people", n), ("can", can), ("everyone", of100(can / n))):
        if f"{name}-{ending}" in facts:
            hold("facts", f"{name}-{ending}", facts[f"{name}-{ending}"]["value"], counted)
    if name not in GOALS:
        continue
    known = q.used & (q.now != NONE)
    if f"{name}-before" in facts:  # hip-limp has none: its table doesn't hold the answer from before
        hold("facts", f"{name}-before", facts[f"{name}-before"]["value"],
             of100((known & np.isin(q.now, [3, 4])).sum() / known.sum()))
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

save("compare", {"looked at": looked, "different": out, "before rounding": seen})
if __name__ == "__main__":
    for where, different in out.items():
        print(f"{where}: {looked[where]} looked at, {len(different)} different")
        for d in different:
            extra = seen.get(d["what"].split(":")[0], "")
            print("  ", d, extra if where.startswith("research") else "")
