// With a new knee people were asked about the way down the stairs, with a new hip about the way up. Whoever wrote only of
// the other way is told so under what the page heard. The bridge says it in its reply: tests/ask-us/asked.test.mjs.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";

const { isOtherWay } = await load("sites/main/js/up-or-down.js");
const { fold } = await load("shared/agents/quotes.js");
const { Visit } = await load("sites/main/js/visit.js");

const WAYS = {
  up: [
    "climb the stairs again",
    "go up the stairs to my bedroom",
    "get up the steps to the church",
    "walk upstairs without holding on",
    "subir las escaleras de mi casa",
    "volver a subir escaleras",
    "que suba los escalones sin ayuda",
    "爬楼梯",
    "自己上楼睡觉",
    "爬上五楼",
    "上得了楼梯",
    "走楼梯上去",
    "早上能上樓",
  ],
  down: [
    "walk down the stairs without fear",
    "come downstairs in the morning",
    "get down the steps at the station",
    "stand up and walk down the stairs",
    "bajar las escaleras sin miedo",
    "bajando la escalera del metro",
    "下楼梯不害怕",
    "晚上自己下楼",
    "从楼梯下来",
  ],
  // both, or neither
  "": [
    "go up and down the stairs",
    "get down and up the stairs",
    "climb the stairs and come down again",
    "the stairs",
    "manage stairs again",
    "climb a ladder",
    "subir y bajar escaleras",
    "bajar y subir las escaleras",
    "las escaleras",
    "subir al autobús",
    "上下楼梯",
    "上楼下楼",
    "走楼梯",
    "die Treppe hinaufgehen",
    "monter les escaliers",
  ],
};

for (const [way, all] of Object.entries(WAYS))
  test(`${way || "both ways or none"}: a line for whoever was asked the other way only`, () => {
    for (const words of all) {
      const { text } = fold(words);
      assert.deepEqual([isOtherWay(text, "knee"), isOtherWay(text, "hip")], [way === "up", way === "down"], words);
    }
  });

test("what the page takes out of their words still says which way", () => {
  const others = {
    "My knee. I want to climb the stairs again": "knee",
    "My hip. I want to walk down the stairs again": "hip",
    "Es la rodilla. Quiero volver a subir las escaleras": "knee",
    "Es la cadera. Quiero volver a bajar las escaleras": "hip",
    "我要换膝关节。我想能上楼梯": "knee",
    "我要换髋关节。我想能下楼梯": "hip",
  };
  for (const [words, joint] of Object.entries(others)) {
    const visit = new Visit({ catalogue });
    visit.say(words);
    visit.matchWords();
    const goal = visit.goals.find(({ question }) => question === `${joint}-stairs`);
    assert.ok(goal, `${words}: ${JSON.stringify(visit.goals)}`);
    assert.ok(isOtherWay(fold(goal.quote).text, joint), `${words}: ${goal.quote}`);
  }
});
