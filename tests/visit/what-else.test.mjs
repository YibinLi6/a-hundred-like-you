// "How many are still happy after ten years?" "Does that hold for a partial knee?" "Can I trust it when one in four
// answered?" A question can hold more than the thing it wants a figure for, and an answer that passes over it answers
// something that nobody asked.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { prepareFigure } = await load("sites/main/js/route/figures.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const FACTS = read("shared/catalogue/facts.json");

/** What the page says to somebody who has the answer for kneeling in front of them, and what it offers besides. */
async function toldTo(
  asked,
  first = "I want to kneel in my garden again and sleep through the night with my new knee.",
) {
  const { visit } = await openVisit({ words: [first] });
  await visit.finder.learn(first);
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  tapAll(visit);
  await visit.answer("knee-kneel");
  visit.go("answer", "knee-kneel");
  visit.say(asked);
  await Promise.all([learn(visit.finder.language), visit.finder.learn(asked)]);
  await prepareFigure(visit);
  return {
    said: knownAnswer(visit, { named: [], askedAt: new Set(), whichAi: "" }) ?? "",
    say: sentencesIn(visit.finder.language),
    finder: visit.finder,
  };
}

const figuresIn = (text) => [...text.matchAll(/\[(count|everyone):([a-z-]+)\]/g)].map(([, , id]) => id);

/** One sentence of languages/ in every answer, and the figures of nothing but `ids`. */
async function holds(kind, ids, questions, first) {
  for (const asked of questions) {
    const { said, say } = await toldTo(asked, first);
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
  await holds(
    "partial",
    [],
    [
      "Is a partial knee better for kneeling than a full one?",
      "¿Es mejor una prótesis parcial para arrodillarse?",
      "半膝置换是不是更容易跪？",
    ],
  );
  await holds("both", [], ["What about people who had both knees done?"]);
  await holds("paid", [], ["Does it go better for people who went private?", "自费做的人效果会不会好一些？"]);
  await holds("waiting", [], ["What happens to my knee if I wait another year?"]);
  await holds(
    "abroad",
    [],
    ["I live in Spain, do these numbers hold for me?", "Vivo en España, ¿esto de los ingleses vale para mí?"],
  );
});

for (const [code, { first, otherJoint, both, neither }] of Object.entries(
  JSON.parse(read("tests/visit/fixtures/sore-too.json")),
)) {
  test(`${code}: whoever has another sore joint hears that nobody was asked about it, and no desk is`, async () => {
    await holds("otherJoint", [], otherJoint, first);
    await holds("both", [], both, first);
    for (const asked of neither) {
      const { said, say } = await toldTo(asked, first);
      assert.ok(!said.includes(say.otherJoint) && !said.includes(say.both), `${asked}\n  -> ${said}`);
    }
  });
}

test("whoever doubts the figures because most did not answer hears what is known about them", async () => {
  const { fetch } = globalThis;
  globalThis.fetch = async () => new Response(FACTS);
  try {
    const { "knee-kneel-if-worse": worse, "knee-kneel-everyone": everyone } = JSON.parse(FACTS);
    for (const asked of [
      "Can I trust these numbers if only one in four answered?",
      "Si solo contesta uno de cada cuatro, esos números no valen nada, ¿no?",
      "只有四分之一的人回答了，这数字能信吗？",
    ]) {
      const { said, say } = await toldTo(asked);
      assert.ok(said.includes(say.whoAnswered) && said.includes(say.howSure), `${asked}\n  -> ${said}`);
      assert.ok(said.includes(say.ifTheyDidWorse(worse.value, everyone.value)), `${asked}\n  -> ${said}`);
    }
  } finally {
    globalThis.fetch = fetch;
  }
});

test("whoever trusts what the page shows, or not, hears what is known, and whoever trusts their knee has a goal", async () => {
  for (const asked of [
    "Can I trust that?",
    "Can I trust this?",
    "Can I trust it?",
    "Can I rely on that?",
    "Can that be trusted?",
    "How far can I trust that?",
    "Can I trust these numbers for a new knee?",
    "¿Puedo fiarme de eso?",
    "¿Son fiables las cifras para una rodilla nueva?",
    "这个能信吗？",
  ]) {
    const { said, say, finder } = await toldTo(asked);
    assert.ok(said.includes(say.whoAnswered), `${asked}\n  -> ${said}`);
    assert.deepEqual(finder.match(asked, "knee").goals, [], asked);
  }
  for (const [asked, goal] of [
    ["Can I trust my knee?", "knee-giveway"],
    ["Can I trust that knee?", "knee-giveway"],
    ["Can I trust this knee on the stairs?", "knee-giveway"],
    ["I can't trust it on the stairs", "knee-giveway"],
    ["I don't trust it any more", "knee-giveway"],
    ["No me fío de la rodilla", "knee-giveway"],
    ["Meinem Knie traue ich nicht mehr", "knee-giveway"],
    ["我的膝盖靠不住", "knee-giveway"],
  ]) {
    const { said, say, finder } = await toldTo(asked);
    assert.ok(!said.includes(say.whoAnswered), `${asked}\n  -> ${said}`);
    assert.ok(
      finder.match(asked, "knee").goals.some(({ question }) => question === goal),
      asked,
    );
  }
});

test("what only sounds like it gets none of these sentences", async () => {
  const kinds = [
    "onlyThen",
    "partial",
    "both",
    "redone",
    "paid",
    "waiting",
    "abroad",
    "ownWords",
    "whoAnswered",
    "otherFigure",
  ];
  for (const asked of [
    "I had the other one done 2 years ago.",
    "Can I fly to Spain after six weeks?",
    "Can I still go for a walk?",
    "What can I do while I wait?",
    "They gave me codeine.",
    "I've told my daughter about it.",
    "Will I be able to kneel?",
    "Should I wait another year?",
    "¿Me opero ahora o el año que viene?",
  ]) {
    const { said, say } = await toldTo(asked);
    for (const kind of kinds) assert.ok(!said.includes(say[kind]), `${asked}\n  -> ${kind}: ${said}`);
  }
});
