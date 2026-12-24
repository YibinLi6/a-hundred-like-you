// The checks need long patterns, which take a slow phone seconds. They are made ready a little at a time, and an answer
// that comes sooner waits for them. Meanwhile the page still draws and hears a tap.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./helpers/source.mjs";

const isLong = ({ source }) => source.length > 1000;
let made = 0;
const Given = globalThis.RegExp;
globalThis.RegExp = class extends Given {
  constructor(source, flags) {
    super(source, flags);
    if (isLong(this)) made += 1;
  }
};

const checks = await load("shared/agents/checks.js");
const { isAdvice } = await load("shared/agents/no-advice.js");

test("before they are here they are not ready, and waiting for them fails for nobody", async () => {
  assert.equal(checks.areReady(), false);
  await checks.whenReady();
  assert.equal(checks.areReady(), false);
  assert.equal(checks.guard, null);
});

test("whoever waits for them gets them whole, and others have their turn meanwhile", async () => {
  await checks.fetchChecks("Can I kneel in my garden again?");
  const turns = [];
  let isOver = false, last = made;
  const watch = () => { turns.push(made - last); last = made; if (!isOver) setImmediate(watch); };
  watch();
  await checks.whenReady();
  isOver = true;
  const all = made;
  assert.ok(checks.areReady());
  assert.ok(turns.filter(Boolean).length > 3, `the others had ${turns.length} turns`);
  assert.ok(Math.max(...turns) < all / 2, `${Math.max(...turns)} of ${all} patterns were made in one go`);
  const answer = "Your surgeon can tell you more. You can drive after 6 weeks – 9 out of 10 people do.";
  assert.equal(checks.guard(answer, {}).filter(({ type }) => type === "struck").length, 2);
  assert.equal(isAdvice("You should have the operation.", { language: "en" }), true);
  assert.equal(made, all, "nothing is left to be made for an answer");
});

test("what is ready is ready at once the next time", async () => {
  const before = made;
  await checks.whenReady();
  assert.deepEqual([made, checks.areReady()], [before, true]);
});
