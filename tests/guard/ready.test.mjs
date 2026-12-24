// A slow phone needs a tenth of a second for each of the guard's long patterns, and there are many. They are made in
// small pieces while the AI thinks, and only those that a text needs. So this counts them, where a clock would tell more
// about the computer than about the guard.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const isLong = ({ source }) => source.length > 1000 && source.includes("\\p{"); // a class such as \p{L} takes the most time
const made = [];
const Given = globalThis.RegExp;
globalThis.RegExp = class extends Given {
  constructor(source, flags) {
    super(source, flags);
    if (isLong(this)) made.push(this.source);
  }
};

const { CLAIMS } = await load("shared/guard/claims.js");
const { advises, learnToRead } = await load("shared/guard/advice.js");
const { guard, PIECES } = await load("shared/guard/guard.js");
const { findTimes } = await load("shared/guard/numerals.js");
await Promise.all([CLAIMS.learn(["en"]), learnToRead(["en"])]);
/** How many long patterns that makes. */
const making = (work) => { const before = made.length; work(); return made.length - before; };

test("opening the guard makes hardly any of its long patterns", () => {
  assert.ok(made.length < 10, `${made.length} are made before there is anything to read. There are more than 40`);
});

test("a text without a word for a time makes no pattern for times", () => {
  assert.equal(making(() => findTimes("Can I kneel in my garden again?")), 0);
  assert.equal(making(() => findTimes("Can I kneel after 6 weeks?")), 1);
  assert.equal(making(() => findTimes("After 8 weeks, or a week later?")), 0, "the one for weeks is here already");
});

test("each piece makes one of them at most, and nothing is left for the first answer", () => {
  const told = "I want to drive again after my new knee.";
  for (const read of [...PIECES, advises]) assert.ok(making(() => read(told)) <= 1);
  for (const text of [told, "It’s for people who live alone – ask about help."]) for (const read of [...PIECES, advises]) read(text);
  const answer = "You can drive after 6 weeks – 9 out of 10 people do. It’s 95% after 3 months, or 10 days for some.";
  assert.equal(making(() => { guard(answer, {}); advises(answer); }), 0);
  assert.deepEqual(guard(answer, {}).filter(({ type }) => type === "struck").map(({ text }) => text), ["6 weeks", "9 out of 10", "95%", "3 months", "10 days"], "it still strikes what a model made up");
});

test("now is no hour", () => {
  assert.deepEqual(findTimes("Por ahora no puedo arrodillarme."), []);
  assert.deepEqual(findTimes("Después de 2 horas.").map(({ unit, values }) => [unit, values]), [["hour", [2]]]);
});
