// "How many are still happy after ten years?" "Does that hold for a partial knee?" "Can I trust it when one in four
// answered?" A question can hold more than the thing it wants a figure for, and an answer that passes over it answers
// something that nobody asked.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { prepareFigure } = await load("sites/main/js/route/figures.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { startOf } = await load("shared/agents/caption.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const { sayWhoAnswered } = await load("sites/main/js/what-else.js");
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
      "Is it easier with an Oxford knee?",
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

// The page says it under each answer, and there it has these words in three languages.
const ONE_IN_FOUR = {
  en: "About one in four told the NHS how it went.",
  es: "Cerca de una de cada cuatro personas contó al NHS cómo le fue.",
  zh: "每四个人中，约有一人把恢复情况告诉了NHS。",
};

test("whoever asks how reliable this is hears first how many answered, in the words of the page", async () => {
  const about = JSON.parse(FACTS)["counted-share"].value;
  assert.ok(about > 22 && about < 28, `${about} of 100 are no longer about one in four`);
  assert.ok(read("sites/main/js/page/answer.js").includes(ONE_IN_FOUR.en));
  for (const code of ["es", "zh"])
    assert.ok(read(`sites/main/js/page/languages/${code}.js`).includes(`"${ONE_IN_FOUR.en}": "${ONE_IN_FOUR[code]}"`));

  const { said } = await toldTo("How reliable is this? I'm a GP, and I'd want to know the response rate.");
  assert.ok(said.startsWith(ONE_IN_FOUR.en.slice(0, -1)), said);
  assert.equal(said.split("one in four").length, 2, said);
  const FOUR = { fr: "quatre", de: "vier", it: "quattro", pt: "quatro", pl: "cztery", ro: "patru", tr: "dört" };
  for (const code of ["en", "es", "zh", ...Object.keys(FOUR)]) {
    await learn(code);
    const { whoAnswered } = sentencesIn(code);
    assert.ok(
      ONE_IN_FOUR[code]
        ? whoAnswered.startsWith(ONE_IN_FOUR[code].slice(0, -1))
        : new RegExp(`^[^;]*\\b${FOUR[code]}[^;]*NHS[^;]*; `).test(whoAnswered),
      `${code}: ${whoAnswered}`,
    );
    // A report of ours has three sentences on the page, and the last one is where to read on.
    const all = sayWhoAnswered({ language: code }, { id: "knee-kneel" });
    assert.ok(all.includes(sentencesIn(code).ifTheyDidWorse(25, 30)), all);
    assert.equal(startOf(all, 3), all);
  }
});

/** Which share answered at all, and next to it a share of people of whom something is true. */
const HOW_MANY_ANSWERED = {
  en: [
    [
      "What share of patients answered?",
      "What percentage of patients replied?",
      "What proportion of people sent it back?",
      "How many of them filled it in?",
      "How many took part?",
      "Which percentage answered the questionnaire?",
    ],
    [
      "What percentage of patients can kneel?",
      "What share of people like me answered that they can kneel?",
      "How many went back to work?",
    ],
  ],
  es: [
    ["¿Qué porcentaje de pacientes contestó?"],
    ["¿Qué porcentaje de personas como yo contestó que podía arrodillarse?"],
  ],
  fr: [["Quel pourcentage de patients a répondu ?"], ["Combien ont répondu qu'ils pouvaient s'agenouiller ?"]],
  de: [["Welcher Anteil der Patienten hat geantwortet?"], ["Wie viele haben geantwortet, dass sie knien können?"]],
  it: [["Che percentuale di pazienti ha risposto?"], ["Quanti hanno risposto che riescono a inginocchiarsi?"]],
  pt: [["Que percentagem das pessoas respondeu ao questionário?"], ["Quantos responderam que conseguem ajoelhar-se?"]],
  pl: [["Jaki odsetek pacjentów odpowiedział?"], ["Ile osób odpowiedziało, że może klękać?"]],
  ro: [["Ce procent dintre pacienți a răspuns?"], ["Câți au răspuns că pot îngenunchea?"]],
  tr: [["Hastaların yüzde kaçı cevap verdi?"], ["Kaç kişi diz çökebiliyorum diye cevap verdi?"]],
  zh: [["有百分之多少的病人回答了？"], ["多少人回答说能跪下？"]],
};
for (const [code, [answered, others]] of Object.entries(HOW_MANY_ANSWERED))
  test(`${code}: whoever asks which share answered hears that it was about one in four`, async () => {
    for (const asked of answered) {
      const { said, say } = await toldTo(asked);
      assert.ok(said.includes(say.whoAnswered), `${asked}\n  -> ${said}`);
    }
    for (const asked of others) {
      const { said, say } = await toldTo(asked);
      assert.ok(!said?.includes(say.whoAnswered), `${asked}\n  -> ${said}`);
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
    "How was my Oxford knee score worked out?",
    "I've told my daughter about it.",
    "Will I be able to kneel?",
    "Should I wait another year?",
    "¿Me opero ahora o el año que viene?",
  ]) {
    const { said, say } = await toldTo(asked);
    for (const kind of kinds) assert.ok(!said.includes(say[kind]), `${asked}\n  -> ${kind}: ${said}`);
  }
});
