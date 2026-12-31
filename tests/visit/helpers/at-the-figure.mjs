// Somebody has a figure in front of them, or not yet, and asks something. Also other teams' websites are there to be asked.

import { read } from "../../agents/helpers/source.mjs";
import { load, openVisit, PUBLISHED, tapAll } from "./world.mjs";

const { learnLife } = await load("sites/main/js/life.js");
const { Neighbours } = await load("sites/main/js/neighbours.js");
const { neighboursAt } = await load("sites/main/js/neighbour-list.js");
const { prepareFigure } = await load("sites/main/js/route/figures.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");

PUBLISHED.set("http://localhost/neighbours.json", read("sites/main/neighbours.json"));
const LIST = await neighboursAt("http://localhost/");
/** Kneeling in the garden, for a knee, in ten languages. */
export const WISHES = {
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

/** What somebody hears to a question, and whether it is one for another team's website. */
export async function asking(words, { hasFigure = true, wish = WISHES.en } = {}) {
  const { visit } = await openVisit({ words: hasFigure ? [wish] : [] }),
    { finder } = visit;
  if (hasFigure) {
    await finder.learn(wish);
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
  return { visit, isTheirs: neighbours.isOn, said, say: sentencesIn(finder.language), language: finder.language };
}
