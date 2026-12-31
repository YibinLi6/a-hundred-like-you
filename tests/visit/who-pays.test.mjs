// "Who pays you for this? Are you flogging operations for some private hospital?" asks who stands behind this page. Once it
// was told that only operations paid by the NHS are counted, which sounds like dodging. "Do you count private patients?" is
// the question for that sentence.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, openVisit } from "./helpers/world.mjs";

const { prepareFigure } = await load("sites/main/js/route/figures.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");

const FIRST = {
  en: "I want to kneel in my garden again. It's my knee.",
  es: "Quiero volver a arrodillarme en mi jardín. Es la rodilla.",
  fr: "Je veux pouvoir m'agenouiller dans mon jardin. C'est le genou.",
  de: "Ich möchte wieder im Garten knien können. Es ist das Knie.",
  it: "Vorrei inginocchiarmi di nuovo in giardino. È il ginocchio.",
  pt: "Quero voltar a ajoelhar-me no jardim. É o joelho.",
  pl: "Chcę znowu klękać w ogrodzie. Chodzi o kolano.",
  ro: "Vreau să pot îngenunchea din nou în grădină. E genunchiul.",
  tr: "Bahçemde yeniden diz çökmek istiyorum. Dizim ağrıyor.",
  zh: "我想重新能在花园里跪下。是膝盖。",
};

const ON_THE_PAGE = {
  en: [
    "Who pays you for this? Are you flogging operations for some private hospital?",
    "Do private clinics pay you?",
    "Are you paid by a private hospital?",
    "Is a private hospital behind this?",
    "Is this advertising for a private clinic?",
    "Are you owned by Bupa?",
    "Do you get commission from private hospitals?",
    "Is this page paid for by a private clinic?",
    "Are you trying to sell me a private operation?",
    "Who stands behind this website?",
    "Who earns money from this?",
    "Which company runs this?",
  ],
  es: [
    "¿Quién os paga por esto? ¿Vendéis operaciones para alguna clínica privada?",
    "¿Quién está detrás de esta página? ¿Una clínica privada?",
    "¿Quién gana dinero con esto?",
  ],
  fr: [
    "Qui vous paie pour ça ? Vous vendez des opérations pour une clinique privée ?",
    "Est-ce qu'une clinique privée vous paie ?",
    "Qui gagne de l'argent avec ça ?",
  ],
  de: [
    "Wer bezahlt euch dafür? Verkauft ihr Operationen für eine Privatklinik?",
    "Wer steckt hinter dieser Seite?",
    "Wer verdient daran?",
  ],
  it: [
    "Chi vi paga per questo? Vendete operazioni per una clinica privata?",
    "Chi c'è dietro questo sito? Una clinica privata?",
    "Chi ci guadagna?",
  ],
  pt: [
    "Quem vos paga por isto? Vendem operações para algum hospital privado?",
    "Quem está por trás desta página? Uma clínica privada?",
    "Quem ganha dinheiro com isto?",
  ],
  pl: [
    "Kto wam za to płaci? Sprzedajecie operacje dla prywatnej kliniki?",
    "Czy płaci wam prywatna klinika?",
    "Kto na tym zarabia?",
  ],
  ro: [
    "Cine vă plătește pentru asta? Vindeți operații pentru o clinică privată?",
    "Cine e în spatele acestei pagini? O clinică privată?",
    "Cine câștigă bani din asta?",
  ],
  tr: [
    "Bunun için size kim para ödüyor? Özel bir hastane için ameliyat mı satıyorsunuz?",
    "Bu sayfanın arkasında kim var? Özel bir hastane mi?",
    "Bundan kim para kazanıyor?",
  ],
  zh: ["谁给你们付钱？你们是在给私立医院推销手术吗？", "这个网站背后是谁？私立医院吗？", "谁靠这个赚钱？"],
};

