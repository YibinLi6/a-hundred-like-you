"""Makes every file in research/results, research/README.md and research/faults.md again, from the published records.

    python research/run_all.py

This takes about a minute. It needs Python 3.12, the packages in research/requirements.txt, and
the four files of records, which `npm run data` downloads.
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
    import alone
    import common
    import direct_counts
    import fault_report
    import hospital_spread
    import quality
    import readme
    import rule
    import watch_out
    import who_answers
except ModuleNotFoundError as missing:
    sys.exit(f"Python can't find {missing.name}. Install what this needs, then try again:\n"
             "    python -m pip install -r research/requirements.txt")

PARTS = [direct_counts, rule, against_model, age, alone, hospital_spread, quality, who_answers, watch_out, fault_report, readme]


def main():
    absent = common.missing_records()
    if absent:
        sys.exit("These files of records are not there yet:\n" + "\n".join(f"    {file}" for file in absent)
                 + "\nRun `npm run data` in the project folder. It downloads them from NHS England. Then try again.")
    start = time.perf_counter()
    for part in PARTS:
        since = time.perf_counter()
        part.main()
        print(f"{part.__name__:16} {time.perf_counter() - since:5.1f} seconds", flush=True)
    print(f"Done in {time.perf_counter() - start:.0f} seconds. The results are in {common.RESULTS}")


if __name__ == "__main__":
    main()
