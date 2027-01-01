// The right card for the words people use, in ten languages, before any model is asked.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, read } from "./helpers/source.mjs";

const { findCards } = await load("shared/agents/cards.js");
const { allTopics, HELPERS, learnTopics, topicsIn } = await load("shared/agents/topics.js");
const { learnAsks } = await load("shared/agents/asks.js");
const { Words } = await load("shared/agents/words.js");
await Promise.all([learnTopics(), learnAsks()]);
const TOPICS = allTopics();

const catalogue = JSON.parse(read("shared/catalogue/catalogue.json"));
const cardsOf = (desk) => {
  const file = JSON.parse(read(`sites/${desk}/cards.json`));
  return Array.isArray(file) ? file : file.cards;
};
const CARDS = { H: cardsOf("recovery"), E: cardsOf("evidence") };
const LANGUAGES = ["es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"];

function first(text, letter) {
  const words = new Words(catalogue);
  words.hear(text);
  return findCards(CARDS[letter], words, { joint: words.jointIn(text) ?? undefined, about: text })[0]?.ref;
}

test("every topic we have words for stands on a card, and there are words for every topic of a card", () => {
  const onCards = new Set([...CARDS.H, ...CARDS.E].flatMap(({ topics }) => topics));
  assert.deepEqual(
    TOPICS.filter((topic) => !onCards.has(topic)),
    [],
  );
  assert.deepEqual(
    [...onCards].filter((topic) => !TOPICS.includes(topic)),
    ["risks"],
    "asks.js has the words for that one",
  );
});

test("how long the operation takes is not how long the recovery takes", () => {
  for (const text of [
    "How long does the operation take?",
    "¿Cuánto dura la operación?",
    "Combien de temps dure l'opération ?",
    "Wie lange dauert die Operation?",
    "手术要多久？",
  ])
    assert.deepEqual(topicsIn(text), ["the operation itself"], text);
  assert.ok(topicsIn("How long does it take to recover from the operation?").includes("recovery"));
});

test("each language has words for the same topics", async () => {
  const special = ["approach", "groin", "goals"]; // English only: few people ask, and an AI puts it into English
  for (const code of LANGUAGES) {
    const { default: own } = await load(`shared/agents/topics/${code}.js`);
    assert.deepEqual(
      TOPICS.filter((topic) => !special.includes(topic) && !own[topic]),
      [],
      code,
    );
    assert.deepEqual(
      Object.keys(own)
        .map((line) => line.replace(/ not$/, ""))
        .filter((line) => !HELPERS.has(line) && !TOPICS.includes(line)),
      [],
      code,
    );
  }
});

test("somebody who lives alone reads about that first", () => {
  for (const text of [
    "What do I need ready at home? I live on my own",
    "Who will help me the first days? I'll be on my own",
    "Je vis seule et je me fais opérer bientôt. Qui va s'occuper de moi ?",
    "Vivo sola. ¿Qué tengo que preparar?",
    "Ich lebe allein. Was muss ich vorbereiten?",
    "我一个人住，手术后怎么办？",
  ])
    assert.equal(first(text, "H"), "H04", text);
});

