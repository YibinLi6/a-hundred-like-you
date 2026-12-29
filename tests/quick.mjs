// "npm run test:quick": every test that needs neither a browser nor the files from NHS England, for somebody who has a
// minute. They need no package either, so this works right after a clone. "npm test" runs all tests.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { run } from "node:test";
import { dot } from "node:test/reporters";
import { filesIn, inRoot } from "../tools/files.mjs";

/** Whoever needs something that a computer may not have imports one of these two. */
const NEEDS = ["chrome.mjs", "needs.mjs"].map((name) => inRoot("tests", name));
const IMPORTS = /\b(?:from|import)\s*\(?\s*"(\.[^"]+)"/g;

/** All files that a file imports, and those that they import. */
function importsOf(file, known = new Set()) {
  if (known.has(file) || !existsSync(file)) return known;
  known.add(file);
  for (const [, other] of readFileSync(file, "utf8").matchAll(IMPORTS))
    importsOf(path.resolve(path.dirname(file), other), known);
  return known;
}

const all = (await filesIn(inRoot("tests")))
  .filter((name) => /\.test\.m?js$/.test(name))
  .map((name) => inRoot("tests", name));
const files = all.filter((file) => !NEEDS.some((one) => importsOf(file).has(one)));

const begun = performance.now();
let counts;
const tests = run({ files, concurrency: true });
tests.on("test:summary", (summary) => {
  if (!summary.file) counts = summary.counts;
});
for await (const text of tests.compose(dot)) process.stdout.write(text);

const failed = counts.tests - counts.passed - counts.skipped - counts.todo,
  took = `${counts.tests} tests in ${files.length} files, ${Math.round((performance.now() - begun) / 1000)} seconds`;
console.log(failed ? `\n✖ ${failed} failed. ${took}.` : `\n✔ All passed: ${took}.`);
console.log(
  `The other ${all.length - files.length} files need Chrome or the files from NHS England: "npm test" runs them, too.`,
);
if (failed) process.exitCode = 1;
