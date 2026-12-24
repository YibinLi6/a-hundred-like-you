"""Do the hidden tables add up to what is in NHS England's files?

Counts every cell of the 40 tables in every region straight from the six files, as docs/ARCHITECTURE.md describes the
tables. Then adds up what the desks publish, modulo 65,536, and compares. Needs a build first: npm run build
"""

import json
import sys

import numpy as np

from records import NONE, QUESTIONS, ROOT, Question, save

SITES = ROOT / "dist" / "local"
if not (SITES / "main" / "epoch.json").exists():
    sys.exit("Run `npm run build` first. This script adds up the tables that the build hides.")

# How ARCHITECTURE.md orders the answers of each trait. `NONE` is its "?".
ORDER = {"now": [0, 1, 2, 3, 4, NONE], "disability": [1, 2, NONE], "anxious": [1, 2, NONE], "conditions": [0, 1, 2],
         "sex": [2, 1, NONE], "long": [1, 2, NONE]}

cells = same = 0
people = {}
different = []
region_of = {}
regions = sorted(path.name for path in SITES.glob("desks-*"))
desks_in = {}
for region in regions:
    listed = json.loads((SITES / region / "region.json").read_text(encoding="utf-8"))["desks"]
    desks_in[region] = [desk["code"] for desk in listed]
    for desk in listed:
        region_of[desk["code"]] = region

alone = []  # how often one desk's table on its own happens to show the right number
for name in QUESTIONS:
    q = Question(name)
    cell = np.zeros(len(q.used), dtype=int)
    size = 1
    for trait in q.traits:
        values = q.about(trait)
        place = np.full(len(values), -1)
        for i, value in enumerate(ORDER[trait]):
            place[values == value] = i
        assert (place[q.used] >= 0).all()
        cell = cell * len(ORDER[trait]) + place
        size *= len(ORDER[trait])
    cell = cell * len(q.levels) + np.maximum(q.answer - q.levels[0], 0)
    size *= len(q.levels)
    region = np.array([region_of[code] for code in q.people["code"]])
    for where in regions:
        mine = np.bincount(cell[q.used & (region == where)], minlength=size)
        hidden = np.fromfile(SITES / where / "bundles" / f"{name}.bin", dtype="<u2").reshape(len(desks_in[where]), size)
        total = hidden.sum(axis=0, dtype=np.int64) % 65536
        cells += size
        same += int((mine == total).sum())
        if (mine != total).any():
            different.append({"question": name, "region": where, "cells": int((mine != total).sum())})
        if name == "knee-kneel":
            code = np.array(desks_in[where])
            for i, desk in enumerate(code):
                own = np.bincount(cell[q.used & (q.people["code"] == desk)], minlength=size)
                alone.append(float((hidden[i] == own).mean()))

out = {"cells": cells, "the same": same, "different": different, "regions": len(regions), "desks": len(region_of),
       "cells of one hidden table that show the true number, kneeling, of 100": round(100 * float(np.mean(alone)), 3)}
save("cells", out)
if __name__ == "__main__":
    print(json.dumps(out, indent=1))
