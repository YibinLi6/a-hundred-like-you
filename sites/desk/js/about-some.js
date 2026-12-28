// What this desk does with a question about some of the people operated on here: women, people with a
// disability, people over 80. Its figure is for everybody, and must not look like the answer. Mostly
// all desks together can say it. So the question for them is worded here.

import { groupIn } from "../agents/groups.js";
import { contentWords } from "../agents/quotes.js";
import { readAsk, sayAsk } from "../count/ask.js";
import { shortOf } from "./figures.js";
import { isGeneral, jointIn, overallOf, questionsFor } from "./reading.js";

/** Why no desk says it by itself. This is true at every hospital, the largest included. */
export const WHY =
  "At most hospitals too few people are like that to say it without giving somebody away, so no desk does. All of them together can.";

const AGE = "No desk counts by age. Below its figure, A Hundred Like You shows what it was at four ages.";
const NOT_ASKED = "The forms don't ask about that, so no desk can count it.";
const HOW_MANY_ILL = "The desks count how many other illnesses people have, not which.";
const LIKE_ME =
  "To see it for people like you, tap what you can do now on A Hundred Like You. What you tap never leaves your browser.";
const MOST_WAYS = 3;

/** What people are counted by, as it stands in a sentence. */
const BY = {
  now: "how it was before",
  disability: "a disability",
  conditions: "other illnesses",
  anxious: "feeling anxious or low",
  sex: "being a woman or a man",
  long: "how long it had been a problem",
};

const OTHER = { woman: { sex: "man", name: "men" }, man: { sex: "woman", name: "women" } };

/** What a group is made of. In "How did older women with a disability get on?" there is nothing else. */
const OF_GROUPS = new Set(
  contentWords(`
  woman man lady ladies gentleman gentlemen male female males females disabled disability disabilities handicapped wheelchair
  older old elderly younger young age aged ages over under above below seventies eighties nineties
  mum mom dad mother father wife husband gran grandmother grandfather sister brother aunt uncle
  like similar same situation position shoes case diabetic diabetics diabetes anxious anxiety depression depressed
  overweight obese smoker smokers illness illnesses condition conditions health get got getting fare fared different difference
`),
);

const isOfGroups = (word) => OF_GROUPS.has(word) || /^\d+s?$/.test(word); // "80", "80s"

const listed = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);
const only = (facts, { traits }) =>
  Object.fromEntries(traits.filter((trait) => facts[trait]).map((trait) => [trait, facts[trait]]));
/** Whose figure the page shows for a question. Where too few people answered here, it is England's. */
const everybody = (desk, id) => (desk.figures[id] ? "everybody operated on here" : "everybody across England");

/**
 * What a question about some of the people comes to. It is null when a text is about everybody, or
 * about something else.
 *
 *   shown   the ids of the questions whose figures belong to it, the most fitting one first
 *   ask     what all desks together can be asked: { question, facts, text }, or null
 *   say     what this desk says by itself, when there is nothing to ask
 *   left    what the visitor named and no desk counts, as sentences to stand behind the answer
 *   ways    what one can ask next: [{ label, text }], each with a whole question as its text
 *   more    what is left to ask about these people when all of that has been asked, in the same form
 *
 * :param desk: what openOutcome returned
 */
export async function aboutSome(desk, typed) {
  const { words, catalogue } = desk;
  const ours = readAsk(typed, catalogue); // one of the questions this desk has offered
  if (ours)
    return Object.keys(ours.facts).length ? planFor(desk, [ours.question], { facts: ours.facts, named: [] }) : null;

  const { ids, asked } = questionsFor(desk, typed);
  const questions = (ids.length ? ids : overallOf(desk, jointIn(desk, typed))).map((id) => words.byId.get(id)),
    [question] = questions;
  const group = await groupIn(typed, question, words);
  if (!group) return null;
  if (question.kind !== "overall") return asked ? planFor(desk, questions, group) : null;
  return asked || isGeneral(typed, desk, isOfGroups) || ["went", "worse"].some((kind) => words.asks(kind, typed))
    ? planOverall(desk, questions, group)
    : null;
}

