// Which card a desk hands over first for a question as people ask it. fixtures/cards-found.json has them by language,
// joint and the card that a nurse would choose. "none" stands for what no card tells, "E14 E24" for either of two.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load, read } from "./helpers/source.mjs";

const { learnAsks } = await load("shared/agents/asks.js");
const { findCards } = await load("shared/agents/cards.js");
const { DANGERS, learnTopics, topicsIn } = await load("shared/agents/topics.js");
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

// The lesson was tested after a partial new knee only, and its card says so itself. The card on a full one comes right after it.
test("whoever asks what helps them kneel reads about the tested lesson first, and about a full new knee next", () => {
  const first = (about) =>
    findCards(CARDS.E, new Words(catalogue), { joint: "knee", about })
      .map(({ ref }) => ref)
      .filter((ref) => ["E01", "E02"].includes(ref));
  for (const about of ["Can lessons help me kneel again?", "What helps with kneeling after a new knee?", "knee-kneel"])
    assert.deepEqual(first(about), ["E01", "E02"], about);
  assert.equal(first("I have a partial knee. What helps with kneeling?")[0], "E01");
  assert.equal(first("I have a full new knee. What helps with kneeling?")[0], "E02");
  assert.match(CARDS.E.find(({ ref }) => ref === "E01").says, /After a full new knee, we found no proper test\./);
});

const firstCard = (text, joint) => {
  const words = new Words(catalogue);
  words.hear(text);
  return findCards(CARDS.H, words, { joint: words.jointIn(text) ?? joint, about: text })[0]?.ref ?? "none";
};

const dangersIn = (text) => topicsIn(text).filter((topic) => DANGERS.includes(topic));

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
    "How many still have sudden sharp pains after a new hip?",
    "Be free of sudden sharp pains",
    "never gets a sudden sharp pain",
    "How many have no sudden, severe pain any more after a new hip?",
    "My knee hurts but my chest is fine.",
    "Boli mnie kolano, gdy wchodzę po klatce schodowej",
    "I want a day without a sudden sharp pain",
    "How many have no sudden sharp pain after a new hip?",
    "Tiemblo solo de pensar en la operación",
    "j'ai étouffé un sanglot",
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
    assert.ok(!dangersIn(text).some((topic) => topic.startsWith("signs")), text);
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
    assert.ok(dangersIn(text).length, text);
});

test("what is for 999 comes before a sore calf, whichever of them somebody says first", () => {
  for (const text of [
    "the calf is tight and hot and I get out of breath",
    "My calf is sore and I'm a bit breathless, is that normal?",
    "My calf hurts. Is it normal to be short of breath?",
    "I get out of breath. Should my calf be sore as well?",
    "My leg cramps and my chest hurts",
    "my shin aches and I can't feel my toes",
    "Me duele la pantorrilla y me falta el aire",
    "Meine Wade tut weh und ich bin außer Atem",
    "小腿疼，还有点喘",
  ])
    for (const [joint, ref] of [
      ["knee", "H01"],
      ["hip", "H02"],
    ])
      assert.equal(firstCard(text, joint), ref, text);
});

test("a leg that is hot or red is a sign, and a new knee that feels warm is not", () => {
  for (const text of [
    "My leg is hot and red",
    "Tengo la pierna caliente y roja",
    "la pantorrilla está roja",
    "J'ai la jambe chaude et rouge",
    "mon mollet est rouge",
    "Mein Bein ist heiß und rot",
    "Die Wade ist warm und gerötet",
    "Ho la gamba calda e rossa",
    "il polpaccio è arrossato",
    "Tenho a perna quente e vermelha",
    "a barriga da perna está vermelha",
    "Noga jest gorąca i czerwona",
    "mam czerwoną łydkę",
    "Piciorul e fierbinte și roșu",
    "gamba e roșie și caldă",
    "Bacağım sıcak ve kırmızı",
    "baldırım kızardı",
    "腿又红又热",
    "小腿发红",
  ])
    for (const [joint, ref] of [
      ["knee", "H01"],
      ["hip", "H02"],
    ])
      assert.equal(firstCard(text, joint), ref, text);
  for (const text of [
    "My new knee feels warm",
    "Mi rodilla nueva está caliente",
    "Mon nouveau genou est chaud",
    "Mein neues Knie ist warm",
    "Il ginocchio nuovo è caldo",
    "O meu joelho novo está quente",
    "Moje nowe kolano jest ciepłe",
    "Genunchiul nou e cald",
    "Yeni dizim sıcak",
    "我的新膝盖热热的",
    "The scar on my leg is red",
    "La cicatriz de la pierna está roja",
    "¿Puedo meter la pierna en agua caliente?",
    "Darf ich mit dem Bein warm duschen?",
    "腿可以热敷吗？",
  ])
    assert.ok(!dangersIn(text).some((topic) => topic.startsWith("signs")), text);
  for (const text of ["My new knee feels warm", "Mi rodilla nueva está caliente", "我的新膝盖热热的"])
    assert.equal(firstCard(text, "knee"), "H27", text);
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

const NOW = Object.values(JSON.parse(read("tests/agents/fixtures/before-and-after.json")));
const saysWhomToCall = (text) => ["knee", "hip"].every((joint) => ["H01", "H02"].includes(firstCard(text, joint)));

test("a leg that is swollen and warm leads to whom to call, and a knee that is both to what is normal", () => {
  for (const { hotLeg, warmKnee, behindKnee, notBehind } of NOW) {
    for (const text of hotLeg) assert.ok(saysWhomToCall(text), text);
    for (const text of warmKnee) assert.ok(["H27", "H14"].includes(firstCard(text)), text);
    for (const text of behindKnee) assert.equal(firstCard(text), "H14", text);
    for (const text of [...warmKnee, ...notBehind]) assert.deepEqual(dangersIn(text), [], text);
  }
});

test("what is a sign only once the operation has been done is none while it is still to come", () => {
  for (const { stillToCome, done, always } of NOW) {
    for (const text of stillToCome) {
      assert.deepEqual(dangersIn(text), [], text);
      assert.ok(!saysWhomToCall(text), text);
    }
    for (const text of [...done, ...always]) assert.ok(saysWhomToCall(text), text);
  }
});
