"""Writes research/faults.md: what looks wrong in the published files, for the people who publish them.

Every line of its table is one filter and one count over all rows of a file, so anyone can repeat it
in a spreadsheet. The words and the count of a line come from the same rule, so they always agree.
Run quality.py first: what we did about it, and what it changes, is taken from its result.
"""
import json

import pandas as pd

from common import COUNTED, ROOT, TESTED_ON, YEARS, listed, read_raw, result, table, write_page
from faults import FAULTS
from find_faults import ITEMS

SUCCESS, SCORE = "Post-Op Q Sucess", "… Post-Op Q Score"  # … stands for Knee Replacement or Hip Replacement
COMPLICATIONS = [f"Post-Op Q {name}" for name in ("Allergy", "Urine", "Bleeding", "Wound")]
FIVE = [f"… Pre-Op Q {name}" for name in ("Sudden Pain", "Night Pain", "Standing", "Limping", "Work")]
NAMED = tuple(sorted({desk for fault in FAULTS for desk in fault["desks"]}))
JOINTS = ("knee", "hip")


# --- rules: how each reads, and which rows it keeps ------------------------------------------

def holds(column, *values):
    return f"`{column}` is {' or '.join(values)}", lambda rows: rows[column].isin(values)


def score(low, high):
    """Compared as numbers, because the files of 2022/23 write 48.000 and those of 2023/24 write 48."""
    return (f"`{SCORE}` is {low}" + (f" to {high}" if high > low else ""),
            lambda rows: pd.to_numeric(rows[SCORE], errors="coerce").between(low, high))


EVERY_ROW = "all rows", lambda rows: pd.Series(True, index=rows.index)
NO_NO = "no 2 in the four columns", lambda rows: ~(rows[COMPLICATIONS] == "2").any(axis=1)
FIVE_GOOD = "the five columns are all 3 or 4", lambda rows: rows[FIVE].isin(["3", "4"]).all(axis=1)

# The point in the text, the codes, which rows to keep, and which of them to count.
LINES = [
    (1, "NT3", holds(SUCCESS, "5"), holds("Post-Op Q Wound", "1")),
    (1, "NT4", holds(SUCCESS, "5"), holds("Post-Op Q Wound", "1")),
    (2, "NT3", EVERY_ROW, NO_NO),
    (2, "NT4", EVERY_ROW, NO_NO),
    (3, "RGR", holds("Post-Op Q Allergy", "1", "2"), holds("Post-Op Q Allergy", "1")),
    (4, "RRJ", score(48, 48), holds(SUCCESS, "2")),
    (5, "NVC", score(40, 44), holds("… Post-Op Q Confidence", "0")),
    (6, "NVC", holds("… Pre-Op Q Pain", "0"), FIVE_GOOD),
]
ONLY = {5: "knee", 6: "hip"}


# --- counting --------------------------------------------------------------------------------

def published_files():
    """Joint and year to all rows of that file, with the same column names for both joints."""
    files = {}
    for joint in JOINTS:
        rows = read_raw(joint).rename(columns=lambda column: column.replace(f"{joint.title()} Replacement ", "… "))
        files.update({(joint, year): rows[rows["Year"] == year] for year in COUNTED})
    return files


def at(rows, starts):
    return rows["Provider Code"].str.startswith(starts)


def count(rows, keep, which):
    """How many of the rows that the filter keeps count, and how many it keeps."""
    kept = rows[keep[1](rows)]
    return int(which[1](kept).sum()), len(kept)


def here_and_elsewhere(rows, code, keep, which):
    """The count at the providers of a line, and the share at all providers without a line: 50 of 50 (27%)."""
    (some, kept), (others, of) = (count(rows[place], keep, which) for place in (at(rows, code), ~at(rows, NAMED)))
    share = others / of
    return f"**{some:,} of {kept:,}** ({'under 0.1%' if share < .0005 else f'{share:.1%}' if share < .01 else f'{share:.0%}'})"


def how_to_see_it(files):
    lines = []
    for point, code, keep, which in LINES:
        cells = [here_and_elsewhere(rows, code, keep, which) if ONLY.get(point, joint) == joint else ""
                 for (joint, _), rows in files.items()]
        lines.append([f"{point}, {code}", keep[0], which[0], *cells])
    names = [f"{joint.title()} {year}" for joint, year in files]
    return table(["Point", "Keep", "Count those where", *names], lines)


def much_better(rows, without=("none",)):
    """Of 100 rows with an answer in this column, how many hold a 1."""
    rows = rows[(rows[SUCCESS] != "9") & ~at(rows, without)]
    return f"{100 * (rows[SUCCESS] == '1').mean():.1f}%"


def all_twelve_three(files):
    """In each file: rows with a 3 in all twelve columns of the joint score after the operation, at RRJ and elsewhere."""
    here, elsewhere = [], []
    for (joint, _), rows in files.items():
        three = (rows[[f"… Post-Op Q {name}" for name in ITEMS[joint].values()]] == "3").all(axis=1)
        here.append(int((three & at(rows, "RRJ")).sum()))
        elsewhere.append(int((three & ~at(rows, "RRJ")).sum()))
    return [f"{min(counts)} to {max(counts)}" for counts in (here, elsewhere)]


