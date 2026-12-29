// "How many people like me can kneel again?" Whoever asks for a figure that we have gets it from the page, by code and
// without an AI, and the figure of nothing else.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { prepareFigure } = await load("sites/main/js/route/figures.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { learn } = await load("sites/main/js/sentences.js");

/** What the page says to a question of somebody who has the answer for kneeling in front of them. */
async function toldTo(asked) {
  const { visit } = await openVisit({
    words: ["I want to kneel in my garden again and sleep through the night with my new knee."],
  });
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
const figuresIn = (text) =>
  [...text.matchAll(/\[(count|everyone):([a-z-]+)\]/g)].map(([, whose, id]) => `${whose}:${id}`);

test('"again" next to something people do is no second operation', async () => {
  for (const asked of [
    "My surgeon said 9 out of 10 can kneel again. Is that right?",
    "The surgeon who replaced it says most kneel again. How many do?",
  ]) {
    assert.deepEqual(figuresIn(await toldTo(asked)), ["count:knee-kneel", "everyone:knee-kneel"], asked);
  }
  for (const asked of [
    "How many had to be operated on again?",
    "My surgeon said some have to be opened up again. How many is that?",
    "What share need it replacing again?",
  ]) {
    assert.deepEqual(figuresIn(await toldTo(asked)), ["everyone:knee-again"], asked);
  }
});

test("whoever asks about themselves, or about somebody else, gets the same figure as one who asks how many", async () => {
  for (const asked of [
    "Can I kneel after the operation?",
    "Will I ever kneel again?",
    "¿Puedo arrodillarme después de la operación?",
    "¿Podré volver a arrodillarme?",
    "手术后我还能跪吗？",
  ]) {
    const told = await toldTo(asked);
    assert.deepEqual(figuresIn(told), ["count:knee-kneel"], asked);
    assert.match(told, /not what will happen to you|no lo que le pasará a usted|不代表您会怎样/, asked);
  }
  for (const asked of [
    "My mum is 82, can she still climb stairs?",
    "Mi madre tiene 82 años, ¿todavía puede subir escaleras?",
    "我妈妈82岁，她还能爬楼梯吗？",
  ]) {
    assert.deepEqual(figuresIn(await toldTo(asked)), ["everyone:knee-stairs"], asked);
  }
  // This one asks when, and the recovery desk knows.
  for (const asked of ["Can I shower after the operation?", "¿Puedo ducharme después de la operación?"])
    assert.equal(await toldTo(asked), "", asked);
});

test("the place where somebody kneels or walks is not what they ask about", async () => {
  for (const asked of [
    "Will I be able to kneel in my garden again?",
    "How many people can kneel in the garden?",
    "¿Podré arrodillarme en mi huerto otra vez?",
    "¿Cuánta gente puede arrodillarse en el jardín?",
    "我还能在花园里跪下吗？",
  ]) {
    assert.deepEqual(figuresIn(await toldTo(asked)), ["count:knee-kneel"], asked);
  }
  assert.deepEqual(figuresIn(await toldTo("Will I be able to climb the steps to my church?")), [
    "everyone:knee-stairs",
  ]);
});

test("somebody else's figure gets ours next to it", async () => {
  for (const asked of [
    "My surgeon said 9 out of 10 can kneel again. Is that right?",
    "Mi cirujano dice que 9 de cada 10 pueden volver a arrodillarse. ¿Es verdad?",
    "医生说十个人里九个能重新跪下，对吗？",
    "网上说手术后九成的人能跪，是真的吗？",
  ]) {
    const told = await toldTo(asked);
    assert.deepEqual(figuresIn(told), ["count:knee-kneel", "everyone:knee-kneel"], asked);
    assert.match(told, /how the other figure was counted|cómo se calculó la otra cifra|那个数字是怎么算出来的/, asked);
  }
});

test("how many fail, and how many go wrong, are figures that we have", async () => {
  for (const asked of ["How many operations fail?", "¿Cuántas operaciones salen mal?", "手术失败的有多少？"]) {
    assert.deepEqual(figuresIn(await toldTo(asked)), ["everyone:knee-better"], asked);
  }
  for (const asked of ["How many go wrong?", "What can go wrong?"]) {
    assert.deepEqual(
      figuresIn(await toldTo(asked)),
      ["wound", "urine", "allergy", "bleeding", "readmitted", "again"].map((id) => `everyone:knee-${id}`),
      asked,
    );
  }
});

test("of two figures, the one that is there for people like them is said for them", async () => {
  assert.deepEqual(figuresIn(await toldTo("How many can kneel again, and how many need another operation?")), [
    "count:knee-kneel",
    "everyone:knee-again",
  ]);
});
