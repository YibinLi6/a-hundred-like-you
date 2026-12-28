// What one hospital's desk asks all desks together, about people it can't speak for alone: "How many
// women with a disability could kneel down and get up again, about six months after a new knee?"
//
// The visitor reads this before it goes out, so it is one plain sentence, and nothing is in it but the
// goal and what these people have in common. The main site makes the same sentences and compares. So it
// reads exactly what was meant, and no AI has to understand anything.

import { describeGroup } from "./groups.js";

/**
 * "People who could not kneel down and get up again before the operation" have been told already what
 * this is about. So the question goes on with "could do it".
 */
const AFTER_BEFORE = {
  kneel: "could do it",
  shop: "could do it",
  socks: "could do it",
  stairs: "could do it",
  wash: "could do it with little or no trouble",
  transport: "could do it with little or no trouble",
  work: "could do it with little or no pain in the way",
  pain: "had no pain or only very mild pain",
  stand: "had little or no pain",
  night: "had none, or only on one or two nights in four weeks",
  sudden: "had none, or only on one or two days in four weeks",
  limp: "limped only now and then, or not at all",
  giveway: "felt that only now and then, or not at all",
};

const goalOf = ({ id }) => id.slice(id.indexOf("-") + 1);
const HOW_HARD = / with (?:little or no|a little) difficulty$/;

/** What these people could do, for the question: "could kneel down and get up again". How hard it was stands in the answer. */
const shortFor = (question, facts) =>
  (facts.now && AFTER_BEFORE[goalOf(question)]) || question.can.replace(HOW_HARD, "");

/** What these people could do, for the answer: "could do it with little or no difficulty". */
export const sayDid = (question, facts) => `${shortFor(question, facts)}${HOW_HARD.exec(question.can)?.[0] ?? ""}`;

/**
 * The question for all desks together.
 *
 * :param question: the question from the catalogue
 * :param facts: what these people have in common, such as { disability: "yes", sex: "woman" }. All of
 *   it has to be among the question's traits
 */
export function sayAsk(question, facts) {
  return `How many ${describeGroup(question, { match: facts })} ${shortFor(question, facts)}, about six months after a new ${question.joint}?`;
}

const same = (text) => text.replace(/\s+/g, " ").trim().toLowerCase();

/** What a text asks for, if it is one of the sentences that sayAsk makes: { question, facts }. Otherwise null. */
export function readAsk(text, { questions, traits }) {
  const asked = same(text);
  for (const question of questions.filter(({ joint }) => asked.endsWith(` ${joint}?`))) {
    const facts = groupsOf(question, traits).find((group) => same(sayAsk(question, group)) === asked);
    if (facts) return { question, facts };
  }
  return null;
}

/** Every group that a question can be counted for: [{}, { now: "0" }, …]. */
function groupsOf(question, traits) {
  return question.traits.reduce(
    (groups, trait) => {
      const answers = traits[trait].bins.filter((bin) => bin !== "?");
      return groups.flatMap((group) => [group, ...answers.map((answer) => ({ ...group, [trait]: answer }))]);
    },
    [{}],
  );
}
