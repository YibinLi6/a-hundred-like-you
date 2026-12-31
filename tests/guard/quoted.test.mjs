// What stands in quotation marks was really said: the visitor's own words, or a name the page
// uses. Models change a word on the way, and invent whole quotes.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { quotesIn, settleQuotes } = await load("shared/guard/quoted.js");

// [what the visitor typed, what a model wrote, what the page shows]
const CASES = [
  [
    "I want to kneel in my garden again",
    'I heard "I want to kneel in your garden again".',
    'I heard "I want to kneel in my garden again".',
  ],
  ["I want to kneel in my garden again", 'I heard "kneel in your garden".', 'I heard "kneel in my garden".'],
  [
    "I want to kneel in my garden again",
    "I heard 'kneel in your garden again'.",
    "I heard 'kneel in my garden again'.",
  ],
  ["I want to kneel in my garden again", "I heard “Kneel in the garden”.", "I heard “kneel in my garden”."],
  [
    "Mum can't get her socks on",
    'You wrote "Mum cannot get her socks on".',
    'You wrote "Mum can\'t get her socks on".',
  ],
  [
    "Quiero volver a bajar las escaleras sin miedo",
    'He oído "bajar las escaleras sin tu miedo".',
    'He oído "bajar las escaleras sin miedo".',
  ],
  [
    "Je voudrais me mettre à genoux dans mon jardin",
    "J'ai entendu « me mettre a genoux dans votre jardin ».",
    "J'ai entendu « me mettre à genoux dans mon jardin ».",
  ],
  [
    "Ich möchte wieder in meinem Garten knien",
    "Ich habe „in Ihrem Garten knien“ gehört.",
    "Ich habe „in meinem Garten knien“ gehört.",
  ],
  ["Chcę znowu klękać w moim ogrodzie", "Rozumiem: „klękać w Pani ogrodzie”.", "Rozumiem: „klękać w moim ogrodzie”."],
  ["我想再跪在花园里", "我听到“再跪在花园里”。", "我听到“再跪在花园里”。"],
];

for (const [typed, written, shown] of CASES) {
  test(`"${typed}": ${written}`, () => assert.equal(settleQuotes(written, { visitorText: typed }), shown));
}

test("a quote nobody said loses its marks", () => {
  const visitorText = "I want to kneel in my garden again";
  assert.equal(settleQuotes('You said "my husband left me".', { visitorText }), "You said my husband left me.");
  assert.equal(settleQuotes('A "miracle" cure', { visitorText }), "A miracle cure");
  assert.equal(settleQuotes('"Swim in the garden"', { visitorText: "" }), "Swim in the garden");
});

test("names the page uses keep their marks", () => {
  const names = ["Walk for more than a quarter of an hour", "Keep"];
  assert.equal(
    settleQuotes('The closest question is "walk for more than a quarter of an hour".', { names }),
    'The closest question is "walk for more than a quarter of an hour".',
  );
  assert.equal(settleQuotes('Tap "Keep".', { names }), 'Tap "Keep".');
});

test("a name of the page stays whole, also where the visitor has written something close to it", () => {
  const names = ["How sure is this?", "这个数字有多可靠"];
  for (const [visitorText, said] of [
    [
      "How sure is that number? What is the confidence interval?",
      'There is more under "How sure is this?" on this page.',
    ],
    ["how sure is this", 'There is more under "How sure is this?" on this page.'],
    ["这个数字可靠吗？", "见本页的“这个数字有多可靠”。"],
  ])
    assert.equal(settleQuotes(said, { visitorText, names }), said);
});

test("apostrophes are no quotation marks", () => {
  for (const text of [
    "It's the surgeons' call, isn't it?",
    "Mum's and Dad's hips",
    "l'hanche d'une femme",
    "Don't worry, it doesn't.",
  ])
    assert.equal(settleQuotes(text, { visitorText: "" }), text);
});

test("the words between the marks are always the visitor's own", () => {
  const typed =
    "I'm 71 and live alone. I want to kneel in my garden again and sleep through the night. My knee hurts on the stairs, and I can't do my own shopping.";
  const words = typed
    .toLowerCase()
    .split(/[^\p{L}\p{N}']+/u)
    .filter(Boolean);
  let state = 11;
  const next = (most) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * most);
  };
  const others = ["your", "the", "wants", "to", "garden", "stairs", "again", "she", "banana", "operation", "95%"];
  for (let i = 0; i < 600; i += 1) {
    // A stretch of what they wrote, with some words changed, dropped or added.
    const from = next(words.length - 3);
    const quote = words
      .slice(from, from + 2 + next(7))
      .flatMap(
        (word) =>
          [[word], [word], [word], [word], [], [others[next(others.length)]], [word, others[next(others.length)]]][
            next(7)
          ],
      )
      .join(" ");
    if (!quote) continue;
    const settled = settleQuotes(`I heard "${quote}".`, { visitorText: typed });
    for (const { start, end } of quotesIn(settled))
      assert.ok(typed.includes(settled.slice(start + 1, end - 1)), `${quote} -> ${settled}`);
  }
});
