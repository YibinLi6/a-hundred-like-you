// Which card a desk hands over first for a question as people ask it. fixtures/cards-found.json has them by language,
// joint and the card that a nurse would choose. "none" stands for what no card tells, "E14 E24" for either of two.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load, read } from "./helpers/source.mjs";

const { learnAsks } = await load("shared/agents/asks.js");
const { findCards } = await load("shared/agents/cards.js");
const { learnTopics, topicsIn } = await load("shared/agents/topics.js");
const { urgentSign } = await load("shared/agents/urgent.js");
const { Words } = await load("shared/agents/words.js");
await Promise.all([learnAsks(), learnTopics()]);

const CARDS = Object.fromEntries(
  [
    ["H", "recovery"],
    ["E", "evidence"],
  ].map(([letter, desk]) => [letter, JSON.parse(read(`sites/${desk}/cards.json`))]),
);

for (const [code, joints] of Object.entries(JSON.parse(read("tests/agents/fixtures/cards-found.json")))) {
  test(`${code}: each question finds the card that answers it, and what no card tells finds none`, () => {
    const wrong = [];
    for (const [joint, cards] of Object.entries(joints)) {
      for (const [names, texts] of Object.entries(cards)) {
        const wanted = names.split(" "),
          desks = wanted.includes("none") ? Object.keys(CARDS) : [wanted[0][0]];
        for (const text of texts) {
          const words = new Words(catalogue);
          words.hear(text);
          const found =
            desks
              .map(
                (desk) => findCards(CARDS[desk], words, { joint: words.jointIn(text) ?? joint, about: text })[0]?.ref,
              )
              .find(Boolean) ?? "none";
          if (!wanted.includes(found)) wrong.push(`"${text}" is for ${names}, and finds ${found}`);
        }
      }
    }
    assert.deepEqual(wrong, []);
  });
}

test("the card on a full new knee comes before the one on a partial knee, unless somebody has that", () => {
  const first = (about) =>
    findCards(CARDS.E, new Words(catalogue), { joint: "knee", about })
      .map(({ ref }) => ref)
      .filter((ref) => ["E01", "E02"].includes(ref));
  for (const about of ["Can lessons help me kneel again?", "What helps with kneeling after a new knee?", "knee-kneel"])
    assert.deepEqual(first(about), ["E02", "E01"], about);
  assert.equal(first("I have a partial knee. What helps with kneeling?")[0], "E01");
});

const firstCard = (text, joint) => {
  const words = new Words(catalogue);
  words.hear(text);
  return findCards(CARDS.H, words, { joint: words.jointIn(text) ?? joint, about: text })[0]?.ref ?? "none";
};

// A blood clot hurts in the calf. The card on painkillers says nothing of that.
for (const [code, { H14, H11, others }] of Object.entries(JSON.parse(read("tests/agents/fixtures/sore-calf.json")))) {
  test(`${code}: a sore calf finds the card that says whom to call, and so does a leg that throbs or cramps`, () => {
    const wrong = [];
    for (const [ref, texts] of Object.entries({ H14, H11 }))
      for (const text of texts)
        for (const joint of ["knee", "hip"]) {
          const found = firstCard(text, joint);
          if (found !== ref) wrong.push(`"${text}" is for ${ref}, and finds ${found} (${joint})`);
        }
    for (const text of others)
      if (topicsIn(text).some((topic) => ["a sore calf", "leg cramps"].includes(topic)))
        wrong.push(`"${text}" tells of no sore calf`);
    assert.deepEqual(wrong, []);
  });
}

