// "What is the confidence interval, and how was it calculated?" With a figure in front of them people mean ours, which "How
// sure is this?" explains. It once went to another team's glossary. "What does confidence interval mean?" still does.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { load, openVisit, PUBLISHED, tapAll } from "./helpers/world.mjs";

const { learnLife } = await load("sites/main/js/life.js");
const { Neighbours } = await load("sites/main/js/neighbours.js");
const { neighboursAt } = await load("sites/main/js/neighbour-list.js");
const { prepareFigure } = await load("sites/main/js/route/figures.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");

PUBLISHED.set("http://localhost/neighbours.json", read("sites/main/neighbours.json"));
const LIST = await neighboursAt("http://localhost/");
const WISH = "I want to kneel in my garden again. It's my knee.";

/** What somebody hears to a question, and whether it is one for another team's website. */
async function asking(words, { hasFigure = true } = {}) {
  const { visit } = await openVisit({ words: hasFigure ? [WISH] : [] }),
    { finder } = visit;
  if (hasFigure) {
    await finder.learn(WISH);
    visit.matchWords();
    for (const { id } of visit.goals) visit.keep(id);
    tapAll(visit);
    await visit.answer("knee-kneel");
    visit.go("answer", "knee-kneel");
  }
  visit.say(words);
  await Promise.all([learn(finder.language), finder.learn(words), learnLife(finder, words)]);
  const neighbours = new Neighbours(visit, { load: async () => LIST });
  await neighbours.read(words);
  await prepareFigure(visit);
  const said = neighbours.isOn ? null : knownAnswer(visit, { named: [], askedAt: new Set(), whichAi: "" });
  return { isTheirs: neighbours.isOn, said, say: sentencesIn(finder.language) };
}

const OURS = [
  "What is the confidence interval, and how was it calculated?",
  "What's the confidence interval on that?",
  "What's your confidence interval?",
  "What's the range around that number?",
  "How wide is this range?",
  "Where does this range come from?",
  "How did you work out the range?",
  "What's your margin of error?",
  "What is the 95% interval for that figure?",
  "How was it calculated?",
  "How did you work this out?",
  "¿Cuál es el intervalo de confianza y cómo se calculó?",
  "Quel est l'intervalle de confiance, et comment a-t-il été calculé ?",
  "Wie groß ist das Konfidenzintervall, und wie wurde es berechnet?",
  "Qual è l'intervallo di confidenza, e come è stato calcolato?",
  "Qual é o intervalo de confiança, e como foi calculado?",
  "Jaki jest przedział ufności i jak go obliczono?",
  "Care este intervalul de încredere și cum a fost calculat?",
  "Bunun güven aralığı ne kadar ve nasıl hesaplandı?",
  "这个数字的置信区间是多少？怎么算出来的？",
];
/** How a figure was worked out, and next to it what else is worked out, or has a range. */
const WORKED_OUT = {
  en: [
    ["How is the 14 calculated?", "How was that number worked out?", "And the range on it?"],
    [
      "How is my sick pay calculated?",
      "How do they calculate the waiting list?",
      "What's the range on that knee, how far does it bend?",
      "How is the price range worked out?",
    ],
  ],
  es: [
    ["¿Cómo se calcula este número?", "¿Cómo se calculó?"],
    ["¿Cómo se calcula la lista de espera?", "¿Cuál es el rango de movimiento normal?"],
  ],
  fr: [
    ["Comment avez-vous calculé ce chiffre ?", "Comment est-ce calculé ?"],
    ["Comment est calculé mon arrêt de travail ?", "Quelle est la fourchette de prix ?"],
  ],
  de: [
    ["Wie habt ihr diese Zahl berechnet?", "Wie wurde das berechnet?"],
    ["Wie wird das Krankengeld berechnet?", "Tut dieser Bereich weh?"],
  ],
  it: [
    ["Come è stato calcolato questo numero?", "Come si calcola?"],
    ["Come viene calcolata la lista d'attesa?", "Come si calcola la malattia?"],
  ],
  pt: [
    ["Como foi calculado este número?", "Como é que isto foi calculado?"],
    ["Como se calcula a lista de espera?", "Como é calculada a baixa?"],
  ],
  pl: [
    ["Jak obliczono tę liczbę?", "Jak to obliczyliście?"],
    ["Jak obliczany jest czas oczekiwania?", "Jak się liczy zwolnienie?"],
  ],
  ro: [
    ["Cum a fost calculată cifra asta?", "Cum ați calculat asta?"],
    ["Cum e calculată lista de așteptare?", "Cum se calculează concediul medical?"],
  ],
  tr: [
    ["Bu sayı nasıl hesaplandı?", "Nasıl hesapladınız?"],
    ["Bekleme süresi nasıl hesaplanıyor?", "Hastalık parası nasıl hesaplanıyor?"],
  ],
  zh: [
    ["这个数字怎么算的？", "怎么算出来的？"],
    ["住院费怎么算的？", "等手术的时间是怎么算的？", "膝盖活动范围是多少？"],
  ],
};
const A_WORD = [
  "What does confidence interval mean?",
  "What is a confidence interval?",
  "What are confidence intervals?",
  "What does a 95% confidence interval mean?",
  "What's a p value?",
  "What does median mean?",
  "¿Qué es un intervalo de confianza?",
  "C'est quoi un intervalle de confiance ?",
  "Was ist ein Konfidenzintervall?",
  "O que é um intervalo de confiança?",
  "Co to jest przedział ufności?",
  "Ce este un interval de încredere?",
  "Güven aralığı ne demek?",
  "什么是置信区间？",
];

test("whoever asks for the range of the figure in front of them is led to it, and no other website is asked", async () => {
  for (const words of OURS) {
    const { isTheirs, said, say } = await asking(words);
    assert.deepEqual([isTheirs, said], [false, say.itsRange], words);
    assert.ok(
      say.itsRange.includes(say.howSure.match(/["“].+["”]/)[0]),
      `${say.itsRange} names another part than ${say.howSure}`,
    );
  }
});

test("what a word means is still a question for the other team, and so is all of it without a figure", async () => {
  for (const words of A_WORD) assert.ok((await asking(words)).isTheirs, words);
  assert.ok(
    (await asking("What is the confidence interval, and how was it calculated?", { hasFigure: false })).isTheirs,
  );
});

test("another range, or something else that is worked out, is not about the figure", async () => {
  for (const words of [
    "What is the range of motion I should get?",
    "Will the range of movement come back?",
    "How do I get the range back?",
    "How far will it bend, what is the normal range?",
    "How do I work out when to take my tablets?",
    "How do they work out which size knee I need?",
    "How did you get on with the stairs?",
    "How is it done?",
    "How was it for the others?",
    "How long is it until I can kneel?",
  ]) {
    const { said, say } = await asking(words);
    assert.notEqual(said, say.itsRange, words);
  }
});

for (const [code, [ours, others]] of Object.entries(WORKED_OUT))
  test(`${code}: how our figure was worked out is one question, and how anything else is another`, async () => {
    for (const words of ours) {
      const { said, say } = await asking(words);
      assert.equal(said, say.itsRange, words);
    }
    for (const words of others) {
      const { said, say } = await asking(words);
      assert.notEqual(said, say.itsRange, words);
    }
  });
