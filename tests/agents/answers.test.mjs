// What the recovery desk's cards say to a question: their own sentences, and never half of a warning.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, read } from "./helpers/source.mjs";

const { learnAsks } = await load("shared/agents/asks.js");
const { answersFrom, findCards } = await load("shared/agents/cards.js");
const { sentencesOf } = await load("shared/agents/caption.js");
const { learnTopics, topicsIn } = await load("shared/agents/topics.js");
const { Words } = await load("shared/agents/words.js");
await learnTopics();
await learnAsks();

const catalogue = JSON.parse(read("shared/catalogue/catalogue.json"));
const file = JSON.parse(read("sites/recovery/cards.json"));
const CARDS = Array.isArray(file) ? file : file.cards;
const count = (text) => text.split(/\s+/).length;

function ask(text, options) {
  const words = new Words(catalogue);
  words.hear(text);
  return answersFrom(findCards(CARDS, words, { joint: words.jointIn(text) ?? undefined, about: text }), words, text, options);
}

// Every card, asked about each of its topics and situations, and about nothing in particular.
const EVERY = CARDS.flatMap((card) => ["", card.title, ...card.topics].flatMap((request) => [false, true].map((isBrief) => ({ card, request, isBrief, said: answersFrom([card], new Words(catalogue), request, { isBrief })[0].text }))));

test("a card answers in its own words, in their order", () => {
  for (const { card, request, said } of EVERY) {
    const onCard = [...sentencesOf(card.says), ...sentencesOf(card.limits)];
    const at = sentencesOf(said).map((sentence) => onCard.indexOf(sentence));
    assert.ok(at.length && at.every((place, i) => place >= 0 && (i === 0 || place > at[i - 1])), `${card.ref} "${request}": ${said}`);
    assert.doesNotMatch(said, /^(?:It|They|That|This|If it|Do the same)\b/, `${card.ref} "${request}"`);
  }
});

test("what is normal at first never stands without what is not", () => {
  const warns = CARDS.filter(({ says }) => /\b(?:111|999)\b/.test(says));
  assert.ok(warns.length > 4);
  for (const { card, request, said } of EVERY) if (warns.includes(card) && /\bnormal\b/.test(said)) assert.match(said, /\b(?:111|999)\b/, `${card.ref} "${request}": ${said}`);
});

test("signs that need a call are told from the first one on", () => {
  for (const { card, said } of EVERY.filter((one) => one.card.when === "urgent" && !one.isBrief)) assert.match(said, /^Call 999.* 111 |^Call 999.*Do the same/, card.ref);
});

test("an answer is short", () => {
  for (const { card, request, isBrief, said } of EVERY) {
    if (sentencesOf(said).length > 1 && !/\bnormal\b/.test(said)) assert.ok(count(said) <= (isBrief ? 30 : 50), `${card.ref} "${request}": ${count(said)}`);
  }
});

test("what a card says about the other joint is left out", () => {
  const { text } = ask("When can people carry shopping again after a new hip?").find(({ ref }) => ref === "H18");
  assert.doesNotMatch(text, /knee/);
  assert.match(text, /new hip/);
  assert.doesNotMatch(ask("When can people carry shopping again after a new knee?").find(({ ref }) => ref === "H18").text, /hip/);
});

test("it is the part of the card that they asked about", () => {
  for (const [text, ref, part] of [
    ["Is it safe to kneel on a new knee? My friend was told never to.", "H21", /after 3 months/],
    ["What do I need ready at home? I live on my own", "H04", /tell your hospital early that you live alone/],
    ["When can I drive again after a new hip?", "H19", /at least 6 weeks/],
    ["Should I use a stick at first?", "H17", /without a stick after about 6 weeks/],
    ["Bath or shower?", "H12", /after 48 hours/],
    ["The tablets make me dizzy", "H09", /dizzy, sick or constipated/],
    ["I'm constipated", "H15", /ask about a laxative/],
    ["¿Cuándo puedo volver a conducir?", "H19", /at least 6 weeks/],
    ["Wann werden die Fäden gezogen?", "H10", /after about 10 days/],
  ]) {
    const [first] = ask(text);
    assert.equal(first.ref, ref, text);
    assert.match(first.text, part, text);
  }
});

test("two things asked get two cards, and one thing gets one", () => {
  const refs = (text) => ask(text).map(({ ref }) => ref);
  assert.deepEqual(refs("What do I need ready at home? I live on my own"), ["H04", "H03"]);
  assert.deepEqual(refs("When can I drive, and when can I go back to work?").toSorted(), ["H19", "H20"]);
  for (const text of ["When can I drive again?", "How do I look after the wound?", "How long will I be in hospital?"]) assert.equal(refs(text).length, 1, text);
  assert.ok(topicsIn("Who looks after my mum?").includes("looking after") && !topicsIn("How do I look after the wound?").includes("looking after"));
});
