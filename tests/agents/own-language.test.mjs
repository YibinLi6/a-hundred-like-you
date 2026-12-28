// Which words a message brings along. Those of one language weigh more than 20 KB, so nobody gets those of another one
// than their own. These tests build on each other: what has come stays.

import assert from "node:assert/strict";
import { test } from "node:test";
import { readJson, inRoot } from "../../tools/files.mjs";
import { knownAsks } from "../../shared/agents/asks.js"; // not by way of helpers/source.mjs, which fetches the English words
import { learnCards, topicsIn } from "../../shared/agents/topics.js";
import { Words } from "../../shared/agents/words.js";

const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));

/** The languages whose words are here once somebody has written this as their first message, in a browser in English. */
async function after(text, browsers = "en-GB") {
  const words = new Words(catalogue);
  words.hear(text);
  await words.learn(text, browsers);
  return knownAsks();
}

test("nothing is here before anybody writes, and the first letter brings the language of their browser, if we have it", async () => {
  assert.deepEqual([knownAsks(), topicsIn("Can I drive?")], [[], []]);
  await new Words(catalogue).learn("", "ja-JP");
  assert.deepEqual(knownAsks(), []);
  await new Words(catalogue).learn("", "pl-PL");
  assert.deepEqual(
    [knownAsks(), topicsIn("Kiedy mogę prowadzić samochód?"), topicsIn("Can I drive?")],
    [["pl"], ["driving"], []],
  );
});

test("a message brings its own language and no other one, not even English, however short it is", async () => {
  assert.deepEqual(await after("¿Cuándo puedo volver a conducir con la rodilla nueva?"), ["es", "pl"]);
  assert.deepEqual(await after("rodilla hinchada"), ["es", "pl"]);
  assert.deepEqual(await after("Knie geschwollen"), ["es", "de", "pl"]);
  assert.deepEqual(await after("换了膝盖以后多久可以开车？"), ["es", "de", "pl", "zh"]);
});

test("a language that we have no words in brings nothing", async () => {
  assert.deepEqual(await after("Πότε μπορώ να οδηγήσω;"), ["es", "de", "pl", "zh"]);
});

test("our cards are in English: what is on them can be told with the topics alone, without the ways of asking", async () => {
  await learnCards();
  assert.deepEqual(
    [knownAsks(), topicsIn("Most people can drive again after six weeks.")],
    [["es", "de", "pl", "zh"], ["driving"]],
  );
});

test("a few English words bring the English ones and no other language, though they could be in any", async () => {
  const here = ["en", "es", "de", "pl", "zh"];
  for (const text of [
    "driving",
    "bandage on or off",
    "front crawl ok?",
    "thanks",
    "my knee",
    "wobble board any use",
    "no hospital food",
  ])
    assert.deepEqual(await after(text), here, text);
});

test("a word that could be in any language is looked for in the one of the browser first", async () => {
  assert.deepEqual(await after("escalones", "es-MX"), ["en", "es", "de", "pl", "zh"]);
});

test("a doing that only one language has a word for brings that one, whatever the browser speaks", async () => {
  assert.deepEqual(await after("durchschlafen", "en-GB"), ["en", "es", "de", "pl", "zh"]);
  assert.deepEqual(await after("subir escaleras", "en-GB"), ["en", "es", "de", "pl", "zh"]);
  assert.deepEqual(await after("merdiven", "en-GB"), ["en", "es", "de", "pl", "tr", "zh"]);
});

test("only a word that fits no language brings them all, and then it is understood", async () => {
  assert.equal((await after("basamak")).length, 10);
  assert.deepEqual(topicsIn("basamak"), ["stairs"]);
});
