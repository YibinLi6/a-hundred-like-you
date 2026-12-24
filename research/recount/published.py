"""Does the recount land on what NHS England publishes itself?

NHS England's "key facts" say for how many people a score improved, stayed the same or got worse. They exist for 2023/24 and
2024/25, for first operations alone. This counts the same from the record files: if a column were read the wrong way
round, or the wrong rows were counted, the numbers would lie far apart.
"""

import csv

import numpy as np

from records import JOINTS, ROOT, of100, people, save

MEASURES = {"Oxford": ("before Score", "after Score"), "EQ-5D Index": ("before Index", "after Index"),
            "EQ VAS": ("before VAS", "after VAS")}
out = {}
for year, name in (("2324", "2023-24"), ("2425", "2024-25")):
    with open(ROOT / "research/data" / f"key-facts-{name}-england.csv", encoding="utf-8-sig", newline="") as handle:
        published = {(r["Procedure"], r["Measure"].split()[0] if "Oxford" in r["Measure"] else r["Measure"]): r
                     for r in csv.DictReader(handle)}
    for joint in JOINTS:
        p = people(joint)
        here = p["file"] == year
        for measure, (before, after) in MEASURES.items():
            theirs = published[f"{joint.capitalize()} Replacement Primary", measure]
            both = here & ~np.isnan(p[before]) & ~np.isnan(p[after])
            ours = [int((both & test).sum()) for test in (p[after] > p[before], p[after] == p[before], p[after] < p[before])]
            nhs = [int(theirs[k]) for k in ("Improved", "Unchanged", "Worsened")]
            out[f"{joint}, {name}, {measure}"] = {
                "NHS England: better, same, worse": nhs, "counted here": ours,
                "of 100 better, NHS England": round(100 * nhs[0] / sum(nhs), 2),
                "of 100 better, counted here": round(100 * ours[0] / sum(ours), 2)}
save("published", out)
if __name__ == "__main__":
    for what, row in out.items():
        print(f"{what:28}", row)
