"""Makes every file in research/results again, and every page that is written from them, from the published records.

    python research/run_all.py            everything
    python research/run_all.py tests      a part of it: tests, figures, hospitals or pages

The first three parts don't need each other and can run side by side, about a minute each. `pages` needs all three. This needs
Python 3.12, the packages in research/requirements.txt, and the six files of records, which `npm run data` downloads.
"""
import os
import sys
import time

# One thread per process: the work is split between processes, and more threads would only get in the way.
os.environ.setdefault("OMP_NUM_THREADS", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

try:
    import against_model
    import age
    import ai_alone
    import ai_alone_page
    import ai_asks_us
    import ai_asks_us_page
    import alone
    import common
    import direct_counts
    import fault_report
    import hospital_spread
    import one_liar
    import quality
    import ranges
    import readme
    import rule
    import than_before
    import unseen_year
    import watch_out
    import way_of_asking
    import who_answers
    import without_us
    import years_together
except ModuleNotFoundError as missing:
    sys.exit(f"Python can't find {missing.name}. Install what this needs, then try again:\n"
             "    python -m pip install -r research/requirements.txt")

PARTS = {
    "tests": [rule, against_model, unseen_year, ranges, ai_alone, ai_asks_us],
    "figures": [direct_counts, years_together, than_before, age, alone, who_answers, quality],
    "hospitals": [way_of_asking, hospital_spread, one_liar],
    "pages": [watch_out, fault_report, ai_alone_page, ai_asks_us_page, without_us, readme],
}


def main(asked):
    if set(asked) - set(PARTS):
        sys.exit(f"Ask for {', '.join(PARTS)}, or for nothing to get everything:\n    python research/run_all.py tests")
    absent = common.missing_records()
    if absent:
        sys.exit("These files of records are not there yet:\n" + "\n".join(f"    {file}" for file in absent)
                 + "\nRun `npm run data` in the project folder. It downloads them from NHS England. Then try again.")
    start = time.perf_counter()
    for part in [script for name, scripts in PARTS.items() if name in (asked or PARTS) for script in scripts]:
        since = time.perf_counter()
        part.main()
        print(f"{part.__name__:16} {time.perf_counter() - since:5.1f} seconds", flush=True)
    print(f"Done in {time.perf_counter() - start:.0f} seconds. The results are in {common.RESULTS}")


if __name__ == "__main__":
    main(sys.argv[1:])
