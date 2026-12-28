// What visitors ask next to a goal, in ten languages, and what has to answer: whole turns with the real desks. The
// AI is a stand-in that says one thing only, so whatever is right here is right with the weakest model.
//
// fixtures/questions.json has { on: the goal on the page, asked: their words, answers: any of these will do }:
//   "H21"          this card, told first
//   "nothing"      the desk says that it has nothing on this
//   "+hip-socks"   the goal is on the page now
//   "sheet"        the sheet is written
//   "neighbour"    it speaks of a website of somebody else
//   "=whoSees"     this sentence of ours, by its name in sites/main/js/languages, or one of WITH_FIGURES
//   "ai"           it is left to the AI

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load, read } from "./helpers/source.mjs";
import { close, model, openPage } from "./helpers/web.mjs";

const { sentencesIn } = await load("sites/main/js/sentences.js");
const QUESTIONS = JSON.parse(read("tests/agents/fixtures/questions.json"));
const NEIGHBOURS = JSON.parse(read("sites/main/neighbours.json")).neighbours.map(({ name }) => name);
const ITS_WORDS = "That is a good question.";
const OF_THE_GUIDE = [
  "website_show_answer",
  "website_look",
  "evidence",
  "recovery",
  "my_hospital_desk",
  "goal_finder",
  "sheet_writer",
];
after(close);

model.when("", ({ tools, last, messages }) => {
  if (last.role === "tool" || messages.at(-1).content?.startsWith?.("Translate this into")) return null;
  return !tools.length || tools.some((tool) => OF_THE_GUIDE.includes(tool)) ? { text: ITS_WORDS } : null;
});

const JOINTS = ["knee", "hip"];
const WITH_FIGURES = {
  figure: (text) => /\[(?:partly|rest|better|worse|same|count):/.test(text),
  compare: (text) => /\[everyone:/.test(text),
  risks: (text) => /\[everyone:(?:knee|hip)-(?:wound|urine|again)\]/.test(text),
  works: (text) => /\[everyone:(?:knee|hip)-better\]/.test(text),
  alike: (text) => /\[people:/.test(text),
  atTheirAge: (text) => /\[everyone:(?:knee|hip)-[a-z]+:80-or-over\]/.test(text),
  ages: (text, own) =>
    JOINTS.some((joint) => ["young", "old", "each", "none"].some((byAge) => text.includes(own.ages({ joint, byAge })))),
  never: (text, own) => text.startsWith(own.nobodyAsked("|").split("|")[0]),
  regret: (text, own) => WITH_FIGURES.never(text, own) && WITH_FIGURES.works(text),
  whichAi: (text) =>
    text.startsWith(
      "This page costs you nothing, and neither does this AI: it runs at Cloudflare on our account. It is Gemma 4 26B",
    ),
};

function isAnswer(answer, { text, own, goals, agents }) {
  if (answer.startsWith("+")) return goals.includes(answer.slice(1));
  if (answer === "sheet") return agents.has("sheet_writer");
  if (answer === "ai") return text.startsWith(ITS_WORDS);
  if (answer === "neighbour") return NEIGHBOURS.some((name) => text.includes(name));
  if (answer === "nothing")
    return (
      text.includes(own.notAsked) ||
      ["evidence", "recovery"].some((desk) => text.includes(own.nothingThere(own.desks[desk])))
    );
  if (!answer.startsWith("=")) return /\[([HE]\d\d)\]/.exec(text)?.[1] === answer;
  const name = answer.slice(1);
  return WITH_FIGURES[name] ? WITH_FIGURES[name](text, own) : text.includes(own[name]);
}

test("whatever visitors ask next to a goal, the right one answers", async () => {
  const wrong = [];
  for (const { on, asked, answers } of QUESTIONS) {
    const { visit, agents, said } = await openPage(),
      used = new Set();
    agents.on("step", ({ kind, agent }) => {
      if (kind === "agent") used.add(agent);
    });
    if (on) {
      visit.add(on, { by: "visitor" });
      for (const {
        name,
        answers: [first],
      } of visit.toAsk())
        visit.tap(name, first.value);
      await visit.answer(on);
      visit.go("answer", on);
    }
    const { text } = await said(asked);
    const turn = {
      text,
      own: sentencesIn(visit.finder.language),
      goals: visit.goals.map(({ question }) => question),
      agents: used,
    };
    if (!answers.some((answer) => isAnswer(answer, turn)))
      wrong.push(`${asked} [${on}] wants ${answers.join(" or ")}: ${text}`);
  }
  assert.deepEqual(wrong, []);
});
