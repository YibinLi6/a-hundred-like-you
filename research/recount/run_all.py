"""Runs every script of the recount, side by side, and stops with an error if one of them fails."""

import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCRIPTS = ["codes", "figures", "published", "cells", "unseen", "ranges", "range_rule", "hospitals", "missing", "age", "groups",
           "compared", "rows", "claims", "next_year"]
IS_BUILT = (HERE.parents[1] / "dist" / "local" / "main" / "epoch.json").exists()
LEFT_OUT = [] if IS_BUILT else ["cells", "hospitals", "compared"]  # they need what the hospitals publish, which the build makes


def run(name):
    done = subprocess.run([sys.executable, str(HERE / f"{name}.py")], capture_output=True, text=True, encoding="utf-8")
    return name, done.returncode, done.stdout + done.stderr


with ThreadPoolExecutor(3) as pool:
    results = list(pool.map(run, (name for name in SCRIPTS if name not in LEFT_OUT)))
results += [run("compare"), run("forty")]  # they take what the others found
for name, code, said in results:
    print(f"=== {name}.py\n{said}")
if LEFT_OUT:
    print("Left out: cells.py, hospitals.py and compared.py. They need what the build makes, so run `npm run build` first.")
failed = [name for name, code, _ in results if code]
sys.exit(f"Failed: {', '.join(failed)}" if failed else 0)
