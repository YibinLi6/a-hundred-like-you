// Words that are kept in one file per language: English mostly at once, the others when they are needed.

import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { load } from "./helpers/source.mjs";

const { LanguageFiles } = await load("shared/agents/language-files.js");

function open(files, { english = "hello", isFetched = false } = {}) {
  const asked = [];
  const words = new LanguageFiles(isFetched ? undefined : english, async (code) => {
    asked.push(code);
    if (!files[code]) throw new Error("Failed to fetch");
    return { default: files[code] };
  }, (code) => `No words for "${code}".`);
  return { words, asked: () => asked.splice(0) };
}

async function quietly(run) {
  const warn = mock.method(console, "warn", () => {});
  try {
    await run();
    return warn.mock.calls.map((call) => call.arguments[0]);
  } finally {
    warn.mock.restore();
  }
}

test("only English is here at first, and what was fetched stays", async () => {
  const { words, asked } = open({ es: "hola", fr: "bonjour" });
  assert.deepEqual([words.codes, words.get("en"), words.get("es")], [["en"], "hello", undefined]);
  await words.learn(["fr", "es"]);
  await words.learn(["es"]);
  assert.deepEqual([words.codes, words.get("es"), asked()], [["en", "es", "fr"], "hola", ["es", "fr"]]);
});

test("languages we have no words in are not asked for", async () => {
  const { words, asked } = open({});
  await words.learn(["nl", "../secrets", null, "en"]);
  assert.deepEqual(words.among(["nl", "en"]), ["en"]);
  assert.deepEqual([words.codes, asked()], [["en"], []]);
});

test("without a list, all ten are fetched", async () => {
  const all = Object.fromEntries(["es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"].map((code) => [code, code]));
  const { words } = open(all);
  await words.learn();
  assert.equal(words.codes.length, 10);
});

test("a file that doesn't come leaves a line in the console, and the next message tries again", async () => {
  const files = {};
  const { words, asked } = open(files);
  assert.deepEqual(await quietly(() => words.learn(["pl"])), ['No words for "pl". Failed to fetch']);
  files.pl = "dzień dobry";
  await words.learn(["pl"]);
  assert.deepEqual([words.get("pl"), asked()], ["dzień dobry", ["pl", "pl"]]);
});

test("English is fetched like the others where it is not here from the start", async () => {
  const { words, asked } = open({ en: "good morning", es: "hola" }, { isFetched: true });
  assert.deepEqual([words.codes, words.get("en")], [[], undefined]);
  await words.learn(["en"]);
  await words.learn(["en", "es"]);
  assert.deepEqual([asked(), words.codes, words.get("en")], [["en", "es"], ["en", "es"], "good morning"]);
});

test("where English needs no words, nobody asks for a file that isn't there", async () => {
  const { words, asked } = open({ es: "hola" }, { english: null }); // a desk, whose cards are in English
  await words.learn(["en"]);
  await words.learn(["en", "es"]);
  assert.deepEqual([asked(), words.get("en"), words.get("es")], [["es"], null, "hola"]);
});

test("a slow file is waited for once, and is there when it comes after all", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    let arrive;
    const words = new LanguageFiles("hello", () => new Promise((resolve) => { arrive = () => resolve({ default: "merhaba" }); }), (code) => `No words for "${code}".`);
    const said = await quietly(async () => {
      const first = words.learn(["tr"]), second = words.learn(["tr"]);
      mock.timers.tick(3000);
      await Promise.all([first, second]);
      await words.learn(["tr"]); // doesn't wait again, or this would never end
    });
    assert.deepEqual([said, words.get("tr")], [['No words for "tr". it took too long'], undefined]);
    arrive();
    await new Promise(setImmediate);
    assert.equal(words.get("tr"), "merhaba");
  } finally {
    mock.timers.reset();
  }
});

test("whoever can't wait gets what is here, and the rest is fetched once for the next time", async () => {
  const { words, asked } = open({ de: "guten Tag" });
  await quietly(async () => {
    assert.deepEqual(words.among(["de", "tr"]), []);
    await new Promise(setImmediate);
    assert.deepEqual(words.among(["de", "tr"]), ["de"]);
    await new Promise(setImmediate);
  });
  assert.deepEqual(asked(), ["de", "tr"]);
});

test("where only somebody who writes needs them, the English words are fetched as well, with the first of the others", async () => {
  const asked = [], words = new LanguageFiles(undefined, async (code) => { asked.push(code); return { default: `${code} words` }; }, () => "");
  assert.deepEqual([words.codes, words.get("en")], [[], undefined]);
  await words.learn(["es"]);
  await words.learn([]);
  assert.deepEqual([words.codes, words.get("en"), asked], [["en", "es"], "en words", ["en", "es"]]);
});
