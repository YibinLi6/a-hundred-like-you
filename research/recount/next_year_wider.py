"""The test planned in research/NEXT-YEAR.md, once more, with the wider ranges that the page shows since 1 January 2027.

    python research/recount/next_year_wider.py --test     after next_year.py --test. It needs the same two files

Only the ranges are others: results/next_year_figures_wider.json, which widths.py wrote down. The figures, the test and what
counts as failed are those of next_year.py, and the goals that it left out are left out here.
"""

import json
import sys

from next_year import NEW, RESULTS, YEARS, save, tell, tried

if __name__ == "__main__" and "--test" in sys.argv:
    first = RESULTS / "next_year.json"
    if not first.exists():
        sys.exit("Run next_year.py --test first. Its result is the one that the plan asks for.")
    without = json.loads(first.read_text(encoding="utf-8"))["goals left out"]
    told = json.loads((RESULTS / "next_year_figures_wider.json").read_text(encoding="utf-8"))
    YEARS.append(NEW)  # before the first file is read
    result = {"goals left out": without, **tried({goal: shown for goal, shown in told.items() if goal not in without}, NEW)}
    save("next_year_wider", result)
    tell("2025/26, with the wider ranges", result)
elif __name__ == "__main__":
    print(__doc__)