test("whoever asks shyly about a sign of danger reads whom to call", async () => {
  const wrong = [],
    asked = JSON.parse(read("tests/agents/fixtures/signs-asked.json"));
  const owners = CARDS.H.filter(({ signs }) => signs),
    signsOf = (card) => card.signs.flatMap((one) => one.if);
  assert.deepEqual(new Set(Object.keys(asked.en)), new Set(owners.flatMap(signsOf)), "each sign has its sentences");
  for (const [sign, { also, asked: texts }] of Object.entries(asked).flatMap(([, signs]) => Object.entries(signs)))
    for (const text of texts) {
      if (await urgentSign(text)) continue; // the notice says it before any card does
      const theirs = owners.filter((card) => signsOf(card).includes(sign)); // one for a knee and one for a hip, or either
      for (const { joints } of theirs) {
        const found = firstCard(text, joints[0]);
        if (![...theirs.map(({ ref }) => ref), ...also].includes(found))
          wrong.push(`"${text}" asks about "${sign}", and finds ${found}`);
      }
    }
  assert.deepEqual(wrong, []);
});

test("whoever only names a word of such a sign gets the card on what they ask", () => {
  for (const text of [
    "What breathing exercises should I do?",
    "Do I need a chest x-ray before the operation?",
    "I have a heart condition. Which anaesthetic will I get?",
    "Will the pain get worse if I wait?",
    "The pain is worse at night, what can I take?",
    "Is the pain worse than with a hip?",
    "I'm confused by all this advice. When can I drive?",
    "How do I walk further each day?",
    "How do I walk further without getting out of breath?",
    "I was told I can't put weight on it yet. How do I do the stairs?",
    "How do I move my knee in bed?",
    "What shape is the new knee?",
    "My pain gets worse every month. What if I wait?",
    "The pain has got worse over the years",
    "It hurts more each winter",
    "Every year the pain gets worse",
    "I feel awful about asking my daughter for help",
    "I feel dreadful for leaving my husband alone",
    "It hurts when I pull my knee to my chest",
    "How do I bring my knee up to my chest?",
    "There's a numb patch next to my scar",
    "Is it normal to feel low?",
    "The plaster is stuck to my skin, how do I get it off?",
    "My arthritis is getting worse every day. When will I get my date?",
    "El dolor empeora cada año",
    "La douleur empire chaque année",
    "Die Schmerzen werden jedes Jahr schlimmer",
    "Il dolore peggiora ogni anno",
    "A dor piora a cada ano",
    "Ból nasila się z roku na rok",
    "Durerea se agravează în fiecare an",
    "Ağrım her yıl artıyor",
    "这几年膝盖越来越疼",
    "¿Qué ejercicios de respiración hago?",
    "¿Hace falta una radiografía de pecho?",
    "¿A qué temperatura me ducho?",
    "要做深呼吸练习吗？",
    "要拍胸片吗？",
    "膝盖发热正常吗？",
  ])
    assert.ok(!topicsIn(text).includes("signs of danger"), text);
});

test("a pain that gets worse from day to day, or in the chest, is a sign, whatever else stands beside it", () => {
  for (const text of [
    "The pain is getting worse every day",
    "My hip hurts more than yesterday",
    "I've felt awful for three days",
    "When I lift my leg my chest hurts",
    "Since the injection I feel a pain in my chest",
    "El dolor empeora cada día",
    "Die Schmerzen werden immer schlimmer",
    "La douleur augmente depuis hier",
    "Il dolore peggiora da ieri",
    "A dor está a piorar",
    "Ból nasila się od wczoraj",
    "Durerea se agravează",
    "Ağrım artıyor",
    "一天比一天疼",
  ])
    assert.ok(topicsIn(text).includes("signs of danger"), text);
});

test("a sore calf comes first next to a question about something else, and its card is not lost", () => {
  for (const text of ["My calf hurts. When can I drive?", "My calf hurts. When can I have a shower?"]) {
    const words = new Words(catalogue);
    words.hear(text);
    const refs = findCards(CARDS.H, words, { joint: "hip", about: text }).map(({ ref }) => ref);
    assert.equal(refs[0], "H14", text);
    assert.ok(refs.includes(text.includes("drive") ? "H19" : "H12"), `${text} ${refs}`);
  }
});
