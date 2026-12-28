// "Hospitals run these desks themselves and have approved every figure." For most of what an AI makes up there might be a
// source. What this page is and what it does we know ourselves, so a sentence that gets that wrong always goes.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { before, test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { guard, WHY } = await load("shared/guard/guard.js");
const { learnToRead } = await load("shared/guard/advice.js");
const read = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), "utf8"));
const { wrong, right } = read("about-us"),
  checked = read("checked");
before(() => learnToRead());

const struck = (text, data) => guard(text, data).filter(({ type }) => type === "struck");
const cards = new Map([["E01", { ref: "E01", title: "Kneeling", says: "Most people find kneeling hard at first." }]]);

for (const language of Object.keys(wrong)) {
  test(`${language}: who runs this page, who checked it, whose figures these are and who gets the answers`, () => {
    assert.deepEqual(
      wrong[language].filter((text) => !struck(text).length),
      [],
    );
    assert.deepEqual(
      right[language].filter((text) => struck(text).length),
      [],
    );
  });

  // Our pages say it themselves: no person has checked the cards or the translations, only AI models have.
  test(`${language}: no doctor has checked this, and what one checks of a visitor may stand`, () => {
    assert.deepEqual(
      checked.wrong[language].filter((text) => !struck(text).some(({ why }) => why === WHY.us)),
      [],
    );
    assert.deepEqual(
      checked.right[language].filter((text) => struck(text).length),
      [],
    );
  });
}

test("the whole sentence goes, and no card can vouch for it", () => {
  assert.deepEqual(
    guard("Any hospital can try it. Experts have reviewed the method [E01]. Ask me anything.", { cards }),
    [
      { type: "text", text: "Any hospital can try it. " },
      { type: "struck", text: "Experts have reviewed the method", why: WHY.us },
      { type: "text", text: " " },
      { type: "card", ref: "E01" },
      { type: "text", text: ". Ask me anything." },
    ],
  );
});

test("a hospital's figures are its own once its desk has answered, and only the figures", () => {
  const numbers = new Map([["RRF:knee-kneel", { ref: "RRF:knee-kneel", value: 21, text: "21 of 100" }]]);
  const [theirs, runs] = ["These are the figures of your own hospital.", "Your hospital set up this desk."];
  assert.equal(struck(theirs).length, 1);
  assert.deepEqual(struck(theirs, { numbers }), []);
  assert.equal(struck(runs, { numbers }).length, 1);
});

test("a no counts for its own clause and for the list it begins", () => {
  assert.deepEqual(struck("No hospital, surgeon or nurse has checked these cards."), []);
  assert.equal(struck("No doctor made this page, but experts have reviewed the method.").length, 1);
  assert.equal(struck("No, your hospital set up this desk.").length, 1);
});
