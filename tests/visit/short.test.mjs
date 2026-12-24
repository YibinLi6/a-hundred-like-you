// Many first messages are a few words long, and typed in a hurry: "be independent", "what are my chances of dancing
// again?" Whoever answers the box that shortly still says what matters, and what our figures can answer needs no desk.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { close } from "../agents/helpers/web.mjs";
import { hearing } from "./helpers/understanding.mjs";

after(close);

const holds = async (cases) => {
  for (const [text, goals, wishes = 0] of cases) {
    const heard = await hearing(text);
    assert.deepEqual([heard.goals.map(({ topic }) => topic).sort(), heard.unasked.length, heard.questions], [goals, wishes, []], text);
  }
};

test("a few words are an answer, also when a desk has a card on one of them", () => holds([
  ["get off the painkillers", ["pain"]], ["go to the toilet by myself", ["stand"]], ["get rid of this wretched stick", ["limp"]],
  ["be independent", [], 1], ["look after myself", [], 1], ["stay in my own house", [], 1], ["stay active", [], 1],
]));

test("a normal life, or to feel young again, is to feel better", () => holds([
  ["I want to live a normal life", ["better"]], ["I'd love to feel 40 again", ["better"]], ["have an active life again", ["better"]],
]));

test("whoever asks for their chances gets our figure, and whoever asks about a time gets a desk", async () => {
  await holds([
    ["What are my chances of getting up the stairs without a stick?", ["limp", "stairs"]],
    ["How likely am I to be free of pain?", ["pain"]], ["Do many people regret it?", ["result"]], ["what are the odds of an infection", ["wound"]],
  ]);
  for (const text of ["How many weeks until I can walk without crutches?", "How many people can walk without a stick after a month?", "When do people get back to driving?", "How likely is it that a new hip lasts 20 years?"]) {
    const { goals, questions } = await hearing(text);
    assert.deepEqual([goals, questions.length], [[], 1], text);
  }
});

test("to run a race is no job, and to run a shop is one", () => holds([
  ["I'd like to run a 10k", [], 1], ["I run a flower shop", ["work"]], ["I run my own business", ["work"]], ["Could I still run?", [], 1],
]));

test("what nobody was asked about, a desk may have a card on: running, for one", async () => {
  const { goals, unasked, questions } = await hearing("Can I run a half marathon after a new knee?");
  assert.deepEqual([goals.length, unasked.length, questions.length], [0, 1, 1]);
});

test("a stay in hospital, an order to the AI and to be short of breath are no wishes", async () => {
  for (const text of ["stay in hospital", "stay overnight", "be brief", "keep it simple please", "I run out of breath"]) {
    const { goals, unasked } = await hearing(text);
    assert.deepEqual([goals, unasked], [[], []], text);
  }
});
