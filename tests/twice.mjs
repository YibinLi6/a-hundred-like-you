// Runs all tests as "npm test" does, and then those that failed once more, alone, one file after the other. GitHub's
// computers sometimes stand still for seconds, and among thousands of tests one always loses against that. A mistake of
// ours fails twice, and then the run has failed. It says which tests needed their second try.
//
//   node tests/twice.mjs --test-shard=1/2     with what `node --test` takes

import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { isStarted, ROOT } from "../tools/files.mjs";

const ALL = "tests/**/*.test.{js,mjs}";
/** So many failures are no tired computer any more. */
const MOST = 20;

/**
 * For `node --test --test-reporter`: a line of JSON for every test, [its file, its whole name, whether it passed]. A test knows
 * only where it is written, and that can be a file that others import. Which file was started is told after its tests. For
 * one that broke off there is no name, and for tests that nobody can say the file of there is no file.
 */
export default async function* reporter(source) {
  const above = [];
  let tests = [];
  const linesOf = (file, all) => all.map((one) => `${JSON.stringify([path.relative(ROOT, file), ...one])}\n`).join("");
  for await (const { type, data } of source) {
    if (type === "test:start") above[data.nesting] = data.name;
    if (type === "test:summary" && data.file) yield linesOf(data.file, tests.splice(0));
    if (type !== "test:pass" && type !== "test:fail") continue;
    if (data.skip !== undefined || data.todo !== undefined) continue; // neither of them makes a run fail
    if (data.details?.error?.failureType === "subtestsFailed") continue; // whoever failed in it has a line already
    const passed = type === "test:pass";
    if (!passed && data.nesting === 0 && path.resolve(ROOT, data.name) === data.file) {
      tests = [];
      yield linesOf(data.file, [[null, false]]);
    } else tests.push([[...above.slice(0, data.nesting), data.name].join(" "), passed]);
  }
  for (const one of tests) yield `${JSON.stringify([null, ...one])}\n`;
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

/** Whether everything that failed in a file passes now. A name that nobody finds any more has not passed, nor has a file without a test. */
function passesAlone(file, names) {
  const isWhole = names.includes(null),
    { isGood, results } = runTests(...(isWhole ? [] : names.map(exactly)), file);
  const hasPassed = (name) => results.some(([, other, passed]) => passed && (name === null || other === name));
  return isGood && names.every(hasPassed);
}

function main() {
  const { isGood, results } = runTests(...process.argv.slice(2), ALL);
  if (isGood) return true;
  const failed = results.filter(([, , passed]) => !passed);
  if (failed.length === 0 || failed.length > MOST || failed.some(([file]) => file === null)) return false;
  const files = Map.groupBy(failed, ([file]) => file);
  console.log(`\nA second try, alone, for what failed: ${failed.length} in ${files.size} files`);
  const twice = [];
  for (const [file, tests] of files) {
    const names = tests.map(([, name]) => name),
      passed = passesAlone(file, names);
    for (const name of names) {
      const says = `${file}: ${name ?? "the whole file"}`;
      if (!passed) twice.push(says);
      else if (process.env.GITHUB_ACTIONS) console.log(`::warning title=Passed at its second try::${says}`);
      else console.log(`Passed at its second try: ${says}`);
    }
  }
  for (const one of twice) console.log(`✖ Failed twice: ${one}`);
  return twice.length === 0;
}

if (isStarted(import.meta) && !main()) process.exitCode = 1;
