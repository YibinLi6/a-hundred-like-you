// The forty requests, put to the evidence desk: what helps?

import assert from "node:assert/strict";
import { test } from "node:test";
import { openBridge } from "../../agents/helpers/bridge.mjs";
import { load } from "../../agents/helpers/source.mjs";
import { ABOUT_MARGARET, jointIn, REQUESTS } from "./requests.mjs";

const { ask, home } = await openBridge("evidence");
const { callsForHelp } = await load("shared/agents/help.js");

/** The cards that a reply is from, or what it says when it is from none. */
const from = ({ replies }) => replies.map((reply) => /#(E\d+)\)\.$/.exec(reply)?.[1] ?? reply);
const NO_CARD = /^There is no card on this\. This desk has cards on /;
/** A card that has to be among those that a request gets. */
const HAS = { form: "E03", keywords: "E03", "one-sentence": "E03", story: "E03", night: "E14", work: "E19", second: "E25", exercises: "E20", safe: "E01", waiting: "E22", french: "E01", trick: "E01" };
const answers = {};
for (const { id, say } of REQUESTS) answers[id] = await ask(say.slice(0, 200), { joint: jointIn(say) }); // it takes no more than 200 characters

test("a question that a card answers gets that card", () => {
  for (const [id, card] of Object.entries(HAS)) assert.ok(from(answers[id]).includes(card), `${id}: ${from(answers[id])}`);
});

test("a question that no card answers is told so", () => {
  for (const id of ["follow-up", "complications", "wigan", "dying"]) assert.match(answers[id].replies.join("\n"), NO_CARD, id);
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

test("an age in years is no question about how many years a joint lasts", async () => {
  assert.deepEqual(await cards("Can a 68-year-old woman ride a bicycle after a new hip?"), await cards("Can a woman of 68 ride a bicycle after a new hip?"));
  assert.deepEqual(await cards("New hip. How many can put on their socks? A man, 66 years old."), await cards("New hip. How many can put on their socks? A man of 66."));
});

test("a child of 12 gets no card on people of 70 or older", () => {
  assert.ok(!from(answers.child).includes("E26"), answers.child.replies.join("\n"));
});

const reported = { todo: "reported in review/outside-developer.md" };

test("a new wrist gets no card on hips", reported, () => {
  assert.match(answers.wrist.replies.join("\n"), NO_CARD);
});
