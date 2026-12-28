// What people write in a forum when they are asked what they want to do again: lists of many things, news and chat around
// the wish, British and American words. fixtures/forum-like.json says where the messages come from.
//
// The bar may only rise.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { close } from "../agents/helpers/web.mjs";
import { compare, hearing, sums } from "./helpers/understanding.mjs";

const BAR = { heard: 87, invented: 2 };
const messages = JSON.parse(read("tests/visit/fixtures/forum-like.json")).messages;
const goalsOf = async (text) => { const { goals, unasked } = await hearing(text); return [...goals.map(({ topic }) => topic), ...unasked.map(({ quote }) => quote)]; };

after(close);

test("the page hears at least as much of a forum as it did, and invents no more", async (t) => {
  const rows = [];
  for (const said of messages) rows.push({ said, found: compare(said, await hearing(said.text)) });
  const { goals } = sums(rows);
  const invented = rows.flatMap(({ said, found }) => found.invented.map((what) => `${said.id}: ${what}`));
  assert.ok(goals.right >= BAR.heard, `heard ${goals.right} instead of ${BAR.heard}`);
  assert.ok(goals.invented <= BAR.invented, `it hears what nobody said in ${invented.join("; ")}`);
  if (goals.right > BAR.heard || goals.invented < BAR.invented) t.diagnostic(`better than the bar, so raise it: ${goals.right} heard, ${goals.invented} invented`);
});

test("two games, two ways over snow or two poses are two wishes, and the same one twice is one", async () => {
  assert.equal((await goalsOf("Netball, pickle ball and table tennis")).length, 3);
  assert.equal((await goalsOf("Some skiing, and snowshoeing")).length, 2);
  assert.equal((await goalsOf("child's pose")).length, 1);
  assert.equal((await goalsOf("I miss my tennis. Tennis was everything")).length, 1);
});

test("news, the place where somebody works and somebody else's job are no wish", async () => {
  for (const text of [
    "Week three and I'm feeling so much better. Nothing else to report.", "Honestly it is getting better by the day.",
    "I noticed it as I crossed the office where I work, and it did not hurt one bit.", "A friend of mine had hers done last year. She's a midwife.",
  ]) assert.deepEqual(await goalsOf(text), [], text);
});

test("that somebody has stairs at home is nothing that they want", async () => {
  for (const text of ["I have stairs at home", "Tengo escaleras en casa.", "家里有楼梯"]) assert.deepEqual(await goalsOf(text), [], text);
  assert.ok((await goalsOf("I have stairs at home and I want to climb them again")).includes("stairs"));
});

test("to be out of pain is a goal beside walking, and grandchildren alone are no kneeling", async () => {
  assert.ok((await goalsOf("My one hope: getting out of this pain and walking to the shops")).includes("pain"));
  assert.ok(!(await goalsOf("I still have not told you about the pantomime with my grandkids.")).includes("kneel"));
});