# --- the page --------------------------------------------------------------------------------

def main():
    files, quality = published_files(), result("quality")
    sources = json.loads((ROOT / "tools" / "sources.json").read_text(encoding="utf-8"))
    published = {(source["joint"], source["year"][2:].replace("-", "")): source["url"] for source in sources["files"]}
    links = "\n".join(f"[{joint} {year}]: {published[joint, YEARS[year]]}" for joint, year in files)

    evidence = {(*fault["desks_starting_with"], fault["name"]): fault["evidence"] for fault in quality["faults"]["found"]}
    knee, hip = evidence["NVC", "the knee giving way"], evidence["NVC", "five answers about the hip"]
    doubtful = ("NT3", "NT4", "RRJ")
    effect, cover, nhs = quality["faults"]["effect_on_the_figures"], quality["coverage"], quality["against_nhs_england"]
    ours = [f"from {effect[q]['with_every_answer']} to {effect[q]['without_the_faulty']} of 100"
            for q in ("knee-better", "hip-better")]
    official = [f"{nhs[joint]['official']['much_better_with_repeat_operations']}%" for joint in JOINTS]
    every, sound = ([much_better(files[joint, TESTED_ON], *without) for joint in JOINTS] for without in ((), (doubtful,)))
    threes, threes_elsewhere = all_twelve_three(files)
    more_rows = [f"{cover[f'{joint}, {TESTED_ON}']['rows_in_the_records']:,} against "
                 f"{cover[f'{joint}, {TESTED_ON}']['returned_it']:,} for {joint}s" for joint in JOINTS]

    return write_page("faults.md", f"""# Six things to check in the PROMs record files

For the team at NHS England that publishes Patient Reported Outcome Measures (PROMs) for hip and knee replacement. A Hundred Like
You is a website for people waiting for a new hip or knee. It counts, from your record files, how others got on. While checking the
files we found six places where a column does not seem to hold what the data dictionary (version 3.4) says. We don't know why. This
is about how answers were recorded. **It says nothing about care at these providers.**

The files are the final releases: {listed(f"[{joint} {year}]" for joint, year in files)}. "NT3" means
every `Provider Code` that starts with NT3.

## What we see

1. **`{SUCCESS}` holds the number of a complication.** NT3 in both years and NT4 in {TESTED_ON}, knee and hip. It is 1 if no
   complication is marked. Otherwise it is 2 for `Post-Op Q Allergy`, 3 for `Post-Op Q Urine`, 4 for `Post-Op Q Bleeding` and 5
   for `Post-Op Q Wound`. In the dictionary 1 is "Much better" and 5 is "Much worse".
2. **"No" is missing in these four columns.** The same codes, years and rows. They hold 1 (yes) or 9 (missing), never 2 (no), and
   no row has more than one yes. In {TESTED_ON} the same providers have ordinary rows too.
3. **`Post-Op Q Allergy` is 1 (yes) in half of the rows with an answer.** RGR in both years, knee and hip.
4. **`{SUCCESS}` is often 2 ("A little better") where the joint score is perfect.** RRJ in both years, knee and hip.
5. **`Knee Replacement Post-Op Q Confidence` runs the other way.** NVC in both years. It is 0 ("All of the time") where the other
   answers are good. {knee[1]}
6. **Five columns run the other way, mostly before the operation.** NVC, hip: `Hip Replacement Pre-Op Q` `Sudden Pain`, `Night
   Pain`, `Standing`, `Limping` and `Work`, mostly in the same rows. {" ".join(hip)}

## How to see it

Each line is one filter and one count over all rows of a file, first and repeat operations. In brackets is the share at all
providers that this page does not name. "…" stands for `Knee Replacement` or `Hip Replacement`.

{how_to_see_it(files)}

## What we did

We leave these columns out for these codes in both years. We use everything else in these rows, and we changed no value. On our
site "much better" goes {ours[0]} for knees and {ours[1]} for hips. The evidence is in our repository, in
`research/results/quality.json` under `faults`.

The page of the {TESTED_ON} release gives {official[0]} for knees and {official[1]} for hips as "much better". This column gives
{every[0]} and {every[1]} in the record files, and {sound[0]} and {sound[1]} without {listed(doubtful)}. If the published figures are
counted from it, points 1 and 4 affect them too.

## Two more things we could not explain

- At RRJ, {threes} rows in each file have a 3 in all twelve columns of the joint score after the operation. At all other providers
  together it is {threes_elsewhere}.
- For {TESTED_ON} the files hold more first operations (`Revision Flag` is 0) than the participation file counts second
  questionnaires returned: {listed(more_rows)}.

{links}""")


if __name__ == "__main__":
    print(main())
