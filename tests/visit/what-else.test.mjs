// "How many are still happy after ten years?" "Does that hold for a partial knee?" "Can I trust it when one in four
// answered?" A question can hold more than the thing it wants a figure for, and an answer that passes over it answers
// something that nobody asked.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { knownAnswer, prepareFigure } = await load("sites/main/js/route.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const FACTS = read("shared/catalogue/facts.json");

/** What the page says to somebody who has the answer for kneeling in front of them, and what it offers besides. */
async function toldTo(asked) {
  const { visit } = await openVisit({ words: ["I want to kneel in my garden again and sleep through the night with my new knee."] });
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  tapAll(visit);
  await visit.answer("knee-kneel");
  visit.go("answer", "knee-kneel");
  visit.say(asked);
  await Promise.all([learn(visit.finder.language), visit.finder.learn(asked)]);
  await prepareFigure(visit);
  return { said: knownAnswer(visit, { named: [], askedAt: new Set(), whichAi: "" }) ?? "", say: sentencesIn(visit.finder.language) };
}

const figuresIn = (text) => [...text.matchAll(/\[(count|everyone):([a-z-]+)\]/g)].map(([, , id]) => id);

/** One sentence of languages/ in every answer, and the figures of nothing but `ids`. */
async function holds(kind, ids, questions) {
  for (const asked of questions) {
    const { said, say } = await toldTo(asked);
    assert.ok(said.includes(say[kind]), `${asked}\n  -> ${said || "(the guide's AI)"}`);
    assert.deepEqual([...new Set(figuresIn(said))], ids, asked);
  }
}

test("a question about another time gets the figure, and hears that people were asked only once", async () => {
  await holds("onlyThen", ["knee-result"], ["How many people are still happy with their knee after ten years?"]);
  await holds("onlyThen", ["knee-stairs"], ["¿Y dentro de cinco años seguiré pudiendo subir escaleras?"]);
  await holds("onlyThen", ["knee-wash"], ["手术后两个星期，有多少人能自己洗澡？"]);
  const { said, say } = await toldTo("Can people kneel again six months after the operation?");
  assert.ok(!said.includes(say.onlyThen), "six months is when they were asked");
});

test("what the records don't tell is said, and no figure passes for it", async () => {
  await holds("partial", [], ["Is a partial knee better for kneeling than a full one?", "¿Es mejor una prótesis parcial para arrodillarse?", "半膝置换是不是更容易跪？"]);
  await holds("both", [], ["What about people who had both knees done?"]);
  await holds("paid", [], ["Does it go better for people who went private?", "自费做的人效果会不会好一些？"]);
  await holds("waiting", [], ["What happens to my knee if I wait another year?"]);
  await holds("abroad", [], ["I live in Spain, do these numbers hold for me?", "Vivo en España, ¿esto de los ingleses vale para mí?"]);
});

test("whoever has another sore joint hears that nobody was asked about it, and no desk is", async () => {
  await holds("otherJoint", [], ["My hip hurts too. Does that matter?", "both my knees are bad, does that count?", "My other knee is just as bad.", "What if the other knee is bad too?", "También me duele la cadera. ¿Eso importa?", "tengo las dos rodillas mal, ¿eso cuenta?", "我的髋也疼，有关系吗？", "两个膝盖都不好，算吗？"]);
  await holds("both", [], ["I had the other knee done last year too, does that count?", "Me operaron de las dos rodillas, ¿cuenta igual?", "两个膝盖都换过的人呢？"]);
  for (const asked of ["My other knee hurts too, what can I take for it?", "I also want to sleep, both my knees are bad"]) {
    const { said, say } = await toldTo(asked);
    assert.ok(!said.includes(say.otherJoint), asked);
  }
});

test("whoever doubts the figures because most did not answer hears what is known about them", async () => {
  const { fetch } = globalThis;
  globalThis.fetch = async () => new Response(FACTS);
  try {
    const { "knee-kneel-if-worse": worse, "knee-kneel-everyone": everyone } = JSON.parse(FACTS);
    for (const asked of ["Can I trust these numbers if only one in four answered?", "Si solo contesta uno de cada cuatro, esos números no valen nada, ¿no?", "只有四分之一的人回答了，这数字能信吗？"]) {
      const { said, say } = await toldTo(asked);
      assert.ok(said.includes(say.whoAnswered) && said.includes(say.howSure), `${asked}\n  -> ${said}`);
      assert.ok(said.includes(say.ifTheyDidWorse(worse.value, everyone.value)), `${asked}\n  -> ${said}`);
    }
  } finally { globalThis.fetch = fetch; }
});

test("what only sounds like it gets none of these sentences", async () => {
  const kinds = ["onlyThen", "partial", "both", "redone", "paid", "waiting", "abroad", "ownWords", "whoAnswered", "otherFigure"];
  for (const asked of [
    "I had the other one done 2 years ago.", "Can I fly to Spain after six weeks?", "Can I still go for a walk?", "What can I do while I wait?",
    "They gave me codeine.", "I've told my daughter about it.", "Will I be able to kneel?", "Should I wait another year?", "¿Me opero ahora o el año que viene?",
  ]) {
    const { said, say } = await toldTo(asked);
    for (const kind of kinds) assert.ok(!said.includes(say[kind]), `${asked}\n  -> ${kind}: ${said}`);
  }
});
