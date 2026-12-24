"""Writes research/faults.md: what looks wrong in the published files, for everybody who uses them.

Every line of its table is one filter and one count over all rows of a file, so anyone can repeat it
in a spreadsheet. The words of a check and its counts come from the same rule, so they always agree.
Run quality.py first: what we did about it, and what it changes, is taken from its result.
"""
import json

import pandas as pd

from common import COUNTED, LAST, ROOT, TESTED_ON, YEARS, listed, read_raw, result, spelled, table, write_page
from faults import FAULTS
from find_faults import ITEMS
from participation import FEWEST_SENT, places
from quality import in_two_years

SUCCESS = "Post-Op Q Sucess"  # spelled like this in the files
COMPLICATIONS = [f"Post-Op Q {name}" for name in ("Allergy", "Urine", "Bleeding", "Wound")]
FIVE = [f"… Pre-Op Q {name}" for name in ("Sudden Pain", "Night Pain", "Standing", "Limping", "Work")]  # … as in the page
NAMED = tuple(sorted({desk for fault in FAULTS for desk in fault["desks"]}))
JOINTS = ("knee", "hip")
# NHS England's data quality tables for 2024/25 list these on the Oxford Hip Score of 2022/23 as lower than expected.
# The five columns run the other way there most often.
OUTLIERS = ("NVC04", "NVC15", "NVC20", "NVC28")
OUTLIER_TABLE = "https://files.digital.nhs.uk/DE/11C1E1/DQ%20Tables%202425.xlsx"


# --- rules: how each reads, and which rows it keeps ------------------------------------------

def holds(column, *values):
    return f"`{column}` is {' or '.join(values)}", lambda rows: rows[column].isin(values)


def score(when, low, high):
    """Compared as numbers, because the files of 2022/23 write 48.000 and the later ones write 48."""
    column = f"… {when} Q Score"
    return (f"`{column}` is {low}" + (f" to {high}" if high > low else ""),
            lambda rows: pd.to_numeric(rows[column], errors="coerce").between(low, high))


EVERY_ROW = "", lambda rows: pd.Series(True, index=rows.index)
NO_NO = "there is no 2 in the four columns", lambda rows: ~(rows[COMPLICATIONS] == "2").any(axis=1)
FIVE_GOOD = "the five columns are all 3 or 4", lambda rows: rows[FIVE].isin(["3", "4"]).all(axis=1)

# The point in the text, which rows to keep, which of them to count, the codes and the joints.
LINES = [
    ("1", holds(SUCCESS, "5"), holds("Post-Op Q Wound", "1"), ("NT3", "NT4"), JOINTS),
    ("2", EVERY_ROW, NO_NO, ("NT3", "NT4"), JOINTS),
    ("3", holds("Post-Op Q Allergy", "1", "2"), holds("Post-Op Q Allergy", "1"), ("RGR",), JOINTS),
    ("4", score("Post-Op", 48, 48), holds(SUCCESS, "2"), ("RRJ",), JOINTS),
    ("5, after", score("Post-Op", 40, 44), holds("… Post-Op Q Confidence", "0"), ("NVC", "RCB"), ("knee",)),
    ("5, before", score("Pre-Op", 4, 10), holds("… Pre-Op Q Confidence", "4"), ("NVC",), ("knee",)),
    ("6", holds("… Pre-Op Q Pain", "0"), FIVE_GOOD, ("NVC",), ("hip",)),
]


# --- counting --------------------------------------------------------------------------------

def published_files():
    """Joint to all rows of its files, with the same column names for both joints."""
    return {joint: read_raw(joint).rename(columns=lambda column: column.replace(f"{joint.title()} Replacement ", "… "))
            for joint in JOINTS}


def at(rows, starts):
    return rows["Provider Code"].str.startswith(starts)


def count(rows, keep, which):
    """How many of the rows that the filter keeps count, and how many it keeps."""
    kept = rows[keep[1](rows)]
    return int(which[1](kept).sum()), len(kept)


def share(counted):
    some, of = counted
    return "under 0.1%" if some / of < .0005 else f"{some / of:.1%}" if some / of < .01 else f"{some / of:.0%}"


def counts(files):
    lines = []
    for point, keep, which, codes, joints in LINES:
        for code in codes:
            for joint in joints:
                rows = files[joint]
                here, elsewhere = rows[at(rows, code)], rows[~at(rows, NAMED)]
                years = ["{:,} of {:,}".format(*count(here[here["Year"] == year], keep, which)) for year in COUNTED]
                lines.append([point, code, joint, *years, share(count(elsewhere, keep, which))])
    return table(["Point", "Code", "File", *COUNTED, "All others"], lines)


