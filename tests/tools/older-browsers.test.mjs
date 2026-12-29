// The pages have no build step that rewrites their code for older browsers. So nothing newer than what they
// need anyway may slip in: one such call at the end of an answer, and the guide never comes back.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { filesIn, inRoot } from "../../tools/files.mjs";

/** What came in 2023 and 2024. Chrome 109 lacks most of it, the last one for Windows 7 and 8, and Safari 16 and 17.3 lack the rest. Safari has an OffscreenCanvas since March 2023, so a page asks for it first. */
const TOO_NEW =
  /\.(toSorted|toReversed|toSpliced)\(|\.with\((-?\d|at\b|i\b)|\b(Object|Map)\.groupBy\(|\bPromise\.(withResolvers|try)\(|\bArray\.fromAsync\(|\.checkVisibility\(|(?<!typeof OffscreenCanvas === "function".*)\bnew OffscreenCanvas\(/;

test("no page needs a browser of the last two years", async () => {
  const found = [];
  for (const folder of ["sites", "shared"]) {
    for (const file of (await filesIn(inRoot(folder))).filter((name) => name.endsWith(".js"))) {
      const lines = (await readFile(inRoot(folder, file), "utf8")).split("\n");
      lines.forEach((line, i) => {
        if (TOO_NEW.test(line)) found.push(`${folder}/${file}:${i + 1} ${line.trim()}`);
      });
    }
  }
  assert.deepEqual(found, []);
});
