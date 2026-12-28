// The words on the cards: easy to read, in the house style, and nothing the sources don't show.

import assert from "node:assert/strict";
import { test } from "node:test";
import { CLAIMS, claimsIn } from "./claims.mjs";
import { gradeOf, sentencesOf, syllablesIn, wordsOf } from "./reading.mjs";
import { cards, evidence, wordsOn } from "./shelf.mjs";

const GRADE = 8;
const LONGEST_SENTENCE = 25;

const NOT_HERE = [
  [/[—–]/, "a dash"],
  [/!/, "an exclamation mark"],
  [/[…*_#<>[\]{}]/, "a sign that isn't a word"],
  [/%/, "a percentage, where we say how many of 100"],
  [/\bpatients?\b/i, "patients, where we say people"],
  [
    /\b(?:unlock|empower|journey|seamless|leverage|cutting-edge|revolutionary|holistic|state-of-the-art|game-chang\w*)/i,
    "a marketing word",
  ],
  [
    /\b(?:randomi[sz]ed|cohort|efficacy|intervention|statistically|significant(?:ly)?|arthroplasty|post-?operative|pre-?operative|baseline|outcomes?|adverse)\b/i,
    "a word from a research paper",
  ],
  [/\b(?:color|center|exercize|practicing|aging|mom)\b/i, "an American spelling"],
];

/** Words that give the credit to what was done. "Gave way" is about a knee. */
const CREDIT =
  /\b(?:helped|got|gave(?! way)|made|eased|matters?|mattered|improved|worked|reduced|cut|sped|brought|prevented|cured|caused)\b/i;

test("the measure reads words the way people say them", () => {
  const known = {
    knee: 1,
    walked: 1,
    metres: 2,
    stitches: 2,
    trial: 2,
    medicine: 3,
    operated: 4,
    physiotherapist: 6,
    "A&E": 3,
    GP: 2,
    "hospital's": 3,
  };
  for (const [word, syllables] of Object.entries(known)) assert.equal(syllablesIn(word), syllables, word);
  assert.deepEqual(wordsOf("Call 999 after 3.5 hours."), [
    "Call",
    "nine",
    "nine",
    "nine",
    "after",
    "three",
    "point",
    "five",
    "hours",
  ]);
  assert.deepEqual(sentencesOf("Is it safe? Ask first."), ["Is it safe?", "Ask first."]);
  assert.ok(Math.abs(gradeOf("The cat sat on the mat.") - -1.45) < 0.01, "a known sentence has a known grade");
  assert.ok(
    gradeOf("Postoperative rehabilitation interventions demonstrated heterogeneous functional improvements.") > 20,
  );
});

test(`what a card says and asks reads at grade ${GRADE} or lower`, () => {
  for (const card of cards)
    for (const field of ["says", "ask"]) {
      const grade = gradeOf(card[field]);
      assert.ok(grade <= GRADE, `${card.ref} ${field} reads at grade ${grade.toFixed(2)}: ${card[field]}`);
    }
});

test(`no sentence has more than ${LONGEST_SENTENCE} words`, () => {
  for (const card of cards)
    for (const [field, text] of wordsOn(card))
      for (const sentence of sentencesOf(text)) {
        const words = sentence.split(/\s+/).length;
        assert.ok(words <= LONGEST_SENTENCE, `${card.ref} ${field} has a sentence of ${words} words: ${sentence}`);
      }
});

test("every card keeps to the house style", () => {
  for (const card of cards)
    for (const [field, text] of wordsOn(card))
      for (const [pattern, name] of NOT_HERE) {
        assert.doesNotMatch(text, pattern, `${card.ref} ${field} has ${name}`);
      }
});

test("no card makes a claim that its sources don't bear out", () => {
  for (const card of cards)
    for (const [field, text] of wordsOn(card)) assert.deepEqual(claimsIn(text), [], `${card.ref} ${field}`);
});

test("a title and a first sentence give credit only where groups were drawn by lot", () => {
  assert.match("Planning the way back to work early got people back sooner", CREDIT);
  const others = evidence.cards.filter(({ strength }) => !/\btrials?\b/.test(strength));
  assert.ok(others.length > 0);
  for (const { ref, title, says } of others)
    for (const text of [title, sentencesOf(says)[0]]) {
      assert.doesNotMatch(text, CREDIT, `${ref} rests on no trial, so it can only say what was seen`);
    }
});

test("each forbidden claim is still recognised", () => {
  for (const { claim, bad } of CLAIMS)
    for (const sentence of bad) {
      assert.ok(
        claimsIn(sentence).some((found) => found.claim === claim),
        `"${sentence}" should be caught as: ${claim}`,
      );
    }
});