def check(point):
    """How to see a point for yourself, in words."""
    keep, which = next((keep[0], which[0]) for name, keep, which, *_ in LINES if name == point)
    return f"*Check:* of {f'the rows where {keep}' if keep else 'all rows'}, count those where {which}."


def much_better(rows, without=("none",)):
    """Of 100 rows with an answer in this column, how many hold a 1."""
    rows = rows[(rows[SUCCESS] != "9") & ~at(rows, without)]
    return f"{100 * (rows[SUCCESS] == '1').mean():.1f}%"


def all_twelve_three(files):
    """In each file: rows with a 3 in all twelve columns of the joint score after the operation, at RRJ and elsewhere."""
    here, elsewhere = [], []
    for joint, rows in files.items():
        three = (rows[[f"… Post-Op Q {name}" for name in ITEMS[joint].values()]] == "3").all(axis=1)
        for year in COUNTED:
            here.append(int((three & at(rows, "RRJ") & (rows["Year"] == year)).sum()))
            elsewhere.append(int((three & ~at(rows, "RRJ") & (rows["Year"] == year)).sum()))
    return [f"{min(counts)} to {max(counts)}" for counts in (here, elsewhere)]


def gains(rows):
    """Mean change of the joint score, by year, at the four hospitals on the list of outliers. And at all others, in all years."""
    after, before = (pd.to_numeric(rows[f"… {when} Q Score"], errors="coerce") for when in ("Post-Op", "Pre-Op"))
    there = at(rows, OUTLIERS)
    return [(after - before)[there & (rows["Year"] == year)].mean() for year in COUNTED], (after - before)[~there].mean()


# --- what the participation files say about them ---------------------------------------------

def as_many_sent_as_returned():
    """For each code, the years in which every one of its hospitals has exactly as many second forms sent as returned."""
    known = places()[lambda p: p["sent_the_second_form"] >= FEWEST_SENT].reset_index()
    found = {}
    for code in NAMED:
        here = known[known["desk"].str.startswith(code)].groupby("year")["all_back"].all()
        if here.any():
            found.setdefault(tuple(here.index[here]), []).append(code)
    in_words = lambda years: "in all three years" if len(years) == len(COUNTED) else f"in {listed(years)}"
    return listed(f"{listed(codes)} {in_words(years)}" for years, codes in found.items())


def returned(start, year):
    here = places().xs(year, level="year")
    return int(here["returned_it"][here.index.str.startswith(start)].sum())


# --- the page --------------------------------------------------------------------------------

