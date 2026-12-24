"""Who isn't in the figures, and how far could that move them?

NHS England counts for every hospital and year how many people were operated on, how many filled in the first form, how
many were sent the second and how many sent it back (the participation files in research/data, unchanged). The records
hold only people who did both and whose forms could be matched.
"""

import csv
import json

import numpy as np

from records import GOALS, NONE, ROOT, YEARS, Question, people, save, told_everyone

FILES = {"2223": "2022-23", "2324": "2023-24", "2425": "2024-25"}
draw = np.random.default_rng(20261224)
part = {}
for year, name in FILES.items():
    with open(ROOT / "research" / "data" / f"participation-{name}.csv", encoding="utf-8-sig", newline="") as handle:
        part[year] = {row["Organisation Code"]: row for row in csv.DictReader(handle)}


def number(year, code, column):
    """* means that NHS England does not say, because it is about few people."""
    try:
        return float(part[year][code][column])
    except (KeyError, ValueError):
        return np.nan


out = {}

# 0. Whose hospital stands in a record? NHS England's notes count forms under the hospital that handed them out, and
# operations under the one that operated. A record can't stand under a hospital more often than what it is counted by
more = {"operations": "Total HES Procedures", "first forms handed out there": "Total Pre-Op Qs", "second forms sent back": "Total Q2s returned to date"}
blocks = 0
beyond = dict.fromkeys(more, 0)
for joint in ("knee", "hip"):
    everybody = people(joint, first_only=False)
    keys, records_there = np.unique(np.char.add(np.char.add(everybody["file"], " "), everybody["code"]), return_counts=True)
    blocks += len(keys)
    for key, many in zip(keys, records_there):
        year, code = key.split()
        for title, column in more.items():
            beyond[title] += bool(many > number(year, code, f"{joint.capitalize()} Replacement - {column}"))
out["hospitals with more records than"] = {"looked at, by joint and year": blocks, **beyond}

# 1. From 100 operations to the records
flow = {"operated on": "Total HES Procedures", "filled in the first form": "Total Pre-Op Qs",
        "were sent the second": "Total Q2s sent to date", "sent it back": "Total Q2s returned to date"}
total = {title: sum(number(year, "England", "All Procedures - " + column) for year in YEARS) for title, column in flow.items()}
rows = sum(len(people(joint, first_only=False)["code"]) for joint in ("knee", "hip"))
operated = total["operated on"]
out["of 100 people operated on"] = {
    "never filled in the first form": 100 * (operated - total["filled in the first form"]) / operated,
    "filled it in, and no second one came back": 100 * (total["filled in the first form"] - total["sent it back"]) / operated,
    "sent back both, not matched": 100 * (total["sent it back"] - rows) / operated, "in the files": 100 * rows / operated}
first = sum(number(year, "England", f"Primary {joint} Replacement - Total HES Procedures") for year in YEARS for joint in ("Knee", "Hip"))
seen = sum(len(people(joint)["code"]) for joint in ("knee", "hip")) / first
out["first operations in the records, of 100"] = 100 * seen

kneel = Question("knee-kneel")
example = kneel.like(now=0, disability=1, sex=2)
n, can, _ = kneel.count(example)
share = can / n
out["the example, if of the others"] = {"none could": 100 * share * seen, "all could": 100 * (share * seen + 1 - seen),
                                        **{f"{less} of 100 fewer could": 100 * (share - (1 - seen) * less / 100) for less in (5, 10)}}


# 2. Hospitals where we see many, and hospitals where we see few
def rates(joint, top, bottom, real_count=False):
    """For each hospital and year of a joint, such as forms sent back of 100 sent. Some hospitals have exactly as many
    down as sent as came back. That can't be a count of what was sent, so `real_count` leaves these out."""
    p, column = people(joint), f"Primary {joint.capitalize()} Replacement - Total "
    keys, at = np.unique(np.char.add(np.char.add(p["file"], " "), p["code"]), return_inverse=True)
    found = np.bincount(at)
    rate = np.full(len(keys), np.nan)
    for i, key in enumerate(keys):
        year, code = key.split()
        above = found[i] if top == "in the files" else number(year, code, column + top)
        below = number(year, code, column + bottom)
        if below > 0 and not (real_count and above == below):
            rate[i] = min(100, 100 * above / below)
    return keys, at, rate


