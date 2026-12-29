// How people ask to have the figure counted again for others, and what sounds like it and isn't. The ways to ask stand in
// fixtures/comparisons.json, by what is right for them: "sex=man noCause" is a comparison of women and men that starts
// with the men and says that nobody knows the cause.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { comparisonIn, learn } = await load("sites/main/js/compare/asks.js");
const { AGE, FACTS } = await load("sites/main/js/compare/groups.js");
const { comparisonAsked } = await load("sites/main/js/route/figures.js");
const { visitActions } = await load("sites/main/js/actions.js");
const WAYS = JSON.parse(read("tests/visit/fixtures/comparisons.json")),
  NONE = "none of ours";

/** What was read, in the short form of the fixtures. */
function inShort(asked) {
  if (!asked) return NONE;
  if (asked.hope) return "hope";
  const { by, value, match, few, isPlain, ending, before } = asked;
  if (match) return Object.keys(match).join("+");
  return [value ? `${by}=${value}` : by, few && "few", isPlain && "plain", ending, before].filter(Boolean).join(" ");
}

for (const [code, ways] of Object.entries(WAYS)) {
  test(`what asks for a comparison, and what doesn't (${code})`, async () => {
    await learn(code);
    const wrong = Object.entries(ways)
      .flatMap(([wants, all]) => all.map((words) => [words, inShort(comparisonIn(words, code)), wants]))
      .filter(([, got, wants]) => got !== wants);
    assert.deepEqual(wrong, []);
  });
}

test("whoever names several things is compared by all of them", () => {
  assert.deepEqual(comparisonIn("How many women with a disability can kneel?").match, {
    sex: "woman",
    disability: "yes",
  });
  assert.deepEqual(comparisonIn("What about women over 80?").match, { sex: "woman", [AGE]: "80 or over" });
  assert.deepEqual(comparisonIn("My father is eighty-two. What about men his age?").match, {
    sex: "man",
    [AGE]: "80 or over",
  });
  assert.deepEqual(comparisonIn("and for my husband? He can still kneel a little").match, { sex: "man", now: "3" });
});

test("a word that means something else in another language is not read as English", () => {
  assert.equal(comparisonIn("Mi fa male fare pipì e mio marito dice che sono confusa", "it"), null);
  assert.equal(comparisonIn("Wann darf ich wieder Sex haben?", "de"), null);
});

test("every fact can be asked for", () => {
  for (const [code, ways] of Object.entries(WAYS))
    assert.deepEqual(
      FACTS.filter((fact) => !Object.keys(ways).some((wants) => wants.startsWith(fact))),
      [],
      code,
    );
});

// The rest of the page knows its own questions, and what visitors ask in its tests must not become a comparison.
const wordsIn = (some) => (typeof some === "string" ? [some] : Object.values(some).flatMap(wordsIn));
const OF_THE_OTHERS = Object.entries(JSON.parse(read("tests/visit/fixtures/everyday.json"))).map(([code, ways]) => [
  code,
  wordsIn(ways),
]);
// What only they and their surgeon can decide is asked before these words are read: see comparisonAsked() in route/figures.js.
const OURS_TOO = ["Am I too old for the operation?", "¿Soy demasiado mayor para operarme?"];

test("what visitors ask about other things is not taken for a comparison", async () => {
  for (const code of Object.keys(WAYS)) await learn(code);
  assert.ok(OF_THE_OTHERS.flatMap(([, all]) => all).length > 500);
  assert.deepEqual(
    OF_THE_OTHERS.flatMap(([code, all]) =>
      all.filter((words) => comparisonIn(words, code)?.by && !OURS_TOO.includes(words)),
    ),
    [],
  );
});

test("next to a figure on the page, the question comes with it", async () => {
  const { visit } = await openVisit({ words: ["I want to kneel again"] });
  visit.add("knee-kneel");
  tapAll(visit);
  await visitActions(visit)
    .find(({ name }) => name === "show_answer")
    .execute({ question: "knee-kneel" });
  await visit.compared();
  const asked = (words) => {
    visit.say(words);
    return comparisonAsked(visit, ["count:knee-kneel"]);
  };
  assert.deepEqual(
    [asked("Is it different for men?").by, asked("Is it different for men?").question.id],
    ["sex", "knee-kneel"],
  );
  assert.equal(asked("What about sleep for men?").question.id, "knee-night");
  for (const words of ["Only 12, why?", "12? Oh dear. Why?", "Why?"]) assert.equal(asked(words).by, "why", words);
  for (const words of ["It's swollen. Why?", "It's swollen, why?", "I feel sick. Why?", "My knee is hot, why?"])
    assert.equal(asked(words), null, words); // a desk knows about that
  assert.equal(asked("Should I have it done at 82?"), null); // that is for them and their surgeon
});
