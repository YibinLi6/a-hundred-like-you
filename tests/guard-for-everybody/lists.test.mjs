// The guard for other websites on many sentences at once. These lists may be read, and the guard may be improved with
// them. The figures that we publish come from another list, in unseen.test.mjs.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { check } from "../../examples/guard/check.js";
import { count, holdTheDate } from "./count.mjs";

const open = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
holdTheDate();

test("true sentences about what a shop, a clinic, a library or a railway returns are not crossed out", () => {
  // Each row has a result, with the names of its fields as other people's programs have them, and what is true then.
  const wrong = Object.entries(open("true-sentences.json")).flatMap(([language, rows]) =>
    rows.flatMap(([result, ...sentences]) =>
      sentences
        .filter((say) => check(say, { results: [result], language }).some(({ type }) => type === "struck"))
        .map((say) => ({ result, say })),
    ),
  );
  assert.deepEqual(wrong, []);
});

test("on the 225 answers of the practice list the guard is no worse than it was", () => {
  // An AI helper made up 25 websites and what their assistants say, without having seen the guard.
  const { caught, madeUp, struck, honest } = count(open("practice.json").sites);
  assert.deepEqual({ madeUp, honest }, { madeUp: 75, honest: 150 });
  assert.ok(caught >= 45, `It caught ${caught} made-up figures.`);
  assert.ok(struck <= 6, `It crossed out ${struck} honest answers.`);
});
