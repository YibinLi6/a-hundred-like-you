// Models write notes the way doctors do: "72F w/o disability, denies pain". Read word for word, that would be
// somebody with a disability.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { Words } = await load("shared/agents/words.js");
const { factsIn } = await load("shared/agents/facts.js");
const { inFull } = await load("shared/agents/shorthand.js");
const words = new Words(catalogue);

const NOTES = [
  ["72F w/o disability.", { sex: "woman", disability: "no" }],
  ["72 y/o M w/ a disability.", { sex: "man", disability: "yes" }],
  ["F72, no disab.", { sex: "woman", disability: "no" }],
  ["She denies any disability.", { sex: "woman", disability: "no" }],
  ["Denies having a disability. Sex: F.", { sex: "woman", disability: "no" }],
  ["Person: M, 68. Disab: yes", { sex: "man", disability: "yes" }],
  ["Hx of HTN.", { conditions: "1" }],
  ["Has HTN and T2DM.", { conditions: "2+" }],
];

test("what doctors put short is read in full", () => {
  for (const [note, expected] of NOTES)
    assert.deepEqual(
      factsIn(`How many can kneel after a new knee? ${note}`, words.byId.get("knee-kneel"), words).facts,
      expected,
      note,
    );
});

test("a motorway, a vitamin and a distance are nobody's age or sex", () => {
  for (const text of ["She lives near the M60.", "He takes vitamin F.", "She wants to walk 80 m."])
    assert.equal(inFull(text), text);
});
