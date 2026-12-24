"""Is every answer code read the right way round?

Some questions have the best answer first, some last. This proves the reading from the files themselves:
1. the twelve Oxford answers add up to the score that NHS England publishes, whose best value is 48;
2. the five EQ-5D answers give the index that NHS England publishes, through the public UK value set (Dolan 1997);
3. people who gave the answers we read as good are in better health in general (EQ-5D index, 1 is full health) than
   people who gave the answers we read as bad;
4. and it looks for hospitals where a column goes against the rest of the same form.
"""

import numpy as np

from records import EQ5D, JOINTS, NONE, OXFORD, QUESTIONS, YEARS, Question, people, save

LOST = {"Mobility": (0, 0.069, 0.314), "Self-Care": (0, 0.104, 0.214), "Activity": (0, 0.036, 0.094),
        "Discomfort": (0, 0.123, 0.386), "Anxiety": (0, 0.071, 0.236)}
out = {}

sums = out["1. the twelve answers add up to the published score"] = {}
for joint in JOINTS:
    p = people(joint, first_only=False)
    for when in ("before ", "after "):
        answers = np.array([p[when + item] for item in OXFORD[joint]])
        whole = (answers != NONE).all(axis=0)
        sums[f"{joint}, {when.strip()}"] = {"forms with all twelve": int(whole.sum()),
                                           "add up": int((answers.sum(axis=0) == p[when + "Score"])[whole].sum())}

index = out["2. the five EQ-5D answers give the published index"] = {}
for joint in JOINTS:
    p = people(joint, first_only=False)
    for when in ("before ", "after "):
        answers = np.array([p[when + item] for item in EQ5D])
        whole = (answers != NONE).all(axis=0) & ~np.isnan(p[when + "Index"])
        lost = sum(np.array(LOST[item])[np.maximum(a, 1) - 1] for item, a in zip(EQ5D, answers))
        value = 1 - lost - 0.081 * (answers > 1).any(axis=0) - 0.269 * (answers == 3).any(axis=0)
        index[f"{joint}, {when.strip()}"] = {"forms with all five": int(whole.sum()),
                                            "give the index": int((abs(value - p[when + "Index"]) < 0.0006)[whole].sum())}

health = out["3. general health of the people who gave each answer"] = {}
for name in QUESTIONS:
    q = Question(name)
    for when, answer in (("before ", q.now), ("after ", q.answer)):
        if answer is None:
            continue
        known = q.used & ~np.isnan(q.people[when + "Index"])
        means = [round(float(q.people[when + "Index"][known & (answer == level)].mean()), 3) for level in q.levels]
        if q.now is not None:
            right = min(means[3:]) > max(means[:2])
            reading = "4 is best"
        elif len(q.levels) == 5:
            right = min(means[:2]) > max(means[3:])
            reading = "1 is best"
        else:
            right = means[0] < means[1]
            reading = "1 is yes"
        health[f"{name}, {when.strip()}"] = {"reading": reading, "fits": bool(right), "mean index by answer": means}

against = []
for joint in JOINTS:
    p = people(joint)
    for when in ("before ", "after "):
        answers = np.array([p[when + item] for item in OXFORD[joint]])
        whole = (answers != NONE).all(axis=0)
        total = answers.sum(axis=0)
        for level in (3, 5):  # the trust or company, then the single hospital
            place = np.char.add(np.char.add(p["code"].astype(f"U{level}"), " "), p["file"])
            for where in np.unique(place[whole]):
                here = whole & (place == where)
                if here.sum() < 30:
                    continue
                for item, a in zip(OXFORD[joint], answers):
                    rest = (total - a)[here]
                    if a[here].std() and rest.std():
                        r = np.corrcoef(a[here], rest)[0, 1]
                        if r < 0:
                            against.append({"where": str(where), "joint": joint, "column": when + item,
                                            "forms": int(here.sum()), "correlation": round(float(r), 2)})
seen, single = set(), []
for a in sorted(against, key=lambda a: a["correlation"]):
    key = (a["where"], a["joint"], a["column"])
    if key not in seen:
        seen.add(key)
        single.append(a)
out["4. columns that go against the rest of the form (30 forms or more)"] = single
save("codes", out)

if __name__ == "__main__":
    for part in list(out)[:2]:
        print(part)
        for row, found in out[part].items():
            print("  ", row, found)
    wrong = [name for name, h in health.items() if not h["fits"]]
    print(f"3. {len(health)} columns looked at, read the wrong way round: {wrong or 'none'}")
    print("4. the lowest five, and everything that isn't about the knee giving way")
    for row in single[:5] + [row for row in single[5:] if "Confidence" not in row["column"]]:
        print("  ", row)
