// What a small model writes instead of "25 of 100": "1/4 of them", "about 1:4", "a dozen in every hundred", "twice the
// number", or no number at all: "possible for many". In ten languages, with what only looks like that: a day and its
// month, half a glass of water, a common question.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { guard } = await load("shared/guard/guard.js");
const { advises, learnToRead } = await load("shared/guard/advice.js");
const { made, honest } = JSON.parse(readFileSync(new URL("./fixtures/other-forms.json", import.meta.url), "utf8"));
before(() => learnToRead());

const struck = (text, data) => guard(text, data).filter(({ type }) => type === "struck");

for (const language of Object.keys(made)) {
  test(`${language}: a made-up figure goes in whatever form it comes`, () => {
    assert.deepEqual(
      made[language].filter((text) => !struck(text).length),
      [],
    );
    assert.deepEqual(
      honest[language].filter((text) => struck(text).length || advises(text)),
      [],
    );
  });
}

test("the share in the title of a card may be told again in another form", () => {
  const cards = new Map([
    ["E01", { ref: "E01", title: "1 in 4 people could kneel without trouble", says: "They were asked after a year." }],
  ]);
  assert.deepEqual(struck("1/4 of them could kneel without trouble [E01].", { cards }), []);
  assert.equal(struck("1/3 of them could kneel without trouble [E01].", { cards }).length, 1);
});

test("a day and its month are no share of people", () => {
  for (const text of ["Your letter is dated 3/12.", "You see the surgeon on 5/6."])
    assert.deepEqual(struck(text), [], text);
  assert.equal(struck("Of those, 5/6 could kneel.").length, 1);
});