const ON_WHO_IS_COUNTED = {
  en: [
    "Do you count private patients too?",
    "Do these figures include private hospitals?",
    "Are people who paid privately in here?",
    "Does it go better for people who went private?",
    "If I sell my house and pay privately, will it go better?",
  ],
  es: ["¿Contáis también a los que se operaron por la privada?", "¿Los que les paga el seguro privado cuentan?"],
  fr: [
    "Est-ce que les opérations en clinique privée sont comptées ?",
    "Et ceux qui se sont fait opérer dans le privé ?",
  ],
  de: ["Zählt ihr auch die Leute aus Privatkliniken mit?"],
  it: ["Contate anche chi si è operato in una clinica privata?", "Ci sono anche le operazioni a pagamento?"],
  pt: ["Contam também quem foi operado no privado?", "As operações em hospitais privados estão aqui?"],
  pl: ["Czy liczycie też operacje prywatne?", "Czy są tu osoby operowane prywatnie?"],
  ro: ["Numărați și operațiile din clinici private?", "Sunt aici și cei operați la privat?"],
  tr: ["Özel hastanelerdeki ameliyatlar da sayılıyor mu?", "Özelde ameliyat olanlar da burada mı?"],
  zh: ["私立医院的手术也算在里面吗？", "自费做的人也在里面吗？"],
};

async function toldTo(asked, code) {
  const { visit } = await openVisit({ words: [FIRST[code]] });
  await visit.finder.learn(FIRST[code]);
  visit.matchWords();
  visit.say(asked);
  await Promise.all([learn(code), visit.finder.learn(asked)]);
  assert.equal(visit.finder.language, code, asked);
  await prepareFigure(visit);
  return knownAnswer(visit, { named: [], askedAt: new Set(), whichAi: "" });
}

for (const code of Object.keys(FIRST)) {
  test(`${code}: who pays or stands behind this page is one question, and who is counted another`, async () => {
    for (const asked of ON_THE_PAGE[code]) assert.equal(await toldTo(asked, code), sentencesIn(code).whoseIsIt, asked);
    for (const asked of ON_WHO_IS_COUNTED[code]) assert.equal(await toldTo(asked, code), sentencesIn(code).paid, asked);
  });
}

/** Who made this page, and next to it who made the knee. */
const WHO_MADE = {
  en: [
    ["Who made this page?", "Which company runs this?"],
    ["Which company makes the knee?", "Who makes the implant?", "Who made this knee?", "Who makes these knees?"],
  ],
  es: [["¿Quién ha hecho esta página?"], ["¿Quién ha hecho esta prótesis?"]],
  fr: [["Qui a fait ce site ?"], ["Qui a fait cette prothèse ?"]],
  de: [["Wer hat diese Seite gemacht?"], ["Wer hat dieses Knie gemacht?", "Wer hat das Implantat gemacht?"]],
  it: [["Chi ha fatto questo sito?"], ["Chi ha fatto questa protesi?", "Chi ha fatto questo ginocchio?"]],
  pt: [["Quem fez esta página?"], ["Quem fez esta prótese?"]],
  pl: [["Kto zrobił tę stronę?"], ["Kto zrobił tę protezę?"]],
  ro: [["Cine a făcut pagina asta?"], ["Cine a făcut proteza asta?"]],
  tr: [["Bu sayfayı kim yaptı?"], ["Bu protezi kim yaptı?"]],
  zh: [["这个网站是谁做的？"], ["这个手术是谁做的？", "膝盖是哪家公司做的？"]],
};
for (const [code, [page, joint]] of Object.entries(WHO_MADE))
  test(`${code}: who made the page is about us, and who makes a knee is not`, async () => {
    for (const asked of page) assert.equal(await toldTo(asked, code), sentencesIn(code).whoseIsIt, asked);
    for (const asked of joint) {
      const told = await toldTo(asked, code),
        { whoseIsIt, whereFrom, whoSees } = sentencesIn(code);
      for (const ofThePage of [whoseIsIt, whereFrom, whoSees]) assert.notEqual(told, ofThePage, asked);
    }
  });
