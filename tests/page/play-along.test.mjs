// What people on the first screen play while somebody writes: only wishes that this page knows, and nothing beside bad news.

import assert from "node:assert/strict";
import test, { after } from "node:test";
import { load } from "../agents/helpers/source.mjs";
import { close, openPage } from "../agents/helpers/web.mjs";

after(close);

const { wishesIn } = await load("sites/main/js/page/play-along.js");
const { learnLife } = await load("sites/main/js/life.js");

const WINTER = "It has been a long winter here and the kettle is on. ";

/** What people play for these words, and whether the page has forgotten them. */
async function played(words) {
  const { visit } = await openPage({ none: true }),
    { finder } = visit;
  const before = [finder.language, visit.words.length, visit.goals.length];
  await learnLife(finder, words); // as the page does when somebody begins to write
  const wishes = await wishesIn(words, visit);
  assert.deepEqual([finder.language, visit.words.length, visit.goals.length], before);
  return wishes.sort();
}

test("a wish that the page knows is played, in other languages, too, and of several all of them", async () => {
  assert.deepEqual(await played("I want to kneel in my garden again"), ["kneel"]);
  assert.deepEqual(await played("I need a new hip. I'd like to climb my stairs and put my socks on"), [
    "socks",
    "stairs",
  ]);
  assert.deepEqual(await played("Quiero volver a subir las escaleras"), ["stairs"]);
});

test("nobody plays a few letters, a worry, a sign that needs help now, or anything beside a death", async () => {
  for (const words of [
    "",
    "I w",
    "I'm afraid of the pain",
    "I want to walk again. My chest hurts and I can't breathe",
    "My husband died. I want to walk again",
    `My husband died. ${WINTER.repeat(6)} I want to walk again`,
  ])
    assert.deepEqual(await played(words), [], words);
});

test("of a long message only the last words count, and beside a letter nobody plays", async () => {
  const message = `I want to kneel again. ${WINTER.repeat(6)} I want to climb the stairs.`;
  assert.deepEqual(await played(message), ["stairs"]);
  assert.deepEqual(await played(WINTER.repeat(20) + message), []);
});
