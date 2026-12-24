// "How many people like me can kneel again?" Whoever asks for a figure that we have gets it from the page, by code and
// without an AI, and the figure of nothing else.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { knownAnswer, prepareFigure } = await load("sites/main/js/route.js");
const { learn } = await load("sites/main/js/sentences.js");

/** What the page says to a question of somebody who has the answer for kneeling in front of them. */
async function toldTo(asked) {
  const { visit } = await openVisit({ words: ["I want to kneel in my garden again and sleep through the night with my new knee."] });
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  tapAll(visit);
  await visit.answer("knee-kneel");
  visit.go("answer", "knee-kneel");
  visit.say(asked);
  await Promise.all([learn(visit.finder.language), visit.finder.learn(asked)]);
  await prepareFigure(visit);
  return knownAnswer(visit, { named: [], askedAt: new Set(), whichAi: "" }) ?? "";
}

/** The questions whose figures a text holds, and whose figures they are: "count" is for people like the visitor. */
const figuresIn = (text) => [...text.matchAll(/\[(count|everyone):([a-z-]+)\]/g)].map(([, whose, id]) => `${whose}:${id}`);

test("\"again\" next to something people do is no second operation", async () => {
  for (const asked of ["My surgeon said 9 out of 10 can kneel again. Is that right?", "The surgeon who replaced it says most kneel again. How many do?"]) {
    assert.deepEqual(figuresIn(await toldTo(asked)), ["count:knee-kneel"], asked);
  }
  for (const asked of ["How many had to be operated on again?", "My surgeon said some have to be opened up again. How many is that?", "What share need it replacing again?"]) {
    assert.deepEqual(figuresIn(await toldTo(asked)), ["everyone:knee-again"], asked);
  }
});

test("of two figures, the one that is there for people like them is said for them", async () => {
  assert.deepEqual(figuresIn(await toldTo("How many can kneel again, and how many need another operation?")), ["count:knee-kneel", "everyone:knee-again"]);
});