test("everyday words find the card that answers them", () => {
  for (const [ref, text] of [
    ["H01", "Who do I ring if the knee is hot and I'm shivery?"],
    ["H06", "How long will they keep me in for a new hip?"],
    ["H07", "How do I get into a car after the operation?"],
    ["H08", "Which leg goes first on the stairs?"],
    ["H09", "What painkillers will I get?"],
    ["H10", "When do the staples come out?"],
    ["H12", "When can I have a shower?"],
    ["H15", "I can't wee since the operation"],
    ["H01", "When should I worry?"],
    ["H04", "Who can help me at home?"],
    ["H04", "Do I need somebody with me at night?"],
    ["H04", "Brauche ich jemanden bei mir?"],
    ["H22", "When will I feel normal again?"],
    ["H16", "How far can I bend with my new hip?"],
    ["H17", "Should I use a stick at first?"],
    ["H19", "When can I drive again?"],
    ["H20", "When can I go back to my job?"],
    ["H21", "Is it safe to kneel on a new knee?"],
    ["E04", "Does physio work after a new knee?"],
    ["E10", "Is there anything that gets people back to their hobbies sooner?"],
    ["E16", "Does a new knee help you sleep better?"],
    ["E20", "Is it worth doing exercises before my knee operation?"],
    ["E22", "Can I choose another hospital if the wait is too long?"],
    ["E23", "What happens if I do without the operation?"],
    ["H08", "¿Qué pierna va primero en las escaleras?"],
    ["H19", "Wann darf ich wieder Auto fahren?"],
    ["H12", "Quand est-ce que je peux prendre une douche ?"],
    ["H10", "Quando mi tolgono i punti?"],
    ["H15", "Estou com prisão de ventre desde a operação."],
    ["H17", "Jak długo będę chodzić o kulach?"],
    ["H20", "Când mă pot întoarce la serviciu?"],
    ["H20", "I'm a brickie, when am I back on site?"],
    ["H20", "Soy panadero, ¿cuándo vuelvo al tajo?"],
    ["H20", "je suis boulanger, je reprends quand"],
    ["H20", "quand est-ce que je reprends le taf"],
    ["H20", "Wann stehe ich wieder in der Backstube?"],
    ["H20", "Quando torno in bottega?"],
    ["H20", "Quando volto ao serviço?"],
    ["H20", "İş başı ne zaman?"],
    ["H20", "啥时候能回去干活"],
    ["H08", "Ameliyattan sonra merdiven çıkarken hangi ayağımı önce atmalıyım?"],
    ["H19", "手术后多久可以开车？"],
  ])
    assert.equal(first(text, ref[0]), ref, text);
});

test("a number or somebody's age names no topic", () => {
  const all = (text, letter, joint) => {
    const words = new Words(catalogue);
    words.hear(text);
    return findCards(CARDS[letter], words, { joint, about: text }).map(({ ref }) => ref);
  };
  // A card is for "weeks 6 to 12", and another one says how many years a joint lasts.
  assert.deepEqual(all("My grandson is 12 and gets a new hip. When can he play football again?", "H", "hip"), ["H26"]);
  assert.deepEqual(all("a number from 0 to 1", "H"), []);
  assert.ok(!all("New hip. How many can put on their socks? A man, 66 years old.", "E", "hip").includes("E26"));
  assert.deepEqual(all("Can a 68-year-old woman ride a bicycle after a new hip?", "E", "hip"), []);
  for (const text of [
    "How many years will it last?",
    "How long does a new hip last?",
    "¿Cuántos años dura una prótesis de cadera?",
    "人工髋关节能用几年？",
    "Combien d'années dure une prothèse ?",
  ])
    assert.equal(all(text, "E", "hip")[0], "E26", text);
});

test("a topic of several words is met only by all of them", () => {
  for (const text of [
    "How can I make my home safe?",
    "Will it make me tired?",
    "How do I make an appointment?",
    "Should I stop smoking before the operation?",
    "When can I train again?",
  ])
    assert.ok(!["H24", "H25", "H29"].includes(first(text, "H")), text);
  assert.equal(first("How can I make my home safe?", "H"), "H03");
  assert.equal(first("When can I train again?", "H"), "H26");
  assert.equal(first("When do I have to stop eating?", "H"), "H29");
  assert.equal(first("When can I make love again?", "H"), "H25");
  assert.equal(first("When can I put weight on my leg?", "H"), "H23");
  assert.equal(first("When can I take the train again?", "H"), "H24");
});

test("the card on sex goes to nobody who did not name it", () => {
  const SEX = CARDS.H.find(({ topics }) => topics.includes("sex")).ref;
  const found = (text, joint = "hip") => {
    const words = new Words(catalogue);
    words.hear(text);
    return findCards(CARDS.H, words, { joint, about: text }).map(({ ref }) => ref);
  };
  for (const text of [
    "What should I avoid in weeks 6 to 12?",
    "When can I ride a bike again?",
    "Which positions are safe in bed?",
    "What is normal after 6 weeks?",
    "Is it comfortable to sit?",
  ])
    assert.ok(!found(text).includes(SEX), `${text} ${found(text)}`);
  for (const text of [
    "When can we have sex again?",
    "When can we make love?",
    "¿Cuándo puedo volver a tener relaciones?",
    "多久可以同房？",
    "Quand puis-je refaire l'amour ?",
    "Wann darf ich wieder Sex haben?",
    "Quando posso avere di nuovo rapporti?",
    "Quando posso ter relações?",
    "Kiedy mogę znów uprawiać seks?",
    "Când pot avea din nou relații sexuale?",
    "Cinsel ilişki ne zaman olabilir?",
  ])
    assert.equal(found(text)[0], SEX, text);
});

