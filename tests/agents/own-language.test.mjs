// Which words a message brings along. Those of one language weigh more than 20 KB, so nobody gets those of another one
// than their own. These tests build on each other: what has come stays.

import assert from "node:assert/strict";
import { test } from "node:test";
import { readJson, inRoot } from "../../tools/files.mjs";
import { knownAsks } from "../../shared/agents/asks.js"; // not by way of helpers/source.mjs, which fetches the English words
import { topicsIn } from "../../shared/agents/topics.js";
import { Words } from "../../shared/agents/words.js";

const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));

/** The languages whose words are here once somebody has written this as their first message. */
async function after(text) {
  const words = new Words(catalogue);
  words.hear(text);
  await words.learn(text);
  return knownAsks();
}

test("nothing is here before anybody writes, and English is there from the first letter on", async () => {
  assert.deepEqual([knownAsks(), topicsIn("Can I drive?")], [[], []]);
  await new Words(catalogue).learn();
  assert.deepEqual([knownAsks(), topicsIn("Can I drive?")], [["en"], ["driving"]]);
});

test("a few English words bring no other language, though they could be in any", async () => {
  for (const text of ["driving", "bandage on or off", "front crawl ok?", "thanks", "my knee", "wobble board any use", "no hospital food"]) assert.deepEqual(await after(text), ["en"], text);
});

test("a message brings its own language and no other one, however short it is", async () => {
  assert.deepEqual(await after("¿Cuándo puedo volver a conducir con la rodilla nueva?"), ["en", "es"]);
  assert.deepEqual(await after("rodilla hinchada"), ["en", "es"]);
  assert.deepEqual(await after("Knie geschwollen"), ["en", "es", "de"]);
  assert.deepEqual(await after("换了膝盖以后多久可以开车？"), ["en", "es", "de", "zh"]);
});

test("a language that we have no words in brings nothing", async () => {
  assert.deepEqual(await after("Πότε μπορώ να οδηγήσω;"), ["en", "es", "de", "zh"]);
});

test("only a word that fits no language brings them all, and then it is understood", async () => {
  assert.equal((await after("merdiven")).length, 10);
  assert.deepEqual(topicsIn("merdiven"), ["stairs"]);
});
