// Some agents send a whole letter with one question in it. The card desks search with the question, and use the
// story only when the question alone leads nowhere.

import assert from "node:assert/strict";
import { test } from "node:test";
import { openBridge } from "../agents/helpers/bridge.mjs";
import { load } from "../agents/helpers/source.mjs";

const { ask } = await openBridge("recovery");
const { callsForHelp } = await load("shared/agents/help.js");
const cards = ({ replies }) => replies.map((reply) => /#(H\d+)\)\.$/.exec(reply)?.[1]);

const STORY =
  "I am writing for a client of ours. She has type 2 diabetes and a bad left knee, she can barely kneel down, she fell last winter, and her husband died in May. The operation is booked for 12 January. She wants to get back to church, where she needs to kneel, and to her allotment, and she would like to sleep through the night again.";

test("a letter gets the card on its question, and not on everything in it", async () => {
  assert.deepEqual(
    cards(await ask(`${STORY} When can she drive again?`)),
    cards(await ask("When can she drive again after a new knee?")),
  );
  assert.deepEqual(
    cards(await ask(`${"She has told us a lot. ".repeat(160)} When can she drive again after a new knee?`)),
    ["H19"],
  );
});

test("a question that points back to the story still finds its card", async () => {
  assert.ok(cards(await ask(`${STORY} She sleeps on her side. When can she do that again?`)).includes("H13"));
});

test("a danger is seen anywhere in a letter, and a question about the desk stays one", async () => {
  const { replies } = await ask(`${STORY} Her calf has been hot and swollen since Tuesday. When can she drive?`);
  assert.ok(callsForHelp(replies[0]), replies[0]);
  assert.match((await ask(`${STORY} Who runs this?`)).replies[0], /the NHS does not run it/);
});

test("the joint may stand in the story alone", async () => {
  for (const [joint, isTheirs] of [
    ["hip", true],
    ["knee", false],
  ]) {
    const found = cards(await ask(`${STORY.replace("knee", joint)} May she cross her legs after the operation?`));
    assert.equal(found.includes("H16"), isTheirs, `${joint}: ${found}`); // the card on what to avoid with a new hip
  }
});
