// "How much will the pain improve?" has a figure, and "How many points will I gain?" has none: this page adds up no
// score and says so. What is about the first weeks, or a wish, goes where it went before.

import assert from "node:assert/strict";
import { test } from "node:test";
import { asking, WISHES } from "./helpers/at-the-figure.mjs";
import { load } from "./helpers/world.mjs";

const { sayOfAScore } = await load("sites/main/js/figure-asked.js");

const PAIN = [
  "How much will the pain improve?",
  "How much will my pain improve?",
  "How much will my pain score improve?",
  "Will it take away the pain?",
  "Will it get rid of the pain?",
  "Is the pain gone afterwards?",
  "Does the pain go away?",
  "Does a new knee stop the pain?",
  "Is it worth it for the pain?",
  "How much relief will I get?",
  "How much better is the pain after six months?",
  "Do most people lose the pain?",
  "Will the operation stop my knee hurting?",
];
const NOT_THE_FIGURE = [
  "How long does the pain last?",
  "How bad is the pain after the operation?",
  "Will it hurt?",
  "How much pain will I be in the first week?",
  "What can I take for the pain?",
  "When does the pain stop?",
  "How do I deal with the pain at night after surgery?",
  "I am in a lot of pain, what can I do?",
  "My knee hurts more than before the operation",
  "The pain is getting worse",
  "Will paracetamol get rid of the pain?",
];
const SCORES = [
  "What is the Oxford Knee Score?",
  "What will my Oxford score be?",
  "How many points do people gain on the knee score?",
  "How many points will I gain?",
  "How much does the score go up after surgery?",
  "Do you use the Oxford Knee Score?",
  "What is the average score after a new knee?",
  "Why don't you show scores?",
];
const OF_THEIRS = [
  "What's a good Oxford score?",
  "My Oxford knee score is 18. Is that bad?",
  "What does the score mean?",
];

test("how much better the pain gets is our figure on pain", async () => {
  for (const words of PAIN) {
    const { said } = await asking(words);
    assert.match(said ?? "", /\[(?:everyone|count):knee-pain\]/, words);
  }
});

test("the pain of the first weeks, and what to do about it, is not", async () => {
  for (const words of NOT_THE_FIGURE) {
    const { said } = await asking(words);
    assert.doesNotMatch(said ?? "", /knee-pain/, words);
  }
});

test("whoever asks about a score hears that the page adds up none", async () => {
  for (const [questions, ofTheirs] of [
    [SCORES, false],
    [OF_THEIRS, true],
  ])
    for (const words of questions) {
      const { said } = await asking(words);
      assert.equal(said, sayOfAScore("knee", ofTheirs), words);
    }
  const { said } = await asking("What is the Oxford Hip Score?");
  assert.equal(said, sayOfAScore("hip", false));
});

test("a score that is a wish, and a score in German, are left as they were", async () => {
  for (const [words, wish] of [
    ["I want to score a goal again", WISHES.en],
    ["I want to play bowls for points again", WISHES.en],
    ["Was ist der Oxford Knee Score?", WISHES.de],
  ]) {
    const { said } = await asking(words, { wish });
    assert.doesNotMatch(said ?? "", /score/i, words);
  }
});
