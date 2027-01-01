// "I keep lying awake thinking I won't wake up from the anaesthetic" became a goal on the page, and "I'm scared I will never
// walk again" one on the sheet. Nobody wishes for that. A worry gets a kind sentence, a real wish next to it still counts,
// and what to call 999 for is no answer to "Who will I talk to if I'm worried?"

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { asking, WISHES } from "./helpers/at-the-figure.mjs";
import { load, openVisit } from "./helpers/world.mjs";

const { isInAWorry, tellsAWorry } = await load("shared/agents/worries.js");
const { showReply } = await load("sites/main/js/replies.js");
const { learn } = await load("sites/main/js/sentences.js");

// A worry about the night, one about walking, and one with a wish next to it: going to a shop.
const WORRIES = {
  en: [
    "I keep lying awake thinking I won't wake up from the anaesthetic",
    "I'm scared I will never walk again",
    "I'm scared I will never walk again, I just want to walk to the shop",
  ],
  es: [
    "no duermo pensando que no voy a despertar de la anestesia",
    "tengo miedo de no volver a caminar nunca",
    "me da miedo no volver a andar, solo quiero ir a la tienda",
  ],
  fr: [
    "je n'en dors pas, j'ai peur de ne pas me réveiller de l'anesthésie",
    "j'ai peur de ne plus jamais marcher",
    "j'ai peur de ne plus jamais marcher, je veux juste aller au magasin",
  ],
  de: [
    "ich liege nachts wach und habe angst aus der narkose nicht aufzuwachen",
    "ich habe angst, dass ich nie wieder laufen kann",
    "ich habe angst, dass ich nie wieder gehen kann, ich will nur einkaufen gehen",
  ],
  it: [
    "non dormo pensando che non mi sveglierò dall'anestesia",
    "ho paura di non camminare mai più",
    "ho paura di non camminare mai più, vorrei solo andare al negozio",
  ],
  pt: [
    "não durmo a pensar que não vou acordar da anestesia",
    "tenho medo de nunca mais andar",
    "tenho medo de nunca mais andar, só quero ir à loja",
  ],
  pl: [
    "nie śpię po nocach, bo boję się, że nie obudzę się z narkozy",
    "boję się, że już nigdy nie będę chodzić",
    "boję się, że już nigdy nie będę chodzić, chcę tylko iść do sklepu",
  ],
  ro: [
    "nu dorm de frică să nu mă mai trezesc din anestezie",
    "mi-e frică să nu mai merg niciodată",
    "mi-e frică că nu voi mai merge niciodată, vreau doar să merg la magazin",
  ],
  tr: [
    "narkozdan uyanamamaktan korkup uyuyamıyorum",
    "bir daha yürüyemem diye korkuyorum",
    "bir daha yürüyemem diye korkuyorum, sadece alışverişe gitmek istiyorum",
  ],
  zh: ["我整晚睡不着，怕麻醉后醒不过来", "我怕以后再也走不了路", "我怕再也走不了路，我只想走到商店"],
};

async function first(words, language) {
  await learn(language);
  const { visit } = await openVisit({ words: [words] });
  await visit.finder.learn(words);
  visit.matchWords();
  return visit;
}

test("a worry about the operation is no goal, and a wish next to it is one", async () => {
  for (const [language, [night, walk, both]] of Object.entries(WORRIES)) {
    for (const words of [night, walk]) {
      const { goals } = await first(words, language);
      assert.deepEqual([tellsAWorry(words), goals.map(({ quote }) => quote)], [true, []], words);
    }
    const { goals } = await first(both, language);
    assert.equal(goals.length, 1, `${both}: ${goals.map(({ quote }) => quote)}`);
  }
});

test("an AI that takes a worry for a wish does not get it onto the page", async () => {
  const { visit } = await openVisit({ words: [WORRIES.en[0]] });
  const goals = [{ question: "knee-night", quote: WORRIES.en[0] }];
  assert.deepEqual(visit.propose({ joint: "knee", goals }).accepted, []);
  assert.deepEqual(visit.goals, []);
});