def main():
    files, quality = published_files(), result("quality")
    sources = json.loads((ROOT / "tools" / "sources.json").read_text(encoding="utf-8"))
    published = {(source["joint"], source["year"][2:].replace("-", "")): source["url"] for source in sources["files"]}
    names = [(joint, year) for joint in JOINTS for year in COUNTED]
    links = "\n".join(f"[{joint} {year}]: {published[joint, YEARS[year]]}" for joint, year in names)

    evidence = {f["name"]: f["evidence"] for f in quality["faults"]["found"] if "NVC" in f["desks_starting_with"]}
    knee, hip = evidence["the knee giving way"], evidence["five answers about the hip"]
    effect = quality["faults"]["effect_on_the_figures"]
    ours = [f"from {effect[q]['with_every_answer']} to {effect[q]['without_the_faulty']} of 100"
            for q in ("knee-better", "hip-better")]
    hips = files["hip"][files["hip"]["Year"] == TESTED_ON]
    official = quality["against_nhs_england"]["the_year_before"]["hip"]["official"]["much_better_with_repeat_operations"]
    threes, threes_elsewhere = all_twelve_three(files)
    twice = {joint: files[joint][in_two_years(files[joint])] for joint in JOINTS}
    (then, *later), usual = gains(files["hip"])
    rcb = sum(int(at(rows, "RCB").sum()) for rows in files.values())
    ntp = sum(int((at(rows, "NTP") & (rows["Year"] == TESTED_ON)).sum()) for rows in files.values())

    return write_page("faults.md", f"""# Six things that look wrong in the PROMs record files

NHS England publishes Patient Reported Outcome Measures (PROMs) for hip and knee replacement, one row for each operation. A
Hundred Like You counts from these files how people got on. In six places a column does not seem to hold what the data
dictionary (version 3.4) says. We don't know why. This is about how answers were recorded. **It says nothing about care at these
providers.** We have not sent this to NHS England yet.

The files are the final releases: {listed(f"[{joint} {year}]" for joint, year in names)}. "NT3" means every `Provider Code` that
starts with NT3. "…" stands for `Knee Replacement` or `Hip Replacement`.

## What we see

Points 3 and 5 are still there in {LAST}, and point 4 in part. The others are not.

1. **`{SUCCESS}` holds the number of a complication.** NT3 in 2022/23 and 2023/24 and NT4 in 2023/24, knee and hip. It is 1 if
   no complication is marked. Otherwise it is 2 for `Post-Op Q Allergy`, 3 for `Post-Op Q Urine`, 4 for `Post-Op Q Bleeding` and
   5 for `Post-Op Q Wound`. In the dictionary 1 is "Much better" and 5 is "Much worse". {check("1")}
2. **"No" is missing in these four columns.** The same codes, years and rows. They hold 1 (yes) or 9 (missing), never 2 (no),
   and no row has more than one yes. In 2023/24 the same providers have ordinary rows too. {check("2")}
3. **`Post-Op Q Allergy` is 1 (yes) in half of the rows with an answer.** RGR in all three years, knee and hip. {check("3")}
4. **`{SUCCESS}` is often 2 ("A little better") where the joint score is perfect.** RRJ, knee and hip, less often in {LAST}.
   {check("4")}
5. **`Knee Replacement Post-Op Q Confidence` runs the other way.** NVC and RCB in all three years. It is 0 ("All of the time")
   where the other answers are good. {knee[1]} {check("5, after")} {knee[2]} {check("5, before")}
6. **Five columns run the other way, mostly before the operation.** NVC, hip, 2022/23: `… Pre-Op Q` `Sudden Pain`, `Night Pain`,
   `Standing`, `Limping` and `Work`, mostly in the same rows. {" ".join(hip)} {check("6")}

These are the counts, over all rows, first and repeat operations. "All others" is the share at all providers that the table does
not name, in all three years.

{counts(files)}

## What it may change in the published figures

- **The list of outliers.** Points 5 and 6 change the joint score, because it is the sum of the twelve columns. NHS
  England's [data quality tables]({OUTLIER_TABLE}) (table 6b) list {listed(OUTLIERS)} as lower than expected on the Oxford Hip Score in
  {COUNTED[0]}. Point 6 is strongest at these four. Their mean gain in the file is {then:.1f} points that year, and
  {listed(f"{gain:.1f}" for gain in later)} in the two years after. Elsewhere it is {usual:.1f}.
- **The share who feel "much better".** If it is counted from `{SUCCESS}`, points 1 and 4 affect it, most of all for hips in
  {TESTED_ON}. The release page says {official}%. In this column it is {much_better(hips)}, and without NT3, NT4 and RRJ
  {much_better(hips, ("NT3", "NT4", "RRJ"))}.

## What else we noticed

- The providers in points 1 to 6 have something in common. In the participation files, exactly as many second questionnaires
  are down as sent as were returned: {as_many_sent_as_returned()}. In 2022/23 this is so at five providers of NVC, among them
  the four of point 6. For RCB none is down as returned in any year, but the record files hold {rcb} rows.
- In {TESTED_ON} the participation file has no operations for NTP and {returned("NTP", TESTED_ON):,} second questionnaires
  returned. The record files have {spelled(ntp)} of them.
- {sum(len(rows) for rows in twice.values()) // 2} rows
  ({listed(f"{len(rows) // 2} {joint}s" for joint, rows in twice.items())}) are in the files of both 2022/23 and 2023/24. Every
  column is the same, apart from the scores that NHS England predicts and an age or sex hidden in one of them. This shows only
  when numbers are compared as numbers, because 2022/23 writes 48.000 where 2023/24 writes 48.
- At RRJ, {threes} rows in each file have a 3 in all twelve columns of the joint score after the operation. At all other
  providers together it is {threes_elsewhere}.

## What we did

We leave the columns of points 1 to 6 out for these codes, in all three years. We use everything else in these rows, and we
changed no value. On our site "much better" goes {ours[0]} for knees and {ours[1]} for hips. The evidence is in
[results/quality.json](results/quality.json), under `faults`.

{links}""")


if __name__ == "__main__":
    print(main())