def four_groups(y, rate_of_person, group, clusters):
    """The people of a group in four equal parts, by the rate at their hospital. The range draws whole hospitals."""
    who = np.flatnonzero(group & ~np.isnan(rate_of_person))
    cuts = np.quantile(rate_of_person[who], [0.25, 0.5, 0.75])
    quarter = np.searchsorted(cuts, rate_of_person[who], side="left")
    _, place = np.unique(clusters[who], return_inverse=True)
    many = place.max() + 1
    hits = np.array([np.bincount(place[quarter == k], weights=y[who][quarter == k], minlength=many) for k in range(4)])
    size = np.array([np.bincount(place[quarter == k], minlength=many) for k in range(4)])
    figure = 100 * hits.sum(1) / size.sum(1)
    weights = draw.multinomial(many, np.full(many, 1 / many), 4000)
    drawn = 100 * (weights @ hits.T) / np.maximum(weights @ size.T, 1)
    low, high = np.quantile(drawn[:, 3] - drawn[:, 0], [0.025, 0.975])
    return {"rate, of 100": [float(rate_of_person[who][quarter == k].mean()) for k in range(4)], "of 100": figure.tolist(),
            "highest less lowest": float(figure[3] - figure[0]), "range": [float(low), float(high)]}


def same_hospital(gap, keys, at, rate):
    """When the same hospital got 10 more of 100 forms back in another year: how did its figure move? What moved at all
    hospitals from one year to the next is taken out."""
    use = ~np.isnan(gap)
    n = np.bincount(at[use], minlength=len(keys)).astype(float)
    mean = np.bincount(at[use], weights=gap[use], minlength=len(keys)) / np.maximum(n, 1)
    known = ~np.isnan(rate) & (n > 0)
    n, mean, rate = n[known], mean[known].copy(), rate[known].copy()
    year, hospital = (np.unique([key.split()[k] for key in keys[known]], return_inverse=True)[1] for k in (0, 1))
    for _ in range(100):
        for values in (mean, rate):
            for group in (hospital, year):
                values -= (np.bincount(group, weights=n * values) / np.bincount(group, weights=n))[group]
    top, bottom = np.bincount(hospital, weights=n * rate * mean), np.bincount(hospital, weights=n * rate * rate)
    weights = draw.multinomial(len(top), np.full(len(top), 1 / len(top)), 4000)
    drawn = 1000 * (weights @ top) / (weights @ bottom)
    return {"points for 10 more of 100": float(1000 * top.sum() / bottom.sum()), "range": np.quantile(drawn, [0.025, 0.975]).tolist()}


RATES = {"in the files, of those operated on": ("in the files", "HES Procedures", False),
         "sent back, of those sent": ("Q2s returned to date", "Q2s sent to date", True)}
gaps = {}  # each person's answer less what the page would have told them
for name in GOALS:
    q = Question(name)
    who = np.flatnonzero(q.used)
    gap = np.full(len(q.used), np.nan)
    gap[who] = q.can[who] - told_everyone(q, who, np.ones(len(q.used), dtype=bool))
    gaps[name] = gap
typical = {}
for joint in ("knee", "hip"):
    all_goals = np.array([gaps[name] for name in GOALS if name.startswith(joint)])
    known = (~np.isnan(all_goals)).sum(0)
    typical[joint] = np.where(known > 0, np.nansum(all_goals, 0) / np.maximum(known, 1), np.nan)

for title, ask in RATES.items():
    keys, at, rate = rates("knee", *ask)
    out[title] = {"the example, four groups": four_groups(kneel.can.astype(float), rate[at], example, kneel.people["code"]),
                  "kneeling, same hospital in another year": same_hospital(gaps["knee-kneel"], keys, at, rate)}
    for joint in ("knee", "hip"):
        keys, at, rate = rates(joint, *ask)
        out[title][f"all {joint} goals, same hospital in another year"] = same_hospital(typical[joint], keys, at, rate)

