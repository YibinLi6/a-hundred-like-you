"""Did people whose forms came in late do worse than the others?

    python research/late_forms.py <folder with the two provisional files>

NHS England published 2023/24 twice, first as a provisional release and then as the final one. Forms
that are only in the final release came in later, or were matched to a hospital record later. People
who answer late are the nearest thing we have to people who never answer.

run_all.py does not run this, because it needs two more files. Save them as knee2324.csv and
hip2324.csv in a folder of their own:

    https://files.digital.nhs.uk/8F/444B93/Knee%20Replacement%20Provider%202324.csv
    https://files.digital.nhs.uk/CC/E2EF1F/Hip%20Replacement%20Provider%202324.csv
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd

from common import TESTED_ON, YEARS, by_hospital, catalogue, interval, records, resample_hospitals, write
from who_answers import JOINTS, usual_gap


def fingerprint(rows, columns):
    """All answers of a form as one text. Some numbers are written 14 in one release and 14.000 in the other."""
    return rows[columns].apply(lambda c: c.str.replace(r"\.0+$", "", regex=True)).agg("|".join, axis=1)


def came_late(joint, folder):
    """The rows of 2023/24 with no equal in the provisional release, and how many of that release are gone."""
    rows = records(joint)
    final = rows[rows["Year"] == TESTED_ON]
    keep = catalogue()["rows"]
    first = pd.read_csv(folder / f"{joint}{YEARS[TESTED_ON]}.csv", dtype=str, keep_default_na=False, encoding="utf-8-sig")
    first = first[first[keep["column"]].isin(keep["keep"])]
    # Scores that NHS England works out may change between releases. What the hospital and the patient wrote does not.
    written = [c for c in final if (" Q " in c or c == "Provider Code" or c in catalogue()["traits"]["conditions"]["countOf"])
               and not any(word in c for word in ("Predicted", "Index", "Score", "Profile"))]
    there, now = fingerprint(first, written).value_counts(), fingerprint(final, written)
    seen_before = now.groupby(now).cumcount() < now.map(there).fillna(0)
    return seen_before.index[~seen_before], len(first) - int(seen_before.sum())


def main(folder):
    gap, found = usual_gap(), {}
    for joint in JOINTS:
        rows, (late_rows, gone) = records(joint), came_late(joint, folder)
        year = ((rows["Year"] == TESTED_ON) & gap[joint].notna()).to_numpy()
        late = rows.index.isin(late_rows) & year
        early = year & ~late
        points = gap[joint].fillna(0).to_numpy()
        columns = np.column_stack([points * late, late, points * early, early])
        drawn, total = resample_hospitals(columns, by_hospital(rows["Provider Code"])), columns.sum(axis=0)
        difference = lambda t: t[..., 0] / t[..., 1] - t[..., 2] / t[..., 3]
        found[joint] = {"late": len(late_rows), "in_both_releases": int((rows["Year"] == TESTED_ON).sum()) - len(late_rows),
                        "only_in_the_provisional_release": gone, "late_less_early": round(float(difference(total)), 1),
                        "range": interval(difference(drawn))}
    knee, hip = found["knee"], found["hip"]
    signed = lambda points: f"{points:+.1f}" if points else "0"
    return write(
        "late_forms",
        "People whose forms were added between the provisional and the final release of 2023/24, next to the others of "
        "that year who started out alike. Points out of 100, averaged over the twelve goals of a joint.",
        in_plain_words=[
            f"{knee['late']:,} knee forms and {hip['late']:,} hip forms of {TESTED_ON} were added late.",
            f"People with a late form did not do worse. The difference is {signed(knee['late_less_early'])} points for knees (range "
            f"{knee['range'][0]} to {knee['range'][1]}) and {signed(hip['late_less_early'])} for hips (range {hip['range'][0]} to "
            f"{hip['range'][1]}).",
            "That is some comfort, but it is not proof. People who answer late still answer.",
        ],
        joints=found,
    )


if __name__ == "__main__":
    if len(sys.argv) != 2 or not all((Path(sys.argv[1]) / f"{joint}{YEARS[TESTED_ON]}.csv").exists() for joint in JOINTS):
        sys.exit(__doc__)
    print(main(Path(sys.argv[1])))
