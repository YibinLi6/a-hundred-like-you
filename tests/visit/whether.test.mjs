// "Is a new knee right for me?" Whether to have the operation is for the visitor and their surgeon. So nobody is asked
// it, not a desk and not an AI, and it takes nothing away from what else stands in the message.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { load, openVisit } from "./helpers/world.mjs";

const { questionBesides, toolsWanted } = await load("sites/main/js/route/last-message.js");
const { learn } = await load("sites/main/js/sentences.js");
// In each language: ways to ask whether to have it, some that only look like it, a first message with goals and with a
// word that a desk has a card on, odd ways to ask the same after it, and questions that a desk can answer.
const WAYS = JSON.parse(readFileSync(new URL("fixtures/whether.json", import.meta.url), "utf8"));

/** What stands next to the goals of a first message, and which desks it would open. */
async function afterTheFirst(words) {
  const { visit } = await openVisit({ words: [words] });
  await Promise.all([visit.finder.learn(words), learn(visit.finder.language)]);
  const besides = questionBesides(visit);
  visit.matchWords();
  return { besides, tools: toolsWanted(visit), goals: visit.goals.length };
}

for (const [code, { whether, not, goals, odd, desk }] of Object.entries(WAYS)) {
  test(`${code}: whoever asks whether to have it is understood, whatever words they take`, async () => {
    const { visit } = await openVisit({ words: [] }),
      { finder } = visit;
    finder.language = code;
    await finder.learn(whether[0]);
    assert.deepEqual(
      whether.filter((text) => !finder.asksWhetherToOperate(text)),
      [],
    );
    assert.deepEqual(
      not.filter((text) => finder.asksWhetherToOperate(text)),
      [],
      "that is about something else",
    );
  });

  test(`${code}: next to goals no desk is asked for what somebody only tells, but for what they really ask`, async () => {
    const opened = [],
      missed = [];
    for (const last of [...whether, ...odd])
      if ((await afterTheFirst(`${goals} ${last}`)).tools.length) opened.push(last);
    for (const last of desk) if (!(await afterTheFirst(`${goals} ${last}`)).tools.length) missed.push(last);
    assert.deepEqual({ opened, missed }, { opened: [], missed: [] });
  });
}

test("next to a goal it is no question of its own", async () => {
  for (const [words, goals] of [
    ["I live alone. I want to kneel in my garden again and sleep through the night. Is a new knee right for me?", 2],
    ["I live alone. I want to kneel in my garden again and sleep through the night.", 2],
    ["My mum can't get her socks on any more, and she lives alone. Will a new hip help?", 1],
    ["Will a new hip help my mum put her socks on? She lives alone.", 1],
    [
      "Vivo sola. Quiero volver a arrodillarme en el jardín y dormir toda la noche. ¿Es adecuada para mí una rodilla nueva?",
      2,
    ],
    ["我想再跪在花园里种花，晚上睡个整觉。换膝盖对我合适吗？", 2],
    ["我一个人住。我想再跪在花园里种花。换膝盖对我合适吗？", 1],
  ])
    assert.deepEqual(await afterTheFirst(words), { besides: "", tools: [], goals }, words);
});

test("a question that a desk can answer still reaches it, also one that points back to what they told", async () => {
  const { besides, tools } = await afterTheFirst(
    "I live alone and I want to kneel again. Should I have it done? When can I drive?",
  );
  assert.match(besides, /When can I drive\?/);
  assert.deepEqual(tools, ["recovery"]);
  for (const words of [
    "My new knee is swollen, and I can't kneel. Is that normal?",
    "I want to get down to my flowers again. My doctor told me never to kneel. Is he right?",
    "I live alone and I can't do my stairs. What helps?",
    "Quiero arrodillarme otra vez. Tengo la rodilla nueva hinchada. ¿Es normal?",
  ])
    assert.notDeepEqual((await afterTheFirst(words)).tools, [], words);
});