/** For a question about one thing. */
function planFor(desk, questions, { facts: said, named, both, aged, likeMe, uncounted }) {
  const [question, ...others] = questions,
    plan = { shown: questions.map(({ id }) => id), ask: null, say: "", left: [], ways: [], more: [] };
  const all = both ? { ...said, sex: "woman" } : said;
  const facts = only(all, question);
  const notCounted = named.filter((trait) => !facts[trait]);
  const left = [
    aged && AGE,
    notCounted.length > 0 && sayNotCounted(notCounted, question),
    uncounted && NOT_ASKED,
  ].filter(Boolean);
  if (Object.keys(facts).length) {
    return {
      ...plan,
      ask: { question, facts, text: sayAsk(question, facts) },
      left: facts.conditions ? [...left, HOW_MANY_ILL] : left,
      ways: [
        ...(facts.sex
          ? [
              {
                label: `The same for ${OTHER[facts.sex].name}`,
                text: sayAsk(question, { ...facts, sex: OTHER[facts.sex].sex }),
              },
            ]
          : []),
        ...others
          .filter((other) => Object.keys(only(all, other)).length)
          .map((other) => ({
            label: labelOf(other),
            short: shortOf(other, question),
            text: sayAsk(other, only(all, other)),
          })),
      ],
      more: moreAbout(desk, question, facts),
    };
  }
  if (likeMe && !left.length) left.push(LIKE_ME);
  // "Will my wife be able to shop?" That nobody counts women apart for shopping is no news there.
  return left.length
    ? { ...plan, say: [`This figure is for ${everybody(desk, question.id)}.`, ...left].join(" ") }
    : null;
}

const labelOf = ({ name, joint }) => `${name}, after a new ${joint}`;
const isGoal = ({ kind }) => kind === "goal";
/** "How many people with a disability could do the household shopping?" The rest of the question stands in the card. */
const inFull = (question, facts, short = question.name) => ({
  label: sayAsk(question, facts).replace(/, about six months .*/, "?"),
  short,
  text: sayAsk(question, facts),
});

/** The other goals for which the desks count these people. How it was before belongs to one goal, and being a woman or a man to few. */
function moreAbout({ catalogue }, question, { sex, now, ...lasting }) {
  if (!Object.keys(lasting).length) {
    return sex && !now && question.traits.includes("disability")
      ? [inFull(question, { sex, disability: "yes" }, `${sex === "woman" ? "Women" : "Men"} with a disability`)]
      : [];
  }
  const goals = catalogue.questions.filter((one) => isGoal(one) && one.joint === question.joint),
    here = goals.indexOf(question) + 1;
  return [...goals.slice(here), ...goals.slice(0, here)]
    .filter((goal) => goal !== question && Object.keys(lasting).every((trait) => goal.traits.includes(trait)))
    .map((goal) => inFull(goal, lasting));
}

/** For "How did women get on?", which names no goal. Some can be asked about for them alone. */
function planOverall(desk, questions, group) {
  const plan = planFor(desk, questions, group);
  const facts = group.both ? { ...group.facts, sex: "woman" } : group.facts,
    traits = Object.keys(facts);
  if (plan?.ask || !traits.length) return plan;
  const counted = (question) => traits.filter((trait) => question.traits.includes(trait)).length;
  const goals = desk.catalogue.questions
    .filter(
      (question) =>
        isGoal(question) && counted(question) > 0 && questions.some(({ joint }) => joint === question.joint),
    )
    .sort((one, other) => counted(other) - counted(one));
  if (!goals.length) return plan;
  const ways = goals.map((question) => ({
    label: labelOf(question),
    short: shortOf(question, questions[0]),
    text: sayAsk(question, only(facts, question)),
  }));
  return {
    shown: questions.map(({ id }) => id),
    ask: null,
    left: [],
    say: `This is how it went overall, for ${everybody(desk, questions[0].id)}. About people like that, ask one thing at a time.`,
    ways: ways.slice(0, MOST_WAYS),
    more: ways.slice(MOST_WAYS),
  };
}

/** "For this, no desk counts being a woman or a man. ..." */
function sayNotCounted(notCounted, { traits }) {
  const instead = traits.length
    ? `These said more about how it went: ${listed(traits.map((trait) => BY[trait]))}.`
    : "Nothing that people said before the operation told much about it.";
  return `For this, no desk counts ${listed(notCounted.map((trait) => BY[trait]))}. ${instead}`;
}
