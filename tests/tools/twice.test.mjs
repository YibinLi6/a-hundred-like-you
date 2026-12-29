// The second try of tests/twice.mjs. GitHub's computers run all tests with it, so it decides whether that run is green.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { inRoot } from "../../tools/files.mjs";

const HEAD = `import assert from "node:assert/strict";
import { existsSync, writeFileSync } from "node:fs";
import test, { describe } from "node:test";
/** Fails the first time, as on a computer that stood still. */
function isTired(name) {
  const mark = new URL(name + ".mark", import.meta.url);
  const isFirst = !existsSync(mark);
  writeFileSync(mark, "");
  assert.ok(!isFirst);
}
`;

/** What it says about a file with these tests: { isGood, second: [names], twice: [names] } */
function tryTwice(t, tests) {
  const folder = mkdtempSync(path.join(tmpdir(), "twice-test-")),
    file = path.join(folder, "some.test.mjs");
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  writeFileSync(file, `${HEAD}${tests}`);
  const { NODE_TEST_CONTEXT, GITHUB_ACTIONS, ...env } = process.env; // it is no part of this run, and tells nobody at GitHub
  const { status, stdout, stderr } = spawnSync(process.execPath, [inRoot("tests", "twice.mjs"), file], {
    env,
    encoding: "utf8",
  });
  const after = (words) =>
    stdout
      .split(/\r?\n/)
      .filter((line) => line.startsWith(words))
      .map((line) => line.split("some.test.mjs: ")[1]);
  assert.equal(stderr, "");
  return { isGood: status === 0, second: after("Passed at its second try: "), twice: after("✖ Failed twice: ") };
}

test("whoever was only tired passes at the second try, also when it was a part of a test", (t) => {
  const said = tryTwice(
    t,
    `describe("a group", () => {
      test("with parts", async (t) => {
        await t.test("well", () => {});
        await t.test("tired", () => isTired("part"));
      });
      test("tired", () => isTired("test"));
    });
    test("alone", () => isTired("alone"));`,
  );
  assert.deepEqual(said, { isGood: true, second: ["a group with parts", "a group tired", "alone"], twice: [] });
});

test("a mistake fails twice, and nobody else is blamed for it", (t) => {
  const said = tryTwice(
    t,
    `describe("a group", () => {
      test("wrong with a longer name", () => isTired("longer"));
      test("wrong", () => assert.fail("always"));
      test("with parts", async (t) => {
        await t.test("wrong", () => assert.fail("always"));
        await t.test("tired", () => isTired("part"));
      });
      test("two of one name", () => assert.fail("always"));
      test("two of one name", () => {});
    });`,
  );
  assert.deepEqual(said, {
    isGood: false,
    second: ["a group wrong with a longer name"],
    twice: ["a group wrong", "a group with parts", "a group two of one name"],
  });
});

test("a file that breaks off fails twice, unless it was only tired", (t) => {
  assert.deepEqual(tryTwice(t, `test("well", () => {}); isTired("file");`), {
    isGood: true,
    second: ["the whole file"],
    twice: [],
  });
  assert.deepEqual(tryTwice(t, `test("well", () => {}); throw new Error("always");`), {
    isGood: false,
    second: [],
    twice: ["the whole file"],
  });
});
