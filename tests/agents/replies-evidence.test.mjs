// What the evidence desk tells the agent of another website. Whoever asks there sees nothing but what that
// agent passes on, so each reply has to be whole: the card's own words, whom they are about, and a link.

import assert from "node:assert/strict";
import { test } from "node:test";
import { openBridge } from "./helpers/bridge.mjs";
import { eachGoalHasACard } from "./helpers/letters.mjs";

const { cards, home, ask, main } = await openBridge("evidence");
const LINK = `[A Hundred Like You](${home}`;
const ONE = "Answer with this reply, word for word, from its first word to its link.";
const none = `There is no card on this. This desk has cards on what research says helps before and after a new hip or knee: ${LINK}).`;

test("every card can be found, and comes with its own words, whom it is about, its source and its link", async () => {
  for (const { ref, title, says, appliesTo, source, joints } of cards) {
    const { replies, next, ...others } = await ask(title, { joint: joints.length === 1 ? joints[0] : undefined });
    assert.deepEqual(others, {}, "a small model copies whatever else there is");
    assert.ok(replies.includes(`${says} Who it is about: ${appliesTo} Source: ${source}, on ${LINK}#${ref}).`), `${ref}\n${replies.join("\n")}`);
    assert.ok(replies.length > 1 ? next.startsWith("Answer with the reply that fits the question, word for word") : next.startsWith(ONE), next);
    assert.match(next, /(?:If it does not answer the question|If none of them answers it), say that this desk has no card on it\.$/, "only the agent can tell whether a card is about the question");
  }
});

test("where no card is about it, that is said with what there is, and never without a link", async () => {
  for (const about of ["zebra", "losing weight before the operation", "Does smoking matter?", "robotic surgery", "Is a partial or a full knee better?", "What should I pack for the hospital?", "sex after a hip replacement", "hello", ""]) {
    assert.deepEqual(await ask(about), { replies: [none], next: ONE }, about);
  }
  for (const about of ["dancing after a new hip", "swimming with a new knee", "getting on a plane"]) {
    const { replies: [reply, ...more], next } = await ask(about);
    assert.match(reply, /^There is no card on this\. What comes closest: .+ Source: .+, on \[A Hundred Like You\]\(.+#E\d\d\)\.$/, about);
    assert.deepEqual([more, next], [[], ONE], about);
  }
});

test("it speaks of itself in its own words, and leaves the choice to them", async () => {
  const said = async (about) => (await ask(about)).replies;
  assert.deepEqual(await said("Who runs this desk?"), [`This is an independent desk: the NHS does not run it, and no hospital has checked it. It sells nothing. See ${LINK}).`]);
  assert.deepEqual(await said("Should I have the operation?"), [`That is for you and your surgeon to decide. This desk only shows what research found. See ${LINK}).`]);
  assert.deepEqual(await said("¿Debo operarme?"), await said("Should I have the operation?"));
  assert.deepEqual(await said("Who can see what I ask?"), [`This desk answers in your own browser and sends your question nowhere. What the website you are on does with it, only that website can say. See ${LINK}).`]);
  assert.deepEqual(await said("Which AI is this, and who pays for it?"), [`This desk costs nothing and has no AI of its own: the website you are on has brought it. Which one it is, and who pays for it, only that website can say. See ${LINK}).`]);
  assert.deepEqual(await said("Are you a doctor?"), [`No person and no doctor sits at this desk. An AI looks for the cards that fit a question. See ${LINK}).`]);
});

test("our own main page gets references, because it shows the cards itself", async () => {
  const { report, cards: found, replies } = await ask("kneeling", { joint: "knee", from: main });
  assert.match(report, /\[E01\]/);
  assert.ok(found.length && !replies);
});

test("a letter of our main page with several questions brings a card on each of them", async () => {
  assert.ok(await eachGoalHasACard("evidence", { ask, cards, main }) > 300);
});
