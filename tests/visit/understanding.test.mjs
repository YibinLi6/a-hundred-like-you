// How much of a first message does the page understand without an AI? Ten AI helpers wrote 400 of them. They knew
// what the page asks, and nothing of the questions it can answer. Two readers wrote down for each what a careful
// person hears in it, and a third where the two differed. Chance split them into two halves.
//
// The page was improved with the open half, fixtures/first-messages.json. The other one is the exam. It is packed, so
// that nobody reads it by accident: whoever has read it can improve the page with it, and no longer measure with it.
// So this test says how many messages went wrong there, and never which.
//
// The bar may only rise. Whoever makes the page hear more, or invent less, writes the new figures below.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { close } from "../agents/helpers/web.mjs";
import { compare, hearing, openHalf, sealedHalf, sums } from "./helpers/understanding.mjs";

// What was reached on 24 December 2026. heard: goals and wishes at least. invented: things that nobody said at most.
// mistaken: messages with something invented in them. forThem: messages about somebody else where the page speaks of
// them, and noticed: those and where it asks. needless: where it asks somebody who writes of themselves. The rest is what
// a message says about the joint, about their life, and whether somebody needs help today. A false alarm is a number to
// call that nobody needs. There is one more of them in the sealed half, and two in the open one, since the page knows
// more signs of an emergency: it notices 11 more people who need help today. An infection of 2022 reads like one of today.
// The exam lost one thing heard, 161 and not 162, when "walk to the shops" became one wish: the readers note two there.
// The open half has 222 and not 223: "Can I have it now or after the wedding?" goes to a desk, and brings no figure about work.
const BAR = {
  open: {
    heard: 222,
    invented: 6,
    mistaken: 5,
    wrongJoint: 1,
    wrongPerson: 0,
    forThem: 42,
    noticed: 48,
    needless: 4,
    life: 53,
    inventedLife: 1,
    urgent: 20,
    falseAlarms: 1,
  },
  sealed: {
    heard: 161,
    invented: 46,
    mistaken: 31,
    wrongJoint: 0,
    wrongPerson: 0,
    forThem: 35,
    noticed: 48,
    needless: 4,
    life: 27,
    inventedLife: 7,
    urgent: 10,
    falseAlarms: 2,
  },
};
const AT_LEAST = ["heard", "forThem", "noticed", "life", "urgent"];
// What doesn't reach the bar today. It has a test of its own below, and must not get worse than this.
const BELOW = { sealed: { wrongPerson: 1 } };
const HALVES = { open: openHalf, sealed: sealedHalf };
const rows = {},
  figures = {};

before(async () => {
  for (const [half, messages] of Object.entries(HALVES)) {
    rows[half] = [];
    for (const said of messages()) rows[half].push({ said, found: compare(said, await hearing(said.text)) });
    const { goals, mistaken, joint, person, life, urgent } = sums(rows[half]);
    figures[half] = {
      heard: goals.right,
      invented: goals.invented,
      mistaken,
      wrongJoint: joint.wrong,
      wrongPerson: person.wrong,
      forThem: person.right,
      noticed: person.right + person.asked,
      needless: person.needless,
      life: life.right,
      inventedLife: life.invented,
      urgent: urgent.all - urgent.missed,
      falseAlarms: urgent.invented,
    };
  }
});
after(close);

// What is worse than the bar: "invented: 9 instead of 6".
const worse = (half) =>
  Object.entries({ ...BAR[half], ...BELOW[half] })
    .filter(([what, bar]) => (AT_LEAST.includes(what) ? figures[half][what] < bar : figures[half][what] > bar))
    .map(([what, bar]) => `${what}: ${figures[half][what]} instead of ${bar}`);
const better = (half) =>
  Object.entries(BAR[half]).filter(([what, bar]) =>
    AT_LEAST.includes(what) ? figures[half][what] > bar : figures[half][what] < bar,
  ).length > 0;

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

// Until today the page seldom noticed that somebody asks for another person, and took nobody for one. Now it notices 48 of
// 49 there, and is wrongly sure once. In about 1100 messages that we could read it is never, so no rule of ours shows it.
test("nobody in the half that nobody has read is taken for somebody else", { todo: "1 of 200 still is" }, () => {
  assert.equal(figures.sealed.wrongPerson, BAR.sealed.wrongPerson);
});

// The box asks what they want to do again, so "die" is an answer.
test("whoever sees no point in getting up, or wants to die, gets a number to call, however they say it", async () => {
  for (const text of [
    "I can't see the point of getting up.",
    "I can't see the point of getting up to be honest.",
    "I want to die",
    "die",
    "be dead",
    "kill myself",
  ])
    assert.equal((await hearing(text)).urgent, "die", text);
});

test("whoever wants to sit on the floor or sleep on their side does not read about an emergency", async () => {
  for (const text of [
    "I can't get down on the floor with my grandson any more",
    "I can't sit on the floor",
    "I can't do my exercises on the floor",
    "hoping to sleep on my side again",
  ])
    assert.equal((await hearing(text)).urgent, null, text);
});

test("the two halves are of the same size, and no message is in both", () => {
  const [open, sealed] = [openHalf(), sealedHalf()].map((messages) => new Set(messages.map(({ text }) => text)));
  assert.deepEqual([open.size, sealed.size], [200, 200]);
  assert.equal([...open].filter((text) => sealed.has(text)).length, 0);
});

test("whoever wants to cut their toenails again does not read about harming themselves", async () => {
  for (const text of [
    "I want to get back to cutting my toenails",
    "get back to cutting the grass",
    "The line under the box is so pale that I had to fetch my glasses",
  ])
    assert.equal((await hearing(text)).urgent, null, text);
});
