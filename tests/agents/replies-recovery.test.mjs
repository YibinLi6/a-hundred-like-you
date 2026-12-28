// What the recovery desk tells the agent of another website. On our own pages code looks for signs that need
// a call before any agent reads a question. Here nobody has done so, and somebody may ask with a swollen calf.

import assert from "node:assert/strict";
import { test } from "node:test";
import { openBridge } from "./helpers/bridge.mjs";
import { eachGoalHasACard } from "./helpers/letters.mjs";
import { load } from "./helpers/source.mjs";

const { cards, home, ask, main } = await openBridge("recovery");
const { callsForHelp } = await load("shared/agents/help.js");
const { readReply } = await load("sites/desk/js/other-desks.js");
const LINK = `[A Hundred Like You](${home}`;
const { PASS_ON } = await load("shared/agents/for-others.js");

test("every card can be found, and comes with sentences of its own, whose they are, and its link", async () => {
  for (const { ref, title, says, source, joints } of cards) {
    const { replies } = await ask(title, { joint: joints.length === 1 ? joints[0] : undefined });
    const reply = replies.find((one) => one.endsWith(`on ${LINK}#${ref}).`));
    assert.ok(reply, `${ref}\n${replies.join("\n")}`);
    const [own, whose] = reply.split(" Source: ");
    assert.ok(own && whose.startsWith(source), reply);
    for (const sentence of own.split(/(?<=[.!?]) (?=[A-Z])/))
      assert.ok(
        `${says} ${cards.find((card) => card.ref === ref).limits ?? ""}`.includes(sentence),
        `${ref}: ${sentence}`,
      );
  }
});

test("a sign that needs a call gets the call, in the language of the question, before anything else", async () => {
  for (const about of [
    "My chest hurts since the operation.",
    "My calf is swollen and hurts since the hip operation.",
    "Mum has a fever and her new knee is hot and swollen.",
    "Me duele el pecho desde la operación.",
    "Mein Bein ist seit der Operation heiß und geschwollen und ich habe Fieber.",
    "Je n'arrive plus à respirer depuis l'opération.",
    "Mi fa male il petto dopo l'operazione.",
    "Dói-me o peito desde a operação.",
    "Od operacji boli mnie w klatce piersiowej.",
    "De la operație mă doare în piept.",
    "Ameliyattan beri göğsüm ağrıyor.",
    "手术后我胸口疼。",
  ]) {
    const { replies, next } = await ask(about);
    assert.ok(replies.length === 1 && callsForHelp(replies[0]), `${about}\n${replies.join("\n")}`);
    assert.equal(next, PASS_ON, about);
  }
});

test("with the call comes the way to the card with all signs, for the joint they have", async () => {
  const {
    replies: [hip],
  } = await ask("My calf is swollen and hurts since the hip operation.");
  assert.ok(hip.endsWith(` More on this: [After a new hip: signs that need a call at once](${home}#H02).`), hip);
  assert.deepEqual(
    (await ask("My chest hurts since the operation.", { joint: "hip" })).replies.map((reply) => reply.includes("#H01")),
    [false],
    "the agent knew the joint",
  );
  const {
    replies: [both],
  } = await ask("My chest hurts since the operation.");
  assert.ok(both.endsWith(`(${home}#H01), [After a new hip: signs that need a call at once](${home}#H02).`), both);
  const {
    replies: [alone],
  } = await ask("I want to die.");
  assert.ok(alone.includes("116 123") && !alone.includes("]("), alone);
});

test("somebody who asks which signs to look out for gets the card, not a notice", async () => {
  for (const about of [
    "What are the signs of a blood clot after a knee replacement?",
    "When should I call for help after a knee operation?",
  ]) {
    const { replies } = await ask(about);
    assert.ok(
      replies.some((reply) => reply.endsWith(`${LINK}#H01).`)),
      replies.join("\n"),
    );
    assert.ok(
      replies.every((reply) => !reply.startsWith("You mentioned")),
      about,
    );
  }
});

test("it asks one thing back, and an answer to that brings one card and no other question", async () => {
  const first = await ask("What should somebody who lives alone get ready before a new knee?");
  assert.equal(first.question, "Do you have stairs at home?");
  assert.match(first.next, /Then end with the question, word for word\.$/);
  assert.ok(first.replies[0].endsWith(`${LINK}#H04).`), first.replies[0]);
  for (const about of ["There are stairs at home.", "Yes, they have stairs at home."]) {
    const second = await ask(about);
    assert.deepEqual(
      [Object.keys(second), second.replies.length, second.replies[0].endsWith(`${LINK}#H08).`)],
      [["replies", "next"], 1, true],
      about,
    );
  }
  assert.equal(
    (await ask("When can I drive?", { back: "job" })).question,
    "Do you have a job to go back to?",
    "its own agent says what it wants to know",
  );
  assert.equal((await ask("When can I drive?", { back: "nothing" })).question, undefined);
  for (const about of [
    "My chest hurts since the operation.",
    "When should I call for help after a knee operation?",
    "zebra?",
    "Who runs this desk?",
    "Should I have the operation?",
  ]) {
    const { replies, question, next } = await ask(about);
    assert.deepEqual([replies.length > 0, question, /Then end with/.test(next)], [true, undefined, false], about);
  }
});

test("a letter of our main page with several questions brings a card on each of them", async () => {
  assert.ok((await eachGoalHasACard("recovery", { ask, cards, main })) > 300);
});

test("a hospital's desk can read every kind of reply", async () => {
  const read = async (about) =>
    readReply(
      "recovery",
      (await ask(about)).replies[0].replaceAll(home, "https://recovery.test/"),
      "https://recovery.test/",
    );
  assert.deepEqual(await read("zebra"), { text: "The recovery desk has nothing on that.", url: null });
  assert.match(
    (await read("When may I drive?")).text,
    /^The recovery desk says: The NHS says to wait at least 6 weeks .+ That is from NHS, .+\.$/,
  );
  assert.deepEqual(await read("climbing a ladder"), { text: "The recovery desk has nothing on that.", url: null });
  assert.deepEqual(await read("Who runs this desk?"), {
    text: "The recovery desk says: This is an independent desk: the NHS does not run it, and no hospital has checked it. It sells nothing.",
    url: "https://recovery.test/",
  });
  assert.match(
    (await read("My chest hurts since the operation.")).text,
    /^The recovery desk says: You mentioned chest pain\. If that is happening now, call 999 or go to A&E\./,
  );
  for (const reply of ["Anything. See [us](https://elsewhere.test/).", "Anything.", ""])
    assert.equal(readReply("recovery", reply, "https://recovery.test/"), null, reply);
});
