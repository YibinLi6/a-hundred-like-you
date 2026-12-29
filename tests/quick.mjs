// "npm run test:quick": every test that needs neither a browser nor the files from NHS England. With 16 processors that takes
// two minutes. They need no package either, so this works right after a clone. "npm test" runs all tests.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { run } from "node:test";
import { inspect } from "node:util";
import { filesIn, inRoot, ROOT } from "../tools/files.mjs";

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
const known = []; // what still fails and is marked `todo`: it is named, and doesn't make the run fail
for await (const { type, data } of run({ files, concurrency: true })) {
  if (type === "test:summary" && data.file) process.stdout.write("."); // one for each file
  if (type === "test:summary" && !data.file) ({ counts } = data);
  if (type !== "test:fail") continue;
  const { name, file, line, todo, details } = data;
  if (todo !== undefined) known.push(name);
  else if (details.error.failureType !== "subtestsFailed")
    console.log(
      `\n✖ ${name}\n  ${path.relative(ROOT, file)}:${line}\n${inspect(details.error.cause ?? details.error)}`,
    );
}

const bad = counts.tests - counts.passed - counts.skipped - counts.todo,
  took = `in ${files.length} files, ${Math.round((performance.now() - begun) / 1000)} seconds`;
console.log(
  `\n\nThe other ${all.length - files.length} files need Chrome or the files from NHS England: "npm test" runs them, too.`,
);
for (const name of known) console.log(`Known to fail still: ${name}`);
console.log(bad ? `✖ ${bad} of ${counts.tests} tests failed ${took}.` : `✔ ${counts.passed} tests passed ${took}.`);
if (bad) process.exitCode = 1;
