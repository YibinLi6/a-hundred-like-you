// "Why is my number so low?" and "Only 12?" in the ten languages of the guide. The answer has a part that depends on what
// the visitor has tapped. No AI may get that, not even to translate it, so it has to stand there in their language already.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, dice, load, openVisit, tapAll } from "./helpers/world.mjs";

const { inLanguages, toTranslate } = await load("shared/agents/translation.js");
const { OTHER_PEOPLE } = await load("sites/main/js/action-list.js");
const { visitActions } = await load("sites/main/js/actions.js");
const { VisitAgents } = await load("sites/main/js/agents.js");
const { comparisonAsked, prepareFigure } = await load("sites/main/js/route/figures.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");

/** What somebody wants, why their number is so low, and "Only 12?" */
const SAID = {
  en: ["I want to kneel in my garden again.", "Why is my number so low?", "Only 12?"],
  es: ["Quiero volver a arrodillarme en mi jardín.", "¿Por qué mi número es tan bajo?", "¿Solo 12?"],
  zh: ["我想再跪下来在花园里种花。", "为什么我的数字这么低？", "只有12个？"],
  fr: ["Je veux pouvoir m'agenouiller dans mon jardin.", "Pourquoi mon chiffre est-il si bas ?", "Seulement 12 ?"],
  de: ["Ich möchte wieder in meinem Garten knien.", "Warum ist meine Zahl so niedrig?", "Nur 12?"],
  it: ["Voglio inginocchiarmi di nuovo nel mio giardino.", "Perché il mio numero è così basso?", "Solo 12?"],
  pt: ["Quero voltar a ajoelhar-me no meu jardim.", "Porque é que o meu número é tão baixo?", "Só 12?"],
  pl: ["Chcę znowu klękać w moim ogrodzie.", "Dlaczego moja liczba jest taka niska?", "Tylko 12?"],
  ro: ["Vreau să îngenunchez din nou în grădina mea.", "De ce este numărul meu atât de mic?", "Doar 12?"],
  tr: ["Bahçemde yeniden diz çökmek istiyorum.", "Benim sayım neden bu kadar düşük?", "Sadece 12 mi?"],
};
/** About how many people there are in each cell of a table. With few, "people like you" are too few. */
const PEOPLE = { tapped: 400, skipped: 400, few: 6 };
const QUESTIONS = catalogue.questions.filter(({ id }) => /-(?:kneel|night|socks|stairs|wound|better)$/.test(id));

/** All that the page has to say about one figure: { "Only 12?": the sentence as an AI reads it }. */
async function answers(visit, id, code) {
  const actions = Object.fromEntries(visitActions(visit).map((action) => [action.name, action.execute])),
    named = [`count:${id}`];
  const said = { figure: (await actions.show_answer({ question: id })).report };
  for (const by of Object.keys(OTHER_PEOPLE)) said[by] = (await actions.compare({ by, question: id })).report;
  for (const words of SAID[code].slice(1)) {
    visit.say(words);
    await prepareFigure(visit, named);
    const other = comparisonAsked(visit, named);
    said[words] =
      knownAnswer(visit, { named, askedAt: new Set(), whichAi: "" }) ??
      (other && (await visit.comparison.answer({ words }, other.question.id)).report);
  }
  return Object.entries(said).filter(([, text]) => text);
}

for (const code of Object.keys(SAID)) {
  test(`${code}: a short question about a figure is answered in the visitor's language, with their taps in it`, async () => {
    await learn(code);
    const say = sentencesIn(code),
      found = { tapped: 0, skipped: 0, few: 0 };
    for (const { id, joint } of QUESTIONS) {
      const asRead = [];
      for (const [who, most] of Object.entries(PEOPLE)) {
        const { visit } = await openVisit({ words: [SAID[code][0]], most });
        await visit.finder.learn(SAID[code][0]);
        visit.setJoint(joint);
        visit.add(id);
        if (who === "skipped") for (const { name } of visit.toAsk()) visit.skip(name);
        else tapAll(visit, dice(id.length));
        const agents = new VisitAgents({ visit, base: "http://localhost/" }),
          texts = await answers(visit, id, code);
        assert.equal(visit.finder.language, code);
        asRead.push(texts);
        if (id === "knee-kneel")
          assert.ok(
            texts.some(([ask]) => ask === SAID[code][2]),
            "nobody answers without an AI",
          );
        for (const [ask, text] of texts) {
          const onThePage = agents.finished(text);
          assert.ok(onThePage, `${who}, ${ask}: ${text}`);
          if (onThePage !== text) found[who] += 1;
          if (who === "few" && onThePage.includes(say.tooFew)) found.saysFew = true;
          if (code === "en") continue;
          assert.equal(toTranslate(text), null, `${who}: an AI would have to translate this: ${text}`);
          assert.ok(
            inLanguages(onThePage).every(({ isReady }) => isReady),
            `${who}: ${onThePage}`,
          );
        }
      }
      assert.deepEqual(
        asRead[1],
        asRead[0],
        "what an AI reads is the same for whoever has tapped and whoever has skipped",
      );
    }
    for (const who of Object.keys(PEOPLE)) assert.ok(found[who] > 0, `${who}: nothing depends on what they tapped`);
    assert.ok(found.saysFew, "nobody hears that there are too few people like them");
  });
}
