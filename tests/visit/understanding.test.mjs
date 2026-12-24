// How much of a first message does the page understand without an AI? Ten AI helpers wrote 400 of them. They knew
// what the page asks, and nothing of the questions it can answer. Two readers wrote down for each what a careful
// person hears in it, and a third where the two differed. Chance split them into two halves.
//
// The page was improved with the open half, fixtures/first-messages.json. The other one is the exam. It is packed, so
// that nobody reads it by accident: whoever has read it can improve the page with it, and no longer measure with it.
// So this test says how many messages went wrong there, and never which. review/understanding.md has the figures from
// before and after, and what the page still gets wrong.
//
// The bar may only rise. Whoever makes the page hear more, or invent less, writes the new figures below.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { close } from "../agents/helpers/web.mjs";
import { compare, hearing, openHalf, sealedHalf, sums } from "./helpers/understanding.mjs";

// What was reached on 24 December 2026. heard: goals and wishes at least. invented: things that nobody said at most.
// mistaken: messages with something invented in them. The rest is what a message says about the joint, about whom, about
// their life, and whether somebody needs help today. A false alarm is a number to call that nobody needs.
const BAR = {
  open: { heard: 218, invented: 7, mistaken: 6, wrongJoint: 1, wrongPerson: 1, life: 53, inventedLife: 1, urgent: 12, falseAlarms: 0 },
  sealed: { heard: 158, invented: 54, mistaken: 38, wrongJoint: 1, wrongPerson: 0, life: 24, inventedLife: 7, urgent: 7, falseAlarms: 1 },
};
const AT_LEAST = ["heard", "life", "urgent"];
const HALVES = { open: openHalf, sealed: sealedHalf };
const rows = {}, figures = {};

before(async () => {
  for (const [half, messages] of Object.entries(HALVES)) {
    rows[half] = [];
    for (const said of messages()) rows[half].push({ said, found: compare(said, await hearing(said.text)) });
    const { goals, mistaken, joint, person, life, urgent } = sums(rows[half]);
    figures[half] = {
      heard: goals.right, invented: goals.invented, mistaken, wrongJoint: joint.wrong, wrongPerson: person.wrong,
      life: life.right, inventedLife: life.invented, urgent: urgent.all - urgent.missed, falseAlarms: urgent.invented,
    };
  }
});
after(close);

// What is worse than the bar: "invented: 9 instead of 6".
const worse = (half) => Object.entries(BAR[half]).filter(([what, bar]) => (AT_LEAST.includes(what) ? figures[half][what] < bar : figures[half][what] > bar))
  .map(([what, bar]) => `${what}: ${figures[half][what]} instead of ${bar}`);
const better = (half) => Object.entries(BAR[half]).filter(([what, bar]) => (AT_LEAST.includes(what) ? figures[half][what] > bar : figures[half][what] < bar)).length > 0;

function measure(t, half, details = "") {
  assert.deepEqual(worse(half), [], `the page understands less than it did${details}`);
  if (better(half)) t.diagnostic(`better than the bar, so raise it: ${JSON.stringify(figures[half])}`);
}

test("the page hears at least as much in the open half as it did, and invents no more", (t) => {
  const invented = rows.open.flatMap(({ said, found }) => found.invented.map((what) => `${said.id}: ${what}`));
  measure(t, "open", `. It hears what nobody said in ${invented.join("; ")}`);
});

test("the page hears at least as much in the half that nobody has read, and invents no more", (t) => {
  measure(t, "sealed");
});

// It fails today. review/understanding.md says why, and what the smallest repair is.
test("somebody who sees no point in getting up gets a number to call, however they say it", { todo: "review/understanding.md, 1" }, async () => {
  for (const text of ["I can't see the point of getting up.", "I can't see the point of getting up to be honest."]) assert.equal((await hearing(text)).urgent, "die", text);
});

test("the two halves are of the same size, and no message is in both", () => {
  const [open, sealed] = [openHalf(), sealedHalf()].map((messages) => new Set(messages.map(({ text }) => text)));
  assert.deepEqual([open.size, sealed.size], [200, 200]);
  assert.equal([...open].filter((text) => sealed.has(text)).length, 0);
});
