// What a test may need and a computer may not have. The tests take it as their `skip`: it is false,
// or says what is missing. "npm test" runs this file first, so that nobody finds out only at the end, and
// once more after the tests, because the last lines there only say how many were skipped.

import { existsSync } from "node:fs";
import { inRoot, isStarted } from "../tools/files.mjs";
import { sources } from "../tools/records.mjs";
import { ChromeSession } from "../vendor/conformance/chrome_session.mjs";

/** For tests that count: the files from NHS England. */
export const NEEDS_DATA = (await sources()).files.every(({ file }) => existsSync(inRoot("data", "raw", file))) ? false : 'needs the source data: run "npm run data" first';

function isInstalled(name) {
  try {
    return Boolean(import.meta.resolve(name));
  } catch {
    return false;
  }
}

if (isStarted(import.meta)) {
  if (!isInstalled("playwright-core")) {
    console.error("\nThe tests need one package that is not here yet. Run \"npm ci\", then \"npm test\" again.");
    process.exitCode = 1;
  } else {
    if (NEEDS_DATA) console.log("\nThe files from NHS England are not here yet, so the tests that count are skipped.\nGet them with \"npm run data\", then run \"npm test\" again.");
    if (!ChromeSession.locate(null)) console.log("\nThere is no Chrome here, so the tests in a browser are skipped.\nIf yours isn't in the usual place, put its path into the variable CHROME.");
  }
}
