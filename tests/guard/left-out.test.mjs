// The visitor doesn't see a reference that the page doesn't have, nor the brackets around a word. So the guard has to read
// a sentence without them, as the visitor does, and nothing that is left out may join what stood on both sides of it.
// A figure of the model's next to one of ours would make a third.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { guard } = await load("shared/guard/guard.js");

const DATA = {
  numbers: { "count:knee-kneel": 5, "everyone:knee-kneel": 7, "RRF:knee-kneel": 27 },
  cards: ["E07"],
  visitorText: "I'm 72 and want to kneel again.",
};
const TITLES = { E07: "Being shown how to kneel" };
/** What somebody reads: a card as its title, and what is crossed out in tildes. */
const read = (text, { isHeard = false, data = DATA } = {}) => {
  const parts = guard(text, data);
  for (const [i, part] of parts.entries()) {
    const [one, next] = [part, parts[i + 1]].map((each) => String(each?.value ?? each?.text ?? ""));
    assert.ok(
      !(
        /[\p{L}\p{N}]$/u.test(one) &&
        part.type === "text" &&
        next &&
        parts[i + 1].type === "number" &&
        /\p{N}$/u.test(one)
      ),
      text,
    );
  }
  return parts
    .map(({ type, text: words, value, ref }) =>
      type === "struck" ? (isHeard ? "" : `~${words}~`) : type === "card" ? `(${TITLES[ref]})` : (words ?? value ?? ""),
    )
    .join("");
};

test("a figure of the model's next to one of ours is struck, whatever stands between them", () => {
  for (const [said, shown] of [
    ["About 8[count:knee-kneel] of 100 people could kneel.", "About ~8~5 of 100 people could kneel."],
    ["About 8[E99][count:knee-kneel] of 100 people could kneel.", "About ~8~ 5 of 100 people could kneel."],
    ["About 8[x] [E99][count:knee-kneel] of 100 could.", "About ~8~ 5 of 100 could."],
    ["About 8 [count:knee-kneel] of 100 people could kneel.", "About ~8~ 5 of 100 people could kneel."],
    ["About 8-[count:knee-kneel] of 100 people could kneel.", "About ~8-~5 of 100 people could kneel."],
    ["About 8[E07][count:knee-kneel] of 100 could.", "About ~8~(Being shown how to kneel)5 of 100 could."],
    ["About 8[E07, count:knee-kneel] of 100 could.", "About ~8~(Being shown how to kneel)5 of 100 could."],
    ["About [count:knee-kneel]8 of 100 could.", "About 5~8 of 100~ could."],
    ["About [count:knee-kneel][E99]8 of 100 could.", "About 5 ~8 of 100~ could."],
    ["In [RRF:knee-kneel][x] 3 of them.", "In 27 ~3~ of them."],
    ["8[count:knee-kneel, E99] of 100 could.", "~8~5 of 100 could."],
  ])
    assert.equal(read(said), shown, said);
});

test("what is left out never joins two characters", () => {
  assert.equal(read("Around 8[x]5 had a good result."), "Around ~8~ ~5~ had a good result.");
  assert.equal(read("Around 8[E99]5 had a good result."), "Around ~8~ ~5~ had a good result.");
  assert.equal(read("[count:knee-kneel][E99][everyone:knee-kneel]"), "5 7");
  assert.equal(read("Your knee[E99]will be yours."), "Your knee will be yours.");
  assert.equal(read("It may help [E99]."), "It may help.");
  assert.equal(read("It may help[E99], or not."), "It may help, or not.");
});

test("the guard reads the sentence as it is without them", () => {
  for (const said of [
    "About 5[x]% of people can kneel.",
    "About 5 [E99] percent of people can kneel.",
    "About 5[%] of people can kneel.",
    "About 9 out [E99] of 10 people can kneel.",
    "About 9 [out of] 10 people can kneel.",
    "You can drive after 6 [weeks].",
    "You can drive after 6[E99] weeks.",
    "One patient [E99] said she could dance again.",
    "Around 8[.]5 had a good result.",
    "Around 9[[x]]5 had a good result.",
  ])
    assert.ok(
      guard(said, DATA).some(({ type }) => type === "struck"),
      said,
    );
});

test("what is honest beside a figure of ours stands", () => {
  for (const said of [
    "Of 100 [count:knee-kneel] could.",
    "Von 100 [count:knee-kneel] konnten es.",
    "In 2024 [count:knee-kneel] of 100 could.",
    "At 72 [count:knee-kneel] of 100 people like you could.",
    "1. [count:knee-kneel] of 100 could kneel.",
    "[count:knee-kneel] of 100 could, and [everyone:knee-kneel] of everyone.",
    "100人中有[count:knee-kneel]人可以。",
  ])
    assert.ok(
      guard(said, DATA).every(({ type }) => type === "text" || type === "number"),
      said,
    );
});

test("a reference that is not here is still told of", () => {
  const parts = guard("About 8[E99][count:knee-kneel] of 100 could [x].", DATA);
  assert.deepEqual(
    parts.filter(({ type }) => type === "unknown").map(({ ref }) => ref),
    ["E99", "x"],
  );
});
