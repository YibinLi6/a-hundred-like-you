// "My wound is red. Do I need the AI for this?" Whoever tells of a trouble beside a question about the page hears about the
// trouble first: a desk is asked what to do, in a letter about that alone. The page's own answer would pass over it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { asking, WISHES } from "./helpers/at-the-figure.mjs";
import { load } from "./helpers/world.mjs";

const { sentencesOf } = await load("shared/agents/caption.js");
const { requestForDesk } = await load("sites/main/js/requests.js");
const { toolsWanted } = await load("sites/main/js/route/last-message.js");

const TEXTS = JSON.parse(read("tests/visit/fixtures/trouble-first.json"));

for (const [code, { page, sheet }] of Object.entries(TEXTS)) {
  test(`${code}: a trouble comes before a question about the page, and before the sheet`, async () => {
    for (const [texts, tools] of [
      [page, ["recovery"]],
      [sheet, ["recovery", "sheet_writer"]],
    ])
      for (const words of texts) {
        const { visit, said } = await asking(words, { wish: WISHES[code] });
        assert.equal(said, null, words);
        assert.deepEqual(toolsWanted(visit), tools, words);
        const [trouble, ...others] = sentencesOf(words),
          letter = requestForDesk(visit, "recovery");
        if (others.length) assert.ok(letter.includes(trouble), letter);
        for (const one of others) assert.ok(!letter.includes(one), letter);
      }
  });
}

test("whoever only asks what to tell or to ask gets the sheet", async () => {
  for (const words of [
    "What should I tell my doctor?",
    "What do I ask the surgeon about the swelling?",
    "Can you help me write down what to say to the nurse?",
  ]) {
    const { visit } = await asking(words);
    assert.deepEqual(toolsWanted(visit), ["sheet_writer"], words);
  }
});
