// A caption with more words than it has room for. shared/ui/guide.js measures the room, and this
// decides where the words end.

import assert from "node:assert/strict";
import { test } from "node:test";
import { cutAt } from "../../shared/ui/cut.js";

/** What stays of a text when only so many words have room. */
const kept = (text, most) => {
  const pieces = text.split(/(?<=\s)/);
  return pieces.slice(0, cutAt(pieces, most)).join("");
};

test("a sentence with a number is shown whole or not at all", () => {
  const text = "All desks together: 17 of 100 could. 36 more could, but with more difficulty. 47 could not.";
  for (const most of [7, 8, 10, 13]) assert.equal(kept(text, most), "All desks together: 17 of 100 could. ", `${most} words`);
  assert.equal(kept(text, 14), "All desks together: 17 of 100 could. 36 more could, but with more difficulty. ");
  assert.equal(kept("Yes. In a study of 122 people more than twice as many could.", 9), "Yes. ");
});

test("a short first sentence doesn't stand there alone when nothing with a number comes after it", () => {
  const text = "Yes. It can be tried when the wound has healed and the knee bends well enough. Ask your physiotherapist first.";
  assert.equal(kept(text, 9), "Yes. It can be tried when the wound has ");
  assert.equal(kept(text, 17), "Yes. It can be tried when the wound has healed and the knee bends well enough. ");
});

test("where not even the first sentence has room, it is cut", () => {
  assert.equal(kept("The figure on this page is for everybody operated on here.", 5), "The figure on this page ");
  assert.equal(kept("有多少残疾女性能跪下？", 0), "");
});