# 3. People who are in the files and did not answer everything, or had help. Next to people who started out alike
out["points next to people who started out alike"] = {}
blank = lambda p: (p["after Satisfaction"] == NONE) | (p["after Sucess"] == NONE)
for title, who_in in (("left out a question about the result", blank), ("had help with the second form", lambda p: p["after Assisted"] == 1),
                      ("had help with the first form", lambda p: p["before Assisted"] == 1)):
    for joint in ("knee", "hip"):
        who = who_in(people(joint)) & ~np.isnan(typical[joint])
        out["points next to people who started out alike"][f"{title}, {joint}"] = {"people": int(who.sum()), "points": 100 * float(typical[joint][who].mean())}

# What if everybody we don't see had done as badly as these? They are the ones in the files who come closest to not answering
out["if everybody we don't see did like them"] = {}
for name, group in (("knee-kneel", example), *((name, None) for name in GOALS)):
    q = Question(name)
    group = q.used if group is None else group
    row = {"counted": 100 * float(q.can[group].mean())}
    for title, who_in in (("left out a question about the result", blank), ("had help with the second form", lambda p: p["after Assisted"] == 1)):
        who = who_in(q.people) & group
        less = 100 * float(np.nanmean(gaps[name][who]))
        row[title] = {"people": int(who.sum()), "points": less, "it would be": row["counted"] + (1 - seen) * less}
    out["if everybody we don't see did like them"]["the example" if group is example else name] = row

supposed = out["if everybody we don't see did like them"]
out["everyone's figure would then be lower by, points"] = {}
for title in ("left out a question about the result", "had help with the second form"):
    lower = {name: supposed[name]["counted"] - supposed[name][title]["it would be"] for name in GOALS}
    out["everyone's figure would then be lower by, points"][title] = {
        "a typical goal": float(np.median(list(lower.values()))), "least": min(lower.items(), key=lambda item: item[1]),
        "most": max(lower.items(), key=lambda item: item[1]), "goals lower by 5 or more": sum(points >= 5 for points in lower.values())}

# 4. If every hospital counted as much as it operates
moved = {}
for name in GOALS:
    q = Question(name)
    keys, at, rate = rates(q.joint, "in the files", "HES Procedures")
    use = q.used & ~np.isnan(rate[at])
    weight = 1 / np.maximum(rate[at], 1)
    moved[name] = 100 * float(np.average(q.can[use], weights=weight[use]) - q.can[use].mean())
    if name == "knee-kneel":
        use &= example
        out["every hospital as much as it operates"] = {"the example": [100 * float(q.can[use].mean()), 100 * float(np.average(q.can[use], weights=weight[use]))]}
out["every hospital as much as it operates"] |= {"a typical goal moves by": float(np.median(np.abs(list(moved.values())))),
                                                 "the furthest": max(moved.items(), key=lambda item: abs(item[1])), "goals": moved}

# 5. How many forms came back, year by year, and what happened to people who started out alike
out["forms sent back of 100 sent"] = {}
for year in YEARS:
    back = sent = 0
    for code in part[year]:
        a, b = (number(year, code, f"All Procedures - Total Q2s {what} to date") for what in ("returned", "sent"))
        if code != "England" and b > 0 and a != b and not np.isnan(a):
            back, sent = back + a, sent + b
    whole = [number(year, "England", f"All Procedures - Total Q2s {what} to date") for what in ("returned", "sent")]
    out["forms sent back of 100 sent"][year] = {"all hospitals": 100 * whole[0] / whole[1], "without those that count as sent only what came back": 100 * back / sent}

save("missing", out)

if __name__ == "__main__":
    print(json.dumps({k: v for k, v in out.items() if k != "every hospital as much as it operates"}, indent=1, default=lambda x: x.item()))
    print({k: v for k, v in out["every hospital as much as it operates"].items() if k != "goals"})
