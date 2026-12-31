// "Does the AI make things up?" "Which agents are working here?" "Do you use cookies?" Whoever wants to know how this page
// works asks such things. Our own sentences answer, in ten languages: small models said "I do not know what agents are
// working here". And to "How do I change my answers?" they said "Your surgeon may know", and to
// "Show me an agent talking to another website" that they cannot show that.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { asking, WISHES } from "./helpers/at-the-figure.mjs";
import { load, openVisit } from "./helpers/world.mjs";

const { joined } = await load("shared/agents/caption.js");
const { asksAboutUs } = await load("sites/main/js/route/kinds.js");

const TEXTS = JSON.parse(read("tests/visit/fixtures/how-it-works.json"));
const HOSPITALS = 256;
const SAYS = {
  crossedOut: (say) => joined([say.crossesOut, say.neverCounts]),
  madeUp: (say) => joined([say.neverCounts, say.crossesOut]),
  withoutAi: (say) => say.withoutAi,
  hiding: (say) => joined([say.hidesTables, say.whoRuns(HOSPITALS)]),
  agents: (say) => joined([say.whatAgentsAre, say.otherSites(HOSPITALS)]),
  talking: (say) => say.howAgentsTalk,
  askUs: (say) => say.othersCanAsk,
  openCode: (say) => say.codeIsOpen,
  fixing: (say) => say.changeAnswers,
  startAgain: (say) => say.howToStartAgain,
  aloud: (say) => say.howToListen,
  bigger: (say) => say.howToEnlarge,
  tongue: (say) => say.anyLanguage,
  addOne: (say) => say.oneMoreGoal,
  picture: (say) => say.thePicture,
  purpose: (say) => say.whatThisIs,
  special: (say) => joined([say.neverCounts, say.hidesTables]),
  hundred: (say) => say.whyAHundred,
  dropOne: (say) => say.leaveOneOut,
  tapWhere: (say, hasGoals) => (hasGoals ? say.whatNext : say.whatThisIs),
  device: (say) => say.anyDevice,
  otherSites: (say) => say.otherSites(HOSPITALS),
  tracks: (say) => joined([say.noCookies, say.whoSees]),
  whoRuns: (say) => say.whoRuns(HOSPITALS),
  whichAi: () => "", // which AI answers and who pays for it is known where one is called
};

for (const [code, { asked, others }] of Object.entries(TEXTS)) {
  test(`${code}: how the page works is told with a figure on it, and to whoever asks nothing else`, async () => {
    for (const [kind, questions] of Object.entries(asked))
      for (const words of questions)
        for (const hasFigure of [true, false]) {
          const { said, say, language } = await asking(words, { hasFigure, wish: WISHES[code] });
          assert.equal(said, SAYS[kind]?.(say, hasFigure) ?? say[kind], `${language}: ${words}`);
        }
  });

  test(`${code}: what only sounds like it is not taken for that`, async () => {
    for (const words of others) {
      const { visit } = await openVisit({ words: [WISHES[code]] });
      await visit.finder.learn(words);
      assert.equal(visit.finder.asksHowItWorks(words), null, words);
      assert.equal(asksAboutUs(visit, words), false, words);
    }
  });
}

test("a figure that is asked for in the same breath is what they get", async () => {
  const { said } = await asking("Can I trust the AI? And how many could walk for 15 minutes?");
  assert.ok(said.startsWith("[everyone:knee-walk]"), said);
});
