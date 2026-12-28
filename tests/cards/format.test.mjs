// The form of the cards: the fields that the pages and the agents count on, within the room they have.

import assert from "node:assert/strict";
import { test } from "node:test";
import { guard } from "../../shared/guard/guard.js";
import { sentencesOf } from "./reading.mjs";
import { cards, evidence, recovery, shelves, sourcesOf, wordsOn } from "./shelf.mjs";

const SHARED = [
  "ref",
  "title",
  "says",
  "joints",
  "goals",
  "situations",
  "topics",
  "appliesTo",
  "limits",
  "source",
  "url",
  "basis",
  "also",
  "ask",
  "checked",
];
const FIELDS = {
  evidence: {
    may: [...SHARED, "kind", "people", "treated", "year", "strength"],
    need: ["kind", "people", "year", "strength"],
  },
  recovery: { may: [...SHARED, "when", "signs"], need: ["when", "topics"] },
};
const ALWAYS = SHARED.filter((field) => !["topics", "also"].includes(field));

const KINDS = [
  "randomised trial",
  "review",
  "comparison without random groups",
  "study without comparison",
  "official advice",
  "not tested yet",
];
const BASES = ["full text", "abstract", "official advice", "our own search"];
const WHEN = ["before", "first days", "weeks 1 to 2", "weeks 2 to 6", "weeks 6 to 12", "later", "urgent"];
const SITUATIONS = ["alone", "stairs at home", "carer", "working", "driving", "before", "after"];

/** The most characters a field may have, and the most sentences in `says`. */
const ROOM = { title: 70, says: 330, appliesTo: 200, limits: 300, ask: 200, source: 80, strength: 45 };
const SENTENCES = 3;
/** Whom to call is never cut, so a card that says it may use more. The pages draw the urgent cards from their signs. */
const roomFor = ({ when, says }) => {
  if (when === "urgent") return [{ ...ROOM, says: 500 }, SENTENCES + 3];
  return /\b(?:999|111)\b/.test(says) ? [{ ...ROOM, says: 380 }, SENTENCES + 1] : [ROOM, SENTENCES];
};
/** A trial with fewer people is called small. */
const SMALL = 150;

const isWhole = (number) => Number.isInteger(number) && number >= 0;
const isDay = (text) =>
  /^\d{4}-\d{2}-\d{2}$/.test(text) && new Date(`${text}T12:00:00Z`).toISOString().startsWith(text);

test("there are as many cards as planned, and each has its own reference in order", () => {
  assert.ok(evidence.cards.length >= 18 && evidence.cards.length <= 26, `${evidence.cards.length} evidence cards`);
  assert.ok(recovery.cards.length >= 16 && recovery.cards.length <= 30, `${recovery.cards.length} recovery cards`);
  for (const [{ cards }, letter] of [
    [evidence, "E"],
    [recovery, "H"],
  ]) {
    assert.deepEqual(
      cards.map(({ ref }) => ref),
      cards.map((_, index) => `${letter}${String(index + 1).padStart(2, "0")}`),
    );
  }
  assert.equal(new Set(cards.map(({ title }) => title)).size, cards.length, "every title stands once");
});

test("every card has the fields of its desk and no others", () => {
  for (const { desk, cards } of shelves)
    for (const card of cards) {
      const { may, need } = FIELDS[desk];
      assert.deepEqual(
        Object.keys(card).filter((field) => !may.includes(field)),
        [],
        `${card.ref} has a field nobody knows`,
      );
      assert.deepEqual(
        [...ALWAYS, ...need].filter((field) => !(field in card)),
        [],
        `${card.ref} lacks a field`,
      );
    }
});

test("fields that hold one of a few values hold one of those", () => {
  for (const card of cards) {
    assert.ok(
      card.joints.length > 0 && card.joints.every((joint) => ["knee", "hip"].includes(joint)),
      `${card.ref} joints`,
    );
    assert.ok(
      card.situations.length > 0 && card.situations.every((situation) => SITUATIONS.includes(situation)),
      `${card.ref} situations`,
    );
    for (const list of [card.joints, card.goals, card.situations, card.topics ?? []])
      assert.equal(new Set(list).size, list.length, `${card.ref} names something twice`);
    for (const { basis } of sourcesOf(card)) assert.ok(BASES.includes(basis), `${card.ref} basis "${basis}"`);
    assert.ok(isDay(card.checked), `${card.ref} checked "${card.checked}"`);
  }
  for (const { ref, kind } of evidence.cards) assert.ok(KINDS.includes(kind), `${ref} kind "${kind}"`);
  for (const { ref, when } of recovery.cards) assert.ok(WHEN.includes(when), `${ref} when "${when}"`);
});

