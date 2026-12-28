// Visits that a test can begin in the middle of. They are put into the tab the way the page keeps them.

import { inRoot, readJson } from "../../../tools/files.mjs";

export const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
export const questions = new Map(catalogue.questions.map((question) => [question.id, question]));
/** The numbers of the example and of everyone, as they were counted without this page. */
export const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));

const {
  real: {
    good: [listed],
  },
} = await readJson(inRoot("tests", "visit", "fixtures", "their-replies.json"));
/** What another team's website once answered, as the log of who was asked keeps it. "reply:1" brings it on stage. */
export const THEIRS = {
  id: 1,
  at: "2026-12-22T09:30:00.000Z",
  kind: "partner",
  to: "https://wbavon.github.io",
  site: "Sow Clock",
  whose: "partner",
  url: "https://wbavon.github.io/sow-clock/",
  what: listed.asked,
  size: listed.asked.length,
  ms: 4200,
  reply: { text: listed.reply },
};

const DESKS = await Promise.all(
  ["evidence", "recovery"].map(async (desk) => [desk, await readJson(inRoot("sites", desk, "cards.json"))]),
);
/** What our two desks have sent when both were asked about these questions: for each its cards, by their references. */
const answersOn = (ids) =>
  DESKS.flatMap(([desk, cards]) =>
    ids.map((id) => [
      `${desk} goal:${id}`,
      cards.filter(({ goals, when }) => goals.includes(id) && when !== "urgent").map(({ ref }) => ref),
    ]),
  );

/** What the visitor tapped for these questions. `start` is where they are now: 0 for the worst answer, -1 for the best. */
function tapsFor(ids, { start = 0, ...own } = {}) {
  const taps = {};
  for (const id of ids) {
    const { traits, levels } = questions.get(id);
    for (const trait of traits) {
      if (trait === "now") taps[`now:${id}`] = levels.at(start);
      else [taps[trait]] = Object.keys(catalogue.traits[trait].answers);
    }
  }
  return Object.entries({ ...taps, ...own });
}

/**
 * A visit as the page keeps it.
 *
 * :param goals: ids of questions, { quote, question } for one in the visitor's words, or { quote, closest }
 *   for something nobody was asked about
 * :param state: "kept", or "heard" while the visitor has not decided yet
 * :param told: what the guide noticed of their life, with their words for it: [["alone", "I live alone"]]. Then it
 *   offers to ask about that and about a goal. Without it they have already said "No", and no offer comes up
 * :param log: who was asked so far, and what they answered
 * :param asked: the ids of questions that both of our desks have been asked about. All they have on them is here, too
 */
export function visitWith(
  goals,
  { state = "kept", start = 0, taps = {}, off = false, told = null, log = [], asked = [], cards = [], ...more } = {},
) {
  const all = goals.map((goal, i) => ({
    id: `g${i + 1}`,
    quote: null,
    question: null,
    closest: [],
    state,
    by: "tap",
    ...(typeof goal === "string" ? { question: goal } : goal),
  }));
  const ids = all.map(({ question }) => question).filter(Boolean);
  const joint = ids.length ? questions.get(ids[0]).joint : null,
    answers = answersOn(asked);
  return {
    visit: {
      words: all.map(({ quote }) => quote).filter(Boolean),
      joint,
      goals: all,
      taps: tapsFor(ids, { start, ...taps }),
      cards: [...new Set([...cards, ...answers.flatMap(([, refs]) => refs)])],
      question: ids[0] ?? null,
      ...more,
    },
    agents: { off, log, offers: { answers, ...(told ? { told } : { settled: ["goal:"] }) } },
  };
}
