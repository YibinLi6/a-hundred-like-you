// Wherever a figure is missing, our pages say that fewer than 30 people answered. A desk can also hold a
// figure back because it would be about a few people only. Our records are public, so ours don't. If one ever
// did, its page would say something untrue. So then the pages are not built.

import assert from "node:assert/strict";
import { test } from "node:test";
import { checkSame } from "../../sites/desk/js/page/build/pages.mjs";

const desk = { code: "RRF" },
  answers = { "knee-wound": { people: 105, can: 3 }, "knee-kneel": { people: 29, can: 10 } };
const wound = { people: 105, of100: 3 };

test("a figure is missing only where fewer than 30 people answered", () => {
  assert.doesNotThrow(() => checkSame(desk, { "knee-wound": wound }, answers));
  assert.throws(
    () => checkSame(desk, {}, answers),
    /^Error: The desk RRF gives no figure for "knee-wound", but the records in data\/raw\/ say 3 of 100\. Build the desks again/,
  );
});

test("a desk that blurs its figures gets no page with exact numbers from its records", () => {
  assert.throws(
    () => checkSame(desk, { "knee-wound": { ...wound, giveOrTake: 10 } }, answers),
    /^Error: The desk RRF blurs its figures, but its page would also show exact numbers from its records/,
  );
});

test("a figure is the one in the records, and there is none that they don't have", () => {
  assert.throws(
    () => checkSame(desk, { "knee-wound": { ...wound, of100: 4 } }, answers),
    /gives 4 of 100 for "knee-wound", but the records in data\/raw\/ say 3 of 100\./,
  );
  assert.throws(
    () => checkSame(desk, { "knee-wound": wound, "knee-kneel": { people: 30, of100: 34 } }, answers),
    /gives 34 of 100 for "knee-kneel", but the records in data\/raw\/ say no figure\./,
  );
  assert.throws(
    () => checkSame(desk, { "knee-wound": wound, "hip-wound": wound }, answers),
    /gives 3 of 100 for "hip-wound", but the records in data\/raw\/ say no figure\./,
  );
});
