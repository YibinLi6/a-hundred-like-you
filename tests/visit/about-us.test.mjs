// What judges and the curious ask about this page: whether ChatGPT can use it, how a hospital joins, whether the hospitals
// are real, and how anybody knows that the counting is right. Our own sentences answer, and no desk is asked. The AI said
// that ChatGPT "can only see this if you copy and paste our conversation".

import assert from "node:assert/strict";
import { test } from "node:test";
import { asking, WISHES } from "./helpers/at-the-figure.mjs";
import { load } from "./helpers/world.mjs";

const { toolsWanted } = await load("sites/main/js/route/last-message.js");

const ASKED = {
  assistants: {
    en: ["can ChatGPT or Claude use this directly", "what is the MCP server"],
    es: ["¿ChatGPT puede usar esto?"],
    fr: ["est-ce que ChatGPT peut utiliser ce site"],
    de: ["kann ChatGPT das hier benutzen"],
    it: ["ChatGPT può usare questo sito?"],
    pt: ["o ChatGPT pode usar isto?"],
    pl: ["czy ChatGPT może korzystać z tej strony"],
    ro: ["poate ChatGPT să folosească acest site"],
    tr: ["ChatGPT bu siteyi kullanabilir mi"],
    zh: ["ChatGPT能用这个网站吗"],
  },
  howToJoin: {
    en: ["how does a hospital join"],
    es: ["¿cómo puede participar un hospital?"],
    fr: ["comment un hôpital peut participer ?"],
    de: ["wie kann ein krankenhaus mitmachen"],
    it: ["come può partecipare un ospedale?"],
    pt: ["como pode um hospital participar?"],
    pl: ["jak szpital może dołączyć?"],
    ro: ["cum poate participa un spital?"],
    tr: ["bir hastane nasıl katılabilir"],
    zh: ["医院怎么加入"],
  },
  areReal: {
    en: ["are the hospitals and their figures real or made up"],
    es: ["¿los hospitales son reales o inventados?"],
    fr: ["les hôpitaux et les chiffres sont vrais ou inventés ?"],
    de: ["sind die krankenhäuser echt oder erfunden"],
    it: ["gli ospedali sono veri o inventati?"],
    pt: ["os hospitais são reais ou inventados?"],
    pl: ["czy szpitale są prawdziwe czy zmyślone?"],
    ro: ["spitalele sunt reale sau inventate?"],
    tr: ["hastaneler gerçek mi yoksa uydurma mı"],
    zh: ["医院和数字是真的还是编的"],
  },
  checkIt: {
    en: ["how do you know the matching is any good"],
    es: ["¿cómo saben que el cálculo es correcto?"],
    fr: ["comment savez-vous que le calcul est juste ?"],
    de: ["woher wissen sie, dass die berechnung stimmt"],
    it: ["come sapete che il calcolo è giusto?"],
    pt: ["como sabem que o cálculo está certo?"],
    pl: ["skąd wiecie, że obliczenia są poprawne"],
    ro: ["cum știți că calculul este corect"],
    tr: ["hesabın doğru olduğunu nereden biliyorsunuz"],
    zh: ["你们怎么知道计算是对的"],
  },
  othersCanAsk: { en: ["how would another website's agent ask you a question"] },
};

for (const [sentence, questions] of Object.entries(ASKED))
  test(`${sentence}: answered with our own sentence`, async () => {
    for (const [language, texts] of Object.entries(questions))
      for (const words of texts) {
        const { said, say } = await asking(words, { wish: WISHES[language] });
        assert.equal(said, say[sentence], words);
      }
  });

test("a bath has a card, and our figure is on washing", async () => {
  for (const [language, words] of [
    ["en", "will I be able to get in the bath again"],
    ["es", "¿podré volver a meterme en la bañera?"],
    ["fr", "est-ce que je pourrai reprendre un bain"],
    ["de", "kann ich wieder in die badewanne"],
    ["it", "potrò rifare il bagno nella vasca"],
    ["pl", "czy będę mogła znowu wejść do wanny"],
    ["ro", "o să pot intra din nou în cadă"],
    ["tr", "tekrar küvete girebilecek miyim"],
    ["zh", "我以后还能泡澡吗"],
  ]) {
    const { said, visit } = await asking(words, { wish: WISHES[language] });
    assert.deepEqual([said, toolsWanted(visit)], [null, ["recovery"]], words);
  }
});

test("what only sounds like it is for others", async () => {
  for (const words of [
    "can my daughter join me in hospital",
    "is the pain real",
    "how do I know my new knee is any good",
    "are you ChatGPT",
  ]) {
    const { said, say } = await asking(words);
    for (const sentence of Object.keys(ASKED)) assert.notEqual(said, say[sentence], words);
  }
});