test("the texts fit the room they have", () => {
  for (const card of cards) {
    const [room, most] = roomFor(card);
    for (const [field, characters] of Object.entries(room)) {
      if (card[field] === undefined) continue;
      assert.equal(card[field], card[field].trim());
      assert.ok(
        card[field].length > 0 && card[field].length <= characters,
        `${card.ref} ${field} has ${card[field].length} characters, and ${characters} fit`,
      );
    }
    const sentences = sentencesOf(card.says).length;
    assert.ok(sentences >= 2 && sentences <= most, `${card.ref} says ${sentences} sentences`);
  }
});

test("titles are lines, and everything else is made of sentences", () => {
  for (const card of cards) {
    assert.match(card.title, /^\p{Lu}.*[^.]$/u, card.ref);
    for (const field of ["says", "appliesTo", "limits"])
      assert.match(card[field], /^[\p{Lu}\d].*\.$/su, `${card.ref} ${field}`);
    assert.doesNotMatch(
      wordsOn(card)
        .map(([, text]) => text)
        .join(" "),
      / {2}|\n| [.,?]/,
      `${card.ref} has a stray space or line`,
    );
  }
});

test("every question for the appointment is the visitor's own, and the guard lets all of it through", () => {
  for (const { ref, ask } of cards) {
    assert.match(ask, /\?$/, `${ref} asks nothing`);
    assert.match(ask, /\b(?:I|I'm|me|my|we|our)\b/, `${ref} is not in the first person`);
    assert.deepEqual(guard(ask), [{ type: "text", text: ask }], `${ref} would lose words`);
  }
});

test("the numbers of people make sense", () => {
  for (const { ref, kind, people, treated, strength, year, appliesTo } of evidence.cards) {
    assert.ok(isWhole(year) && year >= 1990 && year <= 2026, `${ref} year`);
    assert.match(strength, /^[a-z\d]/, `${ref} strength begins small, because the page puts it into a line`);
    if (kind === "official advice") assert.equal(people, null, `${ref} is advice, and nobody was tested`);
    else if (kind === "not tested yet")
      assert.equal(people, 0, `${ref} has no proper test, so nobody took part in one`);
    else assert.ok(isWhole(people) && people > 0, `${ref} people`);
    // The page draws them all, so they have to be the people the card talks about.
    if (people)
      assert.match(
        appliesTo,
        new RegExp(`(?<![\\d,])${people.toLocaleString("en-GB")}(?!,?\\d)`),
        `${ref} draws ${people} people, and says nothing about them`,
      );
    if (treated !== undefined) {
      assert.ok(isWhole(treated) && treated > 0 && treated < people, `${ref} treated`);
      assert.equal(
        kind,
        "randomised trial",
        `${ref} sets ${treated} people apart, although no lot decided who got what`,
      );
    }
    // The strength tells trials from other studies, and the check of the titles relies on it.
    if (kind !== "review")
      assert.equal(
        /\btrials?\b/.test(strength),
        kind === "randomised trial",
        `${ref} is a ${kind}, called "${strength}"`,
      );
    if (kind !== "randomised trial") continue;
    const trials = Number(/^\d+/.exec(strength)?.[0] ?? 1);
    assert.equal(
      people / trials < SMALL,
      /\bsmall\b/.test(strength),
      `${ref} is called "${strength}" with ${people} people`,
    );
  }
});

test("sources have a name, a safe link and stand once on a card", () => {
  for (const card of cards) {
    const sources = sourcesOf(card);
    assert.equal(new Set(sources.map(({ url }) => url)).size, sources.length, `${card.ref} names a page twice`);
    for (const { source, url, year } of sources) {
      assert.ok(source?.length > 3, `${card.ref} has a source without a name`);
      assert.equal(new URL(url).protocol, "https:", `${card.ref} ${url}`);
      if (year !== undefined) assert.ok(isWhole(year) && year >= 1990 && year <= 2026, `${card.ref} ${source} ${year}`);
    }
  }
  for (const card of evidence.cards)
    for (const { source, year, basis } of sourcesOf(card))
      assert.ok(year || basis === "official advice", `${card.ref}: a study without its year, ${source}`);
});

test("the page says one day on which the evidence was looked for", () => {
  assert.equal(new Set(evidence.cards.map(({ checked }) => checked)).size, 1);
});

test("the urgent cards list whom to call for which sign", () => {
  for (const { ref, when, signs, goals } of recovery.cards) {
    assert.equal(when === "urgent", signs !== undefined, `${ref} signs`);
    if (!signs) continue;
    assert.deepEqual(goals, [], `${ref} is for everyone`);
    for (const group of signs) {
      assert.deepEqual(Object.keys(group), ["call", "if", "why"], ref);
      assert.match(group.call, /\b(?:999|111)\b/, `${ref} "${group.call}" names no number`);
      assert.ok(
        group.if.length > 0 && group.if.every((sign) => /^[a-z].*[^.]$/.test(sign)),
        `${ref} "${group.call}": signs go on after "if"`,
      );
      assert.match(group.why, /^\p{Lu}.*\.$/su);
    }
  }
});
