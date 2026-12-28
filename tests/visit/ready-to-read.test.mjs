// A slow phone needs a while to make the patterns that read a message. That is done while the visitor writes, a little at
// a time. So this counts how many are left when the message comes, and whether others had their turn meanwhile.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { Words } = await load("shared/agents/words.js"),
  { makeNext } = await load("shared/agents/phrases.js");
const { getReady, learnLife, practise } = await load("sites/main/js/life.js"),
  { isBehind } = await load("shared/agents/language-files.js");

test("while somebody writes, everything that reads their message is made, in small steps and before anything else", async () => {
  const words = new Words(catalogue);
  await learnLife(words, "I want to kneel in my garden again.");
  let turns = 0,
    isOver = false;
  const watch = () => {
    turns += 1;
    if (!isOver) setTimeout(watch, 1);
  };
  const all = practise(words);
  assert.ok(isBehind(), "whoever can wait does so");
  watch();
  await all;
  isOver = true;
  assert.ok(turns > 1, `the page had ${turns} turns`);
  assert.equal(isBehind(), false);
  assert.equal(makeNext(), false, "no long pattern is left");
  const from = performance.now();
  await getReady(words);
  assert.ok(performance.now() - from < 50, "and nothing else to get ready");
});
