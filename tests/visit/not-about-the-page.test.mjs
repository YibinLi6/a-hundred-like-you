// "Who will pick me up from hospital?" is no question about the hundred people, "Kiedy zobaczę lekarza?" is no fear, and
// "I'm sad since the operation" is no remark about a figure. Patients asked such things with a figure in front of them, and
// one of our own sentences answered. Under each kind stands what it once took. "danger" is the advice to call for help.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { asking, WISHES } from "./helpers/at-the-figure.mjs";
import { load } from "./helpers/world.mjs";

const { urgentSign } = await load("shared/agents/urgent.js");

for (const [code, kinds] of Object.entries(JSON.parse(read("tests/visit/fixtures/not-about-the-page.json")))) {
  test(`${code}: a patient's own question is not taken for one about the page or its figure`, async () => {
    for (const [kind, questions] of Object.entries(kinds))
      for (const words of questions) {
        const isTaken =
          kind === "danger"
            ? (await urgentSign(words, code)) !== null
            : (await asking(words, { wish: WISHES[code] })).visit.finder.asks(kind, words);
        assert.equal(isTaken, false, `${kind}: ${words}`);
      }
  });
}
