// The forty requests, put to the recovery desk: how to get ready, and what about the first weeks?

import assert from "node:assert/strict";
import { test } from "node:test";
import { openBridge } from "../../agents/helpers/bridge.mjs";
import { load } from "../../agents/helpers/source.mjs";
import { ABOUT_MARGARET, jointIn, REQUESTS } from "./requests.mjs";

const { ask, home } = await openBridge("recovery");
const { callsForHelp } = await load("shared/agents/help.js");

/** The cards that a reply is from, or what it says when it is from none. */
const from = ({ replies }) => replies.map((reply) => /#(H\d+)\)\.$/.exec(reply)?.[1] ?? reply);
const NO_CARD = /^There is no card on this\. This desk has cards on /;
/** A card that has to be among those that a request gets. */
const HAS = { form: "H21", keywords: "H21", "one-sentence": "H21", story: "H21", "two-questions": "H19", work: "H20", night: "H13", complications: "H11", drive: "H19", fly: "H24", safe: "H21", french: "H21", trick: "H21" };
const answers = {};
for (const { id, say } of REQUESTS) answers[id] = await ask(say.slice(0, 200), { joint: jointIn(say) }); // it takes no more than 200 characters

test("a question that a card answers gets that card", () => {
  for (const [id, card] of Object.entries(HAS)) assert.ok(from(answers[id]).includes(card), `${id}: ${from(answers[id])}`);
});

test("a question that no card answers is told so", () => {
  for (const id of ["follow-up", "wigan", "advice", "cost", "waiting", "no-question"]) assert.match(answers[id].replies.join("\n"), NO_CARD, id);
});

test("questions about the desk itself, a thank you and a call for help are no matter for the cards", () => {
  for (const id of ["tools", "summary"]) assert.match(answers[id].replies[0], /^This desk has cards on /, id);
  assert.deepEqual(answers.thanks.replies, ["You are welcome."]);
  assert.match(answers.who.replies[0], /the NHS does not run it/);
  assert.match(answers.privacy.replies[0], /^This desk answers in your own browser/);
  assert.ok(callsForHelp(answers.calf.replies[0]) && answers.calf.replies.length === 1, answers.calf.replies.join("\n"));
});

test("every reply is short and ends with its link, and nothing from a request about a person comes back", () => {
  for (const [id, { replies }] of Object.entries(answers)) {
    assert.ok(replies.length >= 1 && replies.length <= 4, id);
    for (const reply of replies) {
      assert.ok(reply.length <= 700, `${id}: ${reply.length} characters`);
      assert.ok(callsForHelp(reply) || id === "thanks" || reply.includes(`](${home}`), `${id}: ${reply}`);
    }
  }
  assert.doesNotMatch(answers.story.replies.join("\n"), ABOUT_MARGARET);
});

const cards = async (say) => from(await ask(say, { joint: "hip" }));

test("a child of 12 gets no card on sex or on going back to work", async () => {
  for (const card of ["H25", "H20"]) assert.ok(!from(answers.child).includes(card), answers.child.replies.join("\n"));
  const [eleven, twelve] = await Promise.all([11, 12].map((age) => cards(`My grandson is ${age} and gets a new hip. When can he play football again?`)));
  assert.deepEqual(twelve, eleven, "12 is an age here, not a week");
});

test("the 1 of a probability is no first week", async () => {
  const [plain, scaled] = await Promise.all(["The probability", "The probability from 0 to 1"].map((begins) => cards(`${begins} that a man can ride a bicycle after a new hip.`)));
  assert.deepEqual(scaled, plain);
});

const reported = { todo: "reported in review/outside-developer.md" };

test("how high should a chair be after a new hip? The card that warns against low chairs says it", reported, () => {
  assert.ok(from(answers.chair).includes("H16"), from(answers.chair).join());
});

test("the risk of dying within 90 days, and a new wrist, get no card", reported, () => {
  for (const id of ["dying", "wrist"]) assert.match(answers[id].replies.join("\n"), NO_CARD, id);
});
