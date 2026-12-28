// Which card a desk hands over first for a question as people ask it. fixtures/cards-found.json has them by language,
// joint and the card that a nurse would choose. "none" stands for what no card tells, "E14 E24" for either of two.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load, read } from "./helpers/source.mjs";

const { learnAsks } = await load("shared/agents/asks.js");
const { findCards } = await load("shared/agents/cards.js");
const { learnTopics } = await load("shared/agents/topics.js");
const { Words } = await load("shared/agents/words.js");
await Promise.all([learnAsks(), learnTopics()]);

const CARDS = Object.fromEntries(
  [
    ["H", "recovery"],
    ["E", "evidence"],
  ].map(([letter, desk]) => [letter, JSON.parse(read(`sites/${desk}/cards.json`))]),
);

for (const [code, joints] of Object.entries(JSON.parse(read("tests/agents/fixtures/cards-found.json")))) {
  test(`${code}: each question finds the card that answers it, and what no card tells finds none`, () => {
    const wrong = [];
    for (const [joint, cards] of Object.entries(joints)) {
      for (const [names, texts] of Object.entries(cards)) {
        const wanted = names.split(" "),
          desks = wanted.includes("none") ? Object.keys(CARDS) : [wanted[0][0]];
        for (const text of texts) {
          const words = new Words(catalogue);
          words.hear(text);
          const found =
            desks
              .map(
                (desk) => findCards(CARDS[desk], words, { joint: words.jointIn(text) ?? joint, about: text })[0]?.ref,
              )
              .find(Boolean) ?? "none";
          if (!wanted.includes(found)) wrong.push(`"${text}" is for ${names}, and finds ${found}`);
        }
      }
    }
    assert.deepEqual(wrong, []);
  });
}

test("the card on a full new knee comes before the one on a partial knee, unless somebody has that", () => {
  const first = (about) =>
    findCards(CARDS.E, new Words(catalogue), { joint: "knee", about })
      .map(({ ref }) => ref)
      .filter((ref) => ["E01", "E02"].includes(ref));
  for (const about of ["Can lessons help me kneel again?", "What helps with kneeling after a new knee?", "knee-kneel"])
    assert.deepEqual(first(about), ["E02", "E01"], about);
  assert.equal(first("I have a partial knee. What helps with kneeling?")[0], "E01");
});
