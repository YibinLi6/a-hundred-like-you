// "Is this real data?" "Where does the 12 come from?" "Is this a private company?" Whoever has a figure in front of them
// asks such things first. Our own sentence answers, so nobody waits for an AI to make up its mind.

import assert from "node:assert/strict";
import { test } from "node:test";
import { asking } from "./helpers/at-the-figure.mjs";

const WISH = {
  en: "I want to kneel in my garden again. It's my knee.",
  es: "Quiero volver a arrodillarme en mi jardín. Es la rodilla.",
  fr: "Je veux pouvoir m'agenouiller dans mon jardin. C'est le genou.",
  de: "Ich möchte wieder in meinem Garten knien. Es ist das Knie.",
  it: "Voglio inginocchiarmi di nuovo in giardino. È il ginocchio.",
  pt: "Quero voltar a ajoelhar-me no jardim. É o joelho.",
  pl: "Chcę znowu klękać w ogrodzie. Chodzi o kolano.",
  ro: "Vreau să îngenunchez din nou în grădină. E vorba de genunchi.",
  tr: "Bahçemde yeniden diz çökmek istiyorum. Dizim için.",
  zh: "我想再跪下来种花。是膝盖的问题。",
};
const ASKED = {
  whereFrom: {
    en: [
      "Is this real data?",
      "Are these real answers?",
      "Is this a real study?",
      "Where does the 12 come from?",
      "Where does this number come from?",
      "How do I know this is true?",
      "How do I know it's true?",
    ],
    es: ["¿Son datos reales?", "¿De dónde sale el 12?", "¿Cómo sé que esto es verdad?"],
    fr: ["Est-ce que ce sont de vraies données ?", "D'où vient le 12 ?"],
    de: ["Sind das echte Daten?", "Woher kommt die 12?", "Woher weiß ich, dass das stimmt?"],
    it: ["Sono dati veri?", "Da dove viene il 12?"],
    pt: ["São dados reais?", "Como sei que isto é verdade?"],
    pl: ["Czy to prawdziwe dane?", "Skąd się wzięło to 12?", "Skąd jest ta liczba?"],
    ro: ["Sunt date reale?", "De unde vine 12?"],
    tr: ["Bunlar gerçek veriler mi?", "12 nereden geliyor?", "Bunun doğru olduğunu nereden bileceğim?"],
    zh: ["这是真实的数据吗？", "12是从哪来的？"],
  },
  whoseIsIt: {
    en: ["Is this a private company?", "Is this a real charity?", "Is this real?"],
    es: ["¿Es una empresa privada?", "¿Es una fundación?"],
    fr: ["Est-ce une entreprise privée ?", "C'est une association ?"],
    de: ["Ist das eine private Firma?"],
    it: ["È un'azienda privata?"],
    pt: ["É uma empresa privada?"],
    pl: ["Czy to prywatna firma?"],
    ro: ["E o firmă privată?"],
    tr: ["Bu özel bir şirket mi?", "Bu bir şirket mi?"],
    zh: ["这是私人公司吗？", "这是哪家公司？"],
  },
  whoSees: {
    en: ["Is this private?", "Is what I type private?", "Is this conversation private?", "Will this stay private?"],
    es: ["¿Es privado lo que escribo?", "¿La conversación es privada?"],
    fr: ["Est-ce que ce que j'écris reste privé ?", "Mes réponses restent privées ?"],
    de: ["Bleibt das privat?", "Ist dieses Gespräch privat?"],
    it: ["Quello che scrivo resta privato?", "La conversazione è privata?"],
    pt: ["O que escrevo é privado?", "A conversa é privada?"],
    pl: ["Czy to, co piszę, jest prywatne?", "Czy ta rozmowa jest prywatna?"],
    ro: ["Ce scriu rămâne privat?", "Conversația e privată?"],
    tr: ["Yazdıklarım gizli kalıyor mu?"],
    zh: ["我写的东西保密吗？"],
  },
  itsRange: {
    en: ["What does the range mean?", "What is the range?"],
    es: ["¿Qué significa el intervalo?"],
    fr: ["Que signifie l'intervalle ?", "Que veut dire la fourchette ?"],
    de: ["Was bedeutet der Bereich?", "Was ist die Spanne?"],
    it: ["Cosa significa l'intervallo?"],
    pt: ["O que significa o intervalo?"],
    pl: ["Co oznacza ten przedział?"],
    ro: ["Ce înseamnă intervalul?"],
    tr: ["Bu aralık ne anlama geliyor?"],
    zh: ["这个范围是什么意思？"],
  },
  onlyThen: { en: ["Does it get better after six months?", "Do they keep improving after that?"] },
  // and next to them what only sounds like it
  paid: {
    en: ["Is this a private hospital?", "Do you count private patients?"],
    fr: ["Est-ce que vous comptez les hôpitaux privés ?"],
    pl: ["Czy w prywatnym szpitalu jest lepiej?"],
  },
};

for (const [sentence, asked] of Object.entries(ASKED))
  test(`${sentence}: our own sentence answers, in ${Object.keys(asked).length} languages`, async () => {
    for (const [code, questions] of Object.entries(asked))
      for (const words of questions) {
        const { said, say, language } = await asking(words, { wish: WISH[code] });
        assert.deepEqual([language, said], [code, say[sentence]], words);
      }
  });

test("how far a knee bends has a range, too, and that one is not ours", async () => {
  for (const words of ["What does range of motion mean?", "What is my range of motion going to be?"]) {
    const { said, say } = await asking(words);
    assert.notEqual(said, say.itsRange, words);
  }
});

test("what people said later is told next to the figure that they ask for", async () => {
  const { said, say } = await asking("Did they get better later?");
  assert.ok(said.includes("[everyone:knee-better]") && said.includes(say.onlyThen), said);
});
