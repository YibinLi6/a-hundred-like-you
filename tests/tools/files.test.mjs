// The helpers that every tool leans on: the lock for builds, and telling whether a file was started.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";
import { alone, inRoot } from "../../tools/files.mjs";

let home;
before(() => { home = mkdtempSync(path.join(tmpdir(), "files-test-")); });
after(() => rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const lockCalled = (name) => path.join(home, `${name}.lock`);
/** The number of a process that ran a moment ago and has ended. */
const numberOfTheDead = () => String(spawnSync(process.execPath, ["-e", ""]).pid);

test("two pieces of work wait for each other", async () => {
  const lock = lockCalled("two");
  const diary = [];
  const work = (name) => alone(lock, async () => {
    diary.push(`${name} begins`);
    await wait(100);
    diary.push(`${name} ends`);
  });
  await Promise.all([work("a"), work("b")]);
  const [first, second] = diary[0].startsWith("a") ? "ab" : "ba";
  assert.deepEqual(diary, [`${first} begins`, `${first} ends`, `${second} begins`, `${second} ends`]);
  assert.equal(existsSync(lock), false);
});

test("a lock is given back when the work fails", async () => {
  const lock = lockCalled("fails");
  await assert.rejects(alone(lock, async () => { throw new Error("It broke."); }), { message: "It broke." });
  assert.equal(existsSync(lock), false);
});

test("a lock that nobody holds any more is taken over", async () => {
  for (const [name, left] of [["ended", numberOfTheDead()], ["same number", String(process.pid)], ["empty", ""]]) {
    const lock = lockCalled(name);
    writeFileSync(lock, left);
    assert.equal(await alone(lock, async () => readFileSync(lock, "utf8")), String(process.pid), name);
  }
});

test("a lock that was made this moment is still empty, and is left alone", async (t) => {
  const { mock } = t.mock.method(console, "log", () => {});
  const lock = lockCalled("new");
  writeFileSync(lock, "");
  let isMine = false;
  const mine = alone(lock, async () => { isMine = true; });
  await wait(150);
  assert.ok(existsSync(lock));
  writeFileSync(lock, String(process.ppid)); // by now the other process has written its number
  await wait(700);
  assert.equal(isMine, false);
  // The number may belong to another program by now. Then somebody has to help, and is told how.
  assert.deepEqual(mock.calls.map(({ arguments: [line] }) => line), [`Waiting for another build (process ${process.ppid}) to finish. If there is none, delete ${lock}`]);
  assert.equal(readFileSync(lock, "utf8"), String(process.ppid));
  rmSync(lock);
  await mine;
  assert.equal(isMine, true);
});

test("a tool notices that it was started, also through a link, and only then", () => {
  const folder = path.join(home, "real");
  mkdirSync(folder);
  const helpers = JSON.stringify(pathToFileURL(inRoot("tools", "files.mjs")));
  writeFileSync(path.join(folder, "tool.mjs"), `import { isStarted } from ${helpers};\nconsole.log(isStarted(import.meta) ? "started" : "only used");\n`);
  writeFileSync(path.join(folder, "user.mjs"), 'import "./tool.mjs";\n');
  symlinkSync(folder, path.join(home, "link"), "junction");
  const says = (...args) => spawnSync(process.execPath, args, { cwd: home, encoding: "utf8" }).stdout.trim();
  assert.equal(says(path.join("real", "tool.mjs")), "started");
  assert.equal(says(path.join("link", "tool.mjs")), "started");
  assert.equal(says(path.join("real", "user.mjs")), "only used");
  assert.equal(says("--input-type=module", "-e", `await import(${JSON.stringify(pathToFileURL(path.join(folder, "tool.mjs")))})`, "a word"), "only used");
});