test("people say that their own knee is worn out, and that is not how long a new one lasts", () => {
  for (const [code, texts] of Object.entries({
    en: ["My knee is worn out.", "The joint is worn down, bone on bone."],
    de: ["Mein Knie ist abgenutzt.", "Ich habe Verschleiß im Knie."],
    es: ["Tengo desgaste en la rodilla."],
    fr: ["Mon genou est usé."],
    it: ["Ho l'usura della cartilagine al ginocchio."],
    pt: ["Tenho desgaste no joelho."],
    ro: ["Am uzură la genunchi."],
    tr: ["Diz eklemim aşınmış."],
    pl: ["Mam zużycie stawu kolanowego."],
    zh: ["我膝盖磨损了。", "我的膝盖磨坏了。", "我的关节老化了。"],
  }))
    for (const text of texts) assert.deepEqual(topicsIn(text), [], `${code}: ${text}`);
  for (const text of [
    "Do new knees wear out?",
    "Will it wear out?",
    "Nutzt sich die Prothese ab?",
    "¿Se desgasta la rodilla nueva?",
    "La prothèse s'use-t-elle ?",
    "L'usura della protesi dopo quanti anni?",
    "A prótese tem desgaste?",
    "Se uzează proteza?",
    "Protez aşınır mı?",
    "Czy endoproteza się zużywa?",
    "新膝盖会磨损吗？",
  ]) {
    assert.equal(topicsIn(text)[0], "how long it lasts", text);
  }
});

// No card of ours is about that, and a card on something near it would pass for an answer.
test("losing weight before the operation is not doing without it, and no exercise", () => {
  const BEFORE = {
      en: "Does losing weight help before a knee replacement?",
      es: "¿Tengo que adelgazar antes de la operación?",
      fr: "Dois-je maigrir avant l'opération ?",
      de: "Muss ich vor der OP abnehmen?",
      it: "Devo dimagrire prima dell'operazione?",
      pt: "Tenho de emagrecer antes da operação?",
      pl: "Czy muszę schudnąć przed operacją?",
      ro: "Trebuie să slăbesc înainte de operație?",
      tr: "Ameliyattan önce kilo vermem gerekir mi?",
      zh: "手术前要先减肥吗？",
    },
    INSTEAD = {
      en: "Would losing weight help instead of an operation?",
      es: "¿Bastaría con adelgazar en vez de operarme?",
      fr: "Est-ce que maigrir suffirait au lieu d'une opération ?",
      de: "Reicht es abzunehmen statt einer Operation?",
      it: "Basta dimagrire invece di operarsi?",
      pt: "Basta emagrecer em vez de ser operado?",
      pl: "Czy wystarczy schudnąć zamiast operacji?",
      ro: "Ajunge să slăbesc în loc de operație?",
      tr: "Ameliyat yerine kilo vermek yeter mi?",
      zh: "减肥能不能代替手术？",
    };
  for (const [code, text] of Object.entries(BEFORE)) assert.deepEqual(topicsIn(text), [], `${code}: ${text}`);
  for (const [code, text] of Object.entries(INSTEAD))
    assert.ok(topicsIn(text).includes("without the operation"), `${code}: ${text}`);
});

test("a bungalow has no stairs", () =>
  assert.deepEqual(topicsIn("I live alone in a bungalow. It's my knee."), ["living alone"]));

test("small talk has no topic", () => {
  for (const text of [
    "She is my rock",
    "That is all right",
    "Is it normal to feel low?",
    "Am I alone in feeling this?",
    "Thank you, that helps",
    "Gracias por todo",
    "Das ist nett von Ihnen",
    "谢谢你",
  ])
    assert.deepEqual(topicsIn(text), [], text);
});
