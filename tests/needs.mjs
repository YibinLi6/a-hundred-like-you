// What a test may need and a computer may not have. The tests take it as their `skip`: it is false,
// or says what is missing. After "npm test" this file says it once more, because the last lines
// there only say how many tests were skipped.

import { existsSync } from "node:fs";
import { inRoot, isStarted } from "../tools/files.mjs";
import { sources } from "../tools/records.mjs";

/** For tests that count: the files from NHS England. */
export const NEEDS_DATA = (await sources()).files.every(({ file }) => existsSync(inRoot("data", "raw", file))) ? false : 'needs the source data: run "npm run data" first';

if (isStarted(import.meta) && NEEDS_DATA) {
  console.log("\nThe tests that count were skipped, because the files from NHS England are not here yet.\nGet them with \"npm run data\", then run \"npm test\" again.");
}
