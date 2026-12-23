"""Look for answers that were recorded the wrong way round, hospital by hospital.

People who are well in general tend to give good answers about their joint. If best and worst were
swapped on some forms, the answers there fit better once that share of them is turned round. This
finds the best share for every answer the page uses, at every hospital and group of hospitals, in
each year, and says how much better it fits. Used by quality.py.
"""
from functools import lru_cache

import numpy as np
import pandas as pd

from common import in_parallel, records
from faults import DIFFERENT_PATTERN, doubtful, recommended_leave_out

GROUPS = ("NVC", "NT2", "NT3", "NT4", "NTP")  # private groups with several hospitals, whose codes all start like this
FEWEST_FORMS = 20
SHARES = np.linspace(0, 1, 101)
SURE = 30  # twice the gain in log likelihood; chance alone passes this in fewer than one of a million tests
WORTH_A_LOOK = 3  # in 100 forms

ITEMS = {
    "knee": {"kneel": "Kneeling", "pain": "Pain", "night": "Night Pain", "wash": "Washing", "transport": "Transport",
             "walk": "Walking", "stand": "Standing", "limp": "Limping", "work": "Work", "giveway": "Confidence",
             "shop": "Shopping", "stairs": "Stairs"},
    "hip": {"pain": "Pain", "sudden": "Sudden Pain", "night": "Night Pain", "wash": "Washing", "transport": "Transport",
            "walk": "Walking", "stand": "Standing", "limp": "Limping", "work": "Work", "socks": "Dressing",
            "shop": "Shopping", "stairs": "Stairs"},
}
# Other answers the page uses: the column, and its values from one end to the other.
ABOUT_THE_PERSON = {"disability": ("Disability", "12"), "anxious": ("Anxiety", "123")}
ONLY_AFTER = {
    "better": ("Sucess", "12345"), "result": ("Satisfaction", "12345"), "again": ("Further Surgery", "12"),
    "readmitted": ("Readmitted", "12"), "wound": ("Wound", "12"), "urine": ("Urine", "12"),
    "bleeding": ("Bleeding", "12"), "allergy": ("Allergy", "12"),
}


@lru_cache
def joint_answers(joint, when):
    """The twelve answers about the joint, 0 worst to 4 best, blank as missing."""
    rows = records(joint)
    return pd.DataFrame({field: pd.to_numeric(rows[f"{joint.title()} Replacement {when} Q {name}"]).where(lambda v: v <= 4)
                         for field, name in ITEMS[joint].items()})


def all_answers():
    return [(joint, when, field) for joint in ITEMS for when in ("Pre-Op", "Post-Op")
            for field in [*ITEMS[joint], *ABOUT_THE_PERSON, *(ONLY_AFTER if when == "Post-Op" else {})]]


def answer_and_yardstick(joint, when, field):
    """One answer as 0, 1, 2 and so on, its number of levels, and how the person was in general."""
    rows, answers = records(joint), joint_answers(joint, when)
    if field in answers:
        # The general health questions are a separate set, so a fault in this one can't be in both.
        return answers[field], 5, pd.to_numeric(rows[f"{when} Q EQ5D Index"], errors="coerce")
    column, values = {**ABOUT_THE_PERSON, **ONLY_AFTER}[field]
    sound = answers.drop(columns=[f for f in answers if recommended_leave_out(f"{joint}-{f}")])
    return rows[f"{when} Q {column}"].map({v: i for i, v in enumerate(values)}), len(values), sound.mean(axis=1)


def look_for_swaps(task):
    joint, when, field = task
    value, levels, yardstick = answer_and_yardstick(joint, when, field)
    ok = value.notna() & yardstick.notna()
    rows, value = records(joint)[ok], value[ok].to_numpy(int)
    step = pd.qcut(yardstick[ok], 8, labels=False, duplicates="drop").to_numpy(int)
    desk, year = rows["Provider Code"], rows["Year"]

    # One cell for each step of the yardstick and each answer.
    cell, cells = step * levels + value, (step.max() + 1) * levels

    sound = (~desk.isin(DIFFERENT_PATTERN) & ~doubtful(desk, f"{joint}-{field}")).to_numpy()
    usual = np.bincount(cell[sound], minlength=cells).reshape(-1, levels) + 0.5
    usual = usual / usual.sum(axis=1, keepdims=True)
    # How likely each cell is if none, 1 in 100, 2 in 100 and so on of the forms are turned round.
    likely = np.log(np.outer(1 - SHARES, usual.ravel()) + np.outer(SHARES, usual[:, ::-1].ravel()))

    found = []
    for kind, name in (("group", desk.str[:3].where(desk.str[:3].isin(GROUPS))), ("hospital", desk)):
        known = name.notna().to_numpy()
        places, place = np.unique((name + "|" + year)[known].astype(str), return_inverse=True)
        seen = np.zeros((len(places), cells))
        np.add.at(seen, (place, cell[known]), 1)
        fit = seen @ likely.T
        for i in np.flatnonzero(seen.sum(axis=1) >= FEWEST_FORMS):
            who, y = places[i].split("|")
            found.append({"joint": joint, "when": "before" if when == "Pre-Op" else "after", "field": field,
                          "kind": kind, "who": who, "year": y, "forms": int(seen[i].sum()),
                          "swapped": int(fit[i].argmax()), "evidence": round(2 * (fit[i].max() - fit[i][0]))})
    return found


def swaps():
    """Every test, one row each."""
    return pd.DataFrame([row for found in in_parallel(look_for_swaps, all_answers()) for row in found])


def hits(tests):
    return tests[(tests["evidence"] >= SURE) & (tests["swapped"] >= WORTH_A_LOOK)]


if __name__ == "__main__":
    print(hits(swaps()).sort_values(["kind", "who", "joint", "when", "field", "year"]).to_string(index=False))
