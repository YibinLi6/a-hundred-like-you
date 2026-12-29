// Which words for groups of people come with a question to a hospital. In a file of its own, because each comes only once.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./helpers/source.mjs";

const { learnGroups, namesAGroup } = await load("shared/agents/named-groups.js");

test("no words bring no language, and a few words only that of the visit", async () => {
  await learnGroups("");
  await learnGroups("", "de");
  assert.equal(namesAGroup("Und die Frauen?", "de"), false, "nobody has asked anything yet");
  await learnGroups("Und Frauen?", "de");
  assert.equal(namesAGroup("Und Frauen?", "de"), true);
  assert.equal(namesAGroup("Et les femmes ?", "fr"), false, "a German visit needs no French");
  await learnGroups("Et les femmes ?", "de");
  assert.equal(namesAGroup("Et les femmes ?", "de"), true, "what they write goes before what they wrote");
});

test("a percentage is no age, and the German man is nobody", () => {
  for (const [words, language, isOne] of [
    ["Did over 70% manage?", "en", false],
    ["Did the over 70s manage?", "en", true],
    ["Did people over 70 manage?", "en", true],
    ["Kann man dort knien?", "de", false],
    ["Und die Männer?", "de", true],
  ])
    assert.equal(namesAGroup(words, language), isOne, words);
});
