// Runs all tests as "npm test" does, and then those that failed once more, alone, one file after the other. GitHub's
// computers sometimes stand still for seconds, and among thousands of tests one always loses against that. A mistake of
// ours fails twice, and then the run has failed. It says which tests needed their second try.
//
//   node tests/twice.mjs --test-shard=1/2     with what `node --test` takes. Without a file it is all of them

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { isStarted, ROOT } from "../tools/files.mjs";

const ALL = "tests/**/*.test.{js,mjs}";
/** More failures than this are no tired computer any more. When one server of a file does not come up, some fifty tests of it fail. */
const MOST = 60;

/**
 * For `node --test --test-reporter`: a line of JSON for every test, [its file, its whole name, whether it passed]. A test knows
 * only where it is written, and that can be a file that others import. Which file was started is told after its tests. For
 * one that broke off there is no name, and for tests that nobody can say the file of there is no file.
 *
 * Where a part of a test has failed (t.test), the line is about the whole test: Node finds no part by its name.
 */
export default async function* reporter(source) {
  const above = [];
  let tests = []; // [[the names of what it stands in, and its own], whether it passed]
  const lineOf = (file, names, passed) => `${JSON.stringify([file, names?.join(" ") ?? null, passed])}\n`;
  const linesOf = (file, all) => all.map((one) => lineOf(path.relative(ROOT, file), ...one)).join("");
  for await (const { type, data } of source) {
    if (type === "test:start") above[data.nesting] = data.name;
    if (type === "test:summary" && data.file) yield linesOf(data.file, tests.splice(0));
    if (type !== "test:pass" && type !== "test:fail") continue;
    if (data.skip !== undefined || data.todo !== undefined) continue; // neither of them makes a run fail
    const passed = type === "test:pass",
      isGroup = data.details?.type === "suite";
    if (isGroup && data.details.error?.failureType === "subtestsFailed") continue; // whoever failed in it has a line already
    if (!passed && data.nesting === 0 && path.resolve(ROOT, data.name) === data.file) {
      tests = [];
      yield linesOf(data.file, [[null, false]]);
      continue;
    }
    const names = [...above.slice(0, data.nesting), data.name];
    const isPart = ([one]) => one.length > names.length && names.every((name, i) => one[i] === name);
    if (!isGroup) tests = tests.filter((one) => !isPart(one)); // its parts have come before it
    tests.push([names, passed]);
  }
  for (const one of tests) yield lineOf(null, ...one);
}

/** :return: { isGood, results }, with the lines of the reporter in `results` */
function runTests(...what) {
  const folder = mkdtempSync(path.join(tmpdir(), "twice-")),
    list = path.join(folder, "results.txt");
  const reporters = ["spec", "stdout", pathToFileURL(import.meta.filename).href, list];
  const flags = reporters.map((one, i) => `--test-reporter${i % 2 ? "-destination" : ""}=${one}`);
  const { status } = spawnSync(process.execPath, ["--test", ...flags, ...what], { cwd: ROOT, stdio: "inherit" });
  const results = readFileSync(list, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  rmSync(folder, { recursive: true });
  return { isGood: status === 0, results };
}

const exactly = (name) => `--test-name-pattern=^${name.replace(/[\\^$.*+?()[\]{}|/]/g, "\\$&")}$`;

/** Which of a file's tests fail again. So does a name that nobody finds any more, and a file without a test. */
function failAgain(file, names) {
  const isWhole = names.includes(null),
    { isGood, results } = runTests(...(isWhole ? [] : names.map(exactly)), file);
  const isRed = results.some(([, , passed]) => !passed);
  const says = (name, whether) => results.some(([, other, passed]) => other === name && passed === whether);
  return names.filter((name) => {
    if (name === null || (!isGood && !isRed)) return !isGood || results.length === 0; // or something beside the tests is broken
    return says(name, false) || !says(name, true);
  });
}

/** `what` is what `node --test` takes. Returns whether all is well in the end. */
function main(what) {
  const { isGood, results } = runTests(...what);
  if (isGood) return true;
  const failed = results.filter(([, , passed]) => !passed);
  if (failed.length === 0 || failed.length > MOST || failed.some(([file]) => file === null)) return false;
  const files = Map.groupBy(failed, ([file]) => file);
  console.log(`\nA second try, alone, for what failed: ${failed.length} in ${files.size} files`);
  const twice = [];
  for (const [file, tests] of files) {
    const names = tests.map(([, name]) => name),
      again = failAgain(file, names);
    for (const name of names) {
      const says = `${file}: ${name ?? "the whole file"}`;
      if (again.includes(name)) twice.push(says);
      else if (process.env.GITHUB_ACTIONS) console.log(`::warning title=Passed at its second try::${says}`);
      else console.log(`Passed at its second try: ${says}`);
    }
  }
  for (const one of twice) console.log(`✖ Failed twice: ${one}`);
  return twice.length === 0;
}

if (isStarted(import.meta)) {
  const what = process.argv.slice(2);
  if (what.every((one) => one.startsWith("-"))) what.push(ALL);
  if (!main(what)) process.exitCode = 1;
}
