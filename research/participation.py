"""What NHS England's participation files say: how many people were operated on, asked, and answered.

They have one row for each hospital and one for England. For small numbers the columns about first
operations are hidden (*), so for single hospitals we use the ones about all hip and knee
replacements, first and repeat, which are hardly ever hidden.
"""
import re
from functools import lru_cache

import pandas as pd

from common import COUNTED, HERE, YEARS

FEWEST_SENT = 20
STEPS = {"operated": "Total HES Procedures", "filled_in_the_first_form": "Total Pre-Op Qs",
         "sent_the_second_form": "Total Q2s sent to date", "returned_it": "Total Q2s returned to date"}


@lru_cache
def participation(year):
    """The file for a year, as text."""
    start, end = YEARS[year][:2], YEARS[year][2:]
    table = pd.read_csv(HERE / "data" / f"participation-20{start}-{end}.csv", dtype=str, encoding="utf-8-sig")
    table.columns = [re.sub(r"\s+", " ", c).strip() for c in table]
    return table.set_index("Organisation Code")


def england(year, which="All Procedures"):
    """England's total for each step. `which` is All Procedures, or Primary Knee Replacement for first operations, and so on."""
    row = participation(year).loc["England"]
    return {step: int(row[f"{which} - {name}"]) for step, name in STEPS.items()}


@lru_cache
def places():
    """Every hospital and year: each step, and how many of 100 people asked returned the second form.

    `all_back` marks places where exactly as many forms are down as sent as came back. That can hardly
    be a count of what was sent, so there we don't know how many people were asked.
    """
    found = []
    for year in COUNTED:
        table = participation(year).drop(index="England")
        steps = {step: pd.to_numeric(table[f"All Procedures - {name}"], errors="coerce") for step, name in STEPS.items()}
        found.append(pd.DataFrame(steps).assign(year=year).rename_axis("desk").set_index("year", append=True))
    found = pd.concat(found)
    sent, returned = found["sent_the_second_form"], found["returned_it"]
    enough = sent >= FEWEST_SENT
    found["all_back"] = enough & (returned == sent)
    found["returned_of_100"] = (100 * returned / sent).where(enough & (returned > 0) & (returned < sent))
    return found
