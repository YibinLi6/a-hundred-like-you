// Somebody says goodbye. That is no wish, so nobody looks for one in it, in any of the ten languages.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, openVisit } from "./helpers/world.mjs";

const { learnLife } = await load("sites/main/js/life.js");
const { toolsFor } = await load("sites/main/js/route.js");
const { startsWithGoals } = await load("sites/main/js/route/goals-first.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { learn } = await load("sites/main/js/sentences.js");

const TOOLS = ["goal_finder", "sheet_writer", "website_look", "website_show_answer", "evidence", "recovery"];

/** What follows when these are somebody's first words. */
async function opening(words) {
  const { visit } = await openVisit({ words: [words] }),
    { finder } = visit;
  await Promise.all([learn(finder.language), finder.learn(words), learnLife(finder, words)]);
  return {
    isForAWish: startsWithGoals(visit),
    known: knownAnswer(visit, { named: [], askedAt: new Set(), whichAi: "" }),
    tools: toolsFor(visit, TOOLS, { used: new Set(), named: [] }),
  };
}

test("a goodbye is no wish, and needs no tool", async () => {
  for (const words of [
    "Right, I'm done, off I go. Thanks for everything, goodbye!",
    "Va bene, ho finito, me ne vado. Grazie di tutto, addio!",
    "Bueno, ya está, me voy. ¡Gracias por todo, adiós!",
    "Bon, j'ai fini, je m'en vais. Merci pour tout, au revoir !",
    "So, ich bin fertig, ich gehe jetzt. Danke für alles, tschüss!",
    "Das war alles, was ich wissen wollte. Auf Wiedersehen!",
    "Pronto, acabei, vou-me embora. Obrigada por tudo, adeus!",
    "Dobrze, skończyłam, idę. Dziękuję za wszystko, do widzenia!",
    "Gata, am terminat, plec. Mulțumesc pentru tot, la revedere!",
    "Tamam, bitirdim, gidiyorum. Her şey için teşekkürler, hoşça kalın!",
    "好了，我看完了，走了。谢谢，再见！",
  ]) {
    const { isForAWish, tools } = await opening(words);
    assert.equal(isForAWish, false, words);
    assert.deepEqual(tools, [], words);
  }
});

test("a wish or a trouble in front of a goodbye is seen to first", async () => {
  for (const [words, tool] of [
    ["I just want to kneel in my garden again. Thanks, goodbye!", "goal_finder"],
    ["Voglio tornare a ballare con mia moglie. Grazie, arrivederci!", "goal_finder"],
    ["Ich möchte wieder im Garten knien. Danke, tschüss!", "goal_finder"],
    ["When can I drive again after a new knee? Thanks, bye!", "recovery"],
    ["Quand pourrai-je conduire avec une prothèse du genou ? Merci, au revoir !", "recovery"],
  ]) {
    const { known, tools } = await opening(words);
    assert.ok(known || tools.includes(tool), `${words} ${tools}`);
  }
});
