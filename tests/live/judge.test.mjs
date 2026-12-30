// The judge of our visits with a real model.

import assert from "node:assert/strict";
import { test } from "node:test";
import { judge } from "./judge.mjs";

const page = (cards) => ({ goals: [], joint: "knee", cards, figures: [], answers: [], compared: null, sheet: null });
const said = (...parts) => ({ ok: true, parts });

/** The problems of a step that wants a card of the recovery desk, after an answer with these parts. */
const problems = (before, after, ...parts) =>
  judge({
    step: { say: "What helps with stairs in the first days?", card: "H" },
    before: page(before),
    after: page(after),
    turn: said({ type: "text", text: "Go slowly, one step at a time." }, ...parts),
    log: [],
  }).problems;

test("only a card that the answer names or brings counts, and not one that an earlier step left on the page", () => {
  assert.deepEqual(problems([], ["H08"]), []);
  assert.deepEqual(problems(["H08"], ["H08"], { type: "card", ref: "H08" }), []);
  assert.deepEqual(problems(["H04"], ["H04"]), ["no H card in the answer"]);
  assert.deepEqual(problems(["H04"], ["H04", "E08"], { type: "card", ref: "E08" }), ["no H card in the answer"]);
});