test("what hurts, and a fear of something that people were asked about, still count", async () => {
  for (const words of [
    "I lie awake with the pain",
    "I'm afraid of a fall on the stairs",
    "I'm worried about the stairs after the operation",
    "my knee keeps me awake and I never sleep through",
    "el dolor no me deja dormir",
    "ich habe angst vor der treppe nach der operation",
    "晚上疼得睡不着",
  ]) {
    assert.ok(!tellsAWorry(words) && !isInAWorry(words, words), words);
    assert.ok((await first(words, "en")).goals.length, words);
  }
});

test("a worry hears first that there is no shame in it, also with a goal on the page", async () => {
  for (const [language, worries] of Object.entries(WORRIES))
    for (const hasFigure of [false, true])
      for (const words of worries.slice(hasFigure ? 1 : 0, 2)) {
        await learn(language);
        const { said, say } = await asking(words, { hasFigure, wish: WISHES[language] });
        assert.equal(said, say.afraid, words);
      }
});

test("with a goal on the page the card on the anaesthetic comes, too, after a kind word", async () => {
  const { visit, said, say } = await asking(WORRIES.en[0]);
  assert.equal(said, null);
  const site = { kind: "recovery", name: "The recovery desk", short: "The recovery desk" };
  const { lead, nothing } = await showReply(visit, { site, request: WORRIES.en[0], refs: [], text: "", failed: false });
  assert.equal(lead, `Being afraid of an operation is nothing to be ashamed of. ${say.says(site.short)}`);
  assert.ok(nothing.startsWith("Being afraid"));
});

const TALK_TO = {
  en: "who will I talk to if I'm worried",
  es: "¿con quién puedo hablar si estoy preocupada?",
  fr: "à qui je peux parler si je suis inquiète",
  de: "mit wem kann ich reden, wenn ich mir sorgen mache",
  it: "con chi posso parlare se sono preoccupata",
  pt: "com quem posso falar se estiver preocupada",
  pl: "z kim mogę porozmawiać, jeśli się martwię",
  ro: "cu cine pot vorbi dacă sunt îngrijorată",
  tr: "endişelenirsem kiminle konuşabilirim",
  zh: "我担心的话可以找谁说",
};

test("whoever asks whom to talk to hears that, and nothing of 999", async () => {
  for (const [language, words] of Object.entries(TALK_TO)) {
    const { said, say } = await asking(words, { wish: WISHES[language] });
    assert.equal(said, say.whoToTalkTo, words);
  }
  for (const words of ["who can I talk to about my swollen leg", "who do I call if something goes wrong"])
    assert.equal((await asking(words)).said, null, words);
});

const CARDS = JSON.parse(read("sites/recovery/cards.json")).cards ?? JSON.parse(read("sites/recovery/cards.json"));

test("a card that the desk's agent did not choose counts only when the question names its topic", async () => {
  const { visit } = await openVisit();
  Object.defineProperty(visit, "partners", { value: { card: async (ref) => CARDS.find((card) => card.ref === ref) } });
  visit.showCards = async (refs) => ({ shown: refs });
  Object.defineProperty(visit, "cards", { value: CARDS });
  const RECOVERY = { kind: "recovery", name: "The recovery desk", short: "The recovery desk" };
  const shown = async (request, text, refs) =>
    (await showReply(visit, { site: RECOVERY, request, refs, text, failed: false })).shown.map(({ ref }) => ref);
  const none = "There is no card on this. The closest:";
  assert.deepEqual(await shown("could one hospital work out the figures of another", `${none} [H23]`, ["H23"]), []);
  assert.deepEqual(await shown("how do I shower", `${none} [H12] [H23]`, ["H12", "H23"]), ["H12"]);
  assert.deepEqual(await shown("how do I get on my feet", "Small steps [H23].", ["H23"]), ["H23"]);
  assert.deepEqual(await shown("is there somebody to talk to", "Call 999 [H01].", ["H01"]), []);
  for (const request of [
    "what are the signs of trouble",
    "my leg is very swollen",
    "I have a fever since the operation",
  ])
    assert.deepEqual(await shown(request, "Call 999 [H01].", ["H01"]), ["H01"], request);
});
