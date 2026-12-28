// What nobody but a doctor or a count can say: that a sign is harmless, how good the chances are,
// that a hospital or a surgeon is good or bad, and who does better than whom.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { load, read } from "../agents/helpers/source.mjs";

const { CLAIMS } = await load("shared/guard/claims.js");
const { guard, WHY } = await load("shared/guard/guard.js");
const { fine, ...kinds } = JSON.parse(readFileSync(new URL("./fixtures/judgements.json", import.meta.url), "utf8"));
const CARDS = new Map(
  [...JSON.parse(read("sites/evidence/cards.json")), ...JSON.parse(read("sites/recovery/cards.json"))].map((card) => [
    card.ref,
    card,
  ]),
);

await CLAIMS.learn();
const struck = (text, data = {}) => guard(text, data).filter(({ type }) => type === "struck");
const whole = (text) => [{ type: "text", text }];

for (const [kind, languages] of Object.entries(kinds)) {
  for (const [language, sentences] of Object.entries(languages)) {
    test(`${language}: ${WHY[kind]} is struck, the whole sentence`, () => {
      assert.deepEqual(
        sentences.filter(
          (text) =>
            struck(text)
              .map((part) => part.text)
              .join("")
              .trim() !== text,
        ),
        [],
      );
    });
  }
}

for (const [language, sentences] of Object.entries(fine)) {
  test(`${language}: what only sounds like one stays`, () => {
    for (const text of sentences) assert.deepEqual(guard(text), whole(text));
  });
}

test("a sign is never called harmless, not even next to a card, unless the card says it word for word", () => {
  const swelling = CARDS.get("H14");
  assert.match(swelling.says, /swelling are normal/, "the card this test is about");
  const [first] = swelling.says.match(/^[^.]*\./);
  assert.deepEqual(struck(`${first} [H14]`, { cards: CARDS }), []);
  assert.equal(struck("Swelling in your calf is normal [H14].", { cards: CARDS }).length, 1);
  assert.equal(struck(first, {}).length, 1, "without the card nobody said it");
});

test("some swelling may be called normal in a sentence that says when to call, and a calf may not", () => {
  assert.deepEqual(struck("Some swelling is normal at first, but call 111 if it gets worse."), []);
  assert.equal(struck("A swollen calf is normal, call 111 only if it stays.").length, 1);
});

test("who does better, and what is likelier, may stand next to a card. Praise may not", () => {
  const near = (text) => struck(`${text} [E03].`, { cards: CARDS }).length;
  assert.deepEqual(
    [
      "Patients who exercised recovered faster",
      "They were more likely to kneel",
      "Your surgeon is one of the best",
    ].map(near),
    [0, 0, 1],
  );
});

test("every sentence on a card stands as it is, with its reference", () => {
  for (const { ref, says, limits } of CARDS.values())
    for (const text of [says, limits]) assert.deepEqual(struck(`${text} [${ref}]`, { cards: CARDS }), [], ref);
});

test("a question judges nothing", () => {
  for (const text of ["Is a swollen calf normal?", "Is that hospital one of the best?", "Are my chances good?"])
    assert.deepEqual(guard(text), whole(text));
});
