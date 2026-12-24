// What a test may need and a computer may not have. The tests take it as their `skip`: it is false,
// or says what is missing. After "npm test" this file says it once more, because the last lines
// there only say how many tests were skipped.

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { inRoot, isStarted } from "../tools/files.mjs";
import { sources } from "../tools/records.mjs";

/** For tests that count: the files from NHS England. */
export const NEEDS_DATA = (await sources()).files.every(({ file }) => existsSync(inRoot("data", "raw", file))) ? false : 'needs the source data: run "npm run data" first';

/** For the desk in Python: the name of a Python that has the one package it needs. PYTHON can say which one to take. */
export const findPython = () => [process.env.PYTHON, "python3", "python"].find((name) => name && spawnSync(name, ["-c", "import sys, cryptography; sys.exit(sys.version_info < (3, 10))"]).status === 0);
export const NEEDS_PYTHON = 'needs Python 3.10 or later with one package: run "pip install cryptography" first';

if (isStarted(import.meta)) {
  if (NEEDS_DATA) console.log("\nThe tests that count were skipped, because the files from NHS England are not here yet.\nGet them with \"npm run data\", then run \"npm test\" again.");
  if (!findPython()) console.log("\nThe tests of the desk in Python were skipped. They need Python 3.10 or later and one package.\nGet it with \"pip install cryptography\", then run \"npm test\" again.");
}
