// Puts a count into a few sentences that another site's agent can pass on as they are: the figure
// and its group in one sentence, how sure it is, everyone's figure, what the count did not know
// about the person, the limits, the source and a link.
//
// Nothing here repeats what the caller wrote. So nobody can make us say a number of their own.

import { describeGroup, sayAnswer, sayFigure, sayPeople } from "../count/say.js";

const LIMITS = "This is what happened to others after a first operation, not a forecast and not advice.";
const UNREAD = "What the request says about the person is not used, because only English can be read here.";
const MOST_IFS = 2;

const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const list = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")}, and ${items.at(-1)}`);
const stepOf = (answer) => (answer.chosen === "everyone" ? answer.everyone : answer.steps[answer.chosen]);
const newJoint = ({ joint }) => `a new ${joint}`;
const join = (sentences, between = " ") => sentences.filter(Boolean).join(between);
const unique = (items) => [...new Set(items)];

/**
 * The whole reply, for an agent to pass on. This shape came through two small models best: short
 * paragraphs, with all figures in one. In paragraphs of their own, some of them got lost. The link
 * is Markdown, because the official chat makes nothing else clickable.
 */
export function inFull({ figures, details, open, changes, limits, link }) {
  const source = `Source: [A Hundred Like You](${link}), counted from NHS England patient questionnaires for operations from April 2022 to March 2024.`;
  return join([join([figures, details]), join([open, changes]), join([limits, source])], "\n\n");
}

/** Its core as plain text, for a note beside the agent's answer: the figures, what was not known, the limits and where it is from. */
export const inShort = ({ figures, open, limits, link }) => join([figures, open, limits, `A Hundred Like You: ${link}`]);

/** What a count may not know about somebody, and how to say so. */
const TOPIC = {
  joint: "whether it is the knee or the hip",
  goal: "what they want to do again",
  question: "whether the question is about this",
  now: "how it is for them today",
  disability: "whether they have a disability",
  conditions: "how many other illnesses they have",
  sex: "whether it is a woman or a man",
  anxious: "whether they feel anxious or low",
  long: "how long it has been a problem",
  age: "their age",
};

// The start that most people who ask this have, to show what a missing fact would change.
const USUAL = { now: "0", disability: "yes", conditions: "2+", anxious: "yes", long: "yes" };
/** "She struggles with it" says that there is trouble, but not how much. */
const TROUBLE = { ...USUAL, now: "1" };
const TOO = {
  disability: "With a disability as well",
  conditions: "With two or more other illnesses as well",
  anxious: "If they also felt anxious or low",
  long: "If it had also been a problem for six years or more",
};
const EITHER = {
  disability: [["yes", "with a disability"], ["no", "without one"]],
  conditions: [["2+", "with two or more other illnesses"], ["0", "with none"]],
  sex: [["woman", "for women"], ["man", "for men"]],
  anxious: [["yes", "for those who felt anxious or low"], ["no", "for the others"]],
  long: [["yes", "for those who had had it for six years or more"], ["no", "for the others"]],
};

/**
 * "About six months after a new knee, 13 of 100 women with a disability who ... could kneel ..."
 *
 * :param closest: true when nobody was asked what the request asks. That stands in the sentence
 *   with the figure as well, so that a model can't keep the one and lose the other
 */
function headline({ question, answer }, closest = false) {
  const step = stepOf(answer);
  return `${closest ? "People were not asked about that. The closest answer is this: about" : "About"} six months after ${newJoint(question)}, ${sayFigure(step)} ${describeGroup(question, step)} ${question.can}.`;
}

/**
 * What there is to say, in parts for inFull and inShort. One figure comes with its range, with
 * everyone's figure, and with what a missing fact would change. Several stand for themselves.
 *
 * :param read: a list with one entry for each figure:
 *   question  the question from the catalogue
 *   answer    what Count.answer returned for the facts
 *   facts     what the request said about the person
 *   unclear   what it mentions without saying it clearly, such as "now"
 *   ask       ask(facts) counts again for other facts
 * :param closest: true when nobody was asked what the request asks
 * :param intro: a sentence to say first
 * :param missing: what else is not known: "joint", "goal", or "question" when only the story
 *   around the question names what the figure is about
 * :param others: other things the request said that no figure here uses, such as "age"
 * :param unread: true when the request is in a language that code can't check
 * :param isMixed: true when it also asks about something that nobody was asked about
 * :param isCut: true when it asks about more than there are figures here
 * :param link: the address of our page
 */
export function sayRead({ read, closest = false, intro = "", missing = [], others = [], unread = false, isMixed = false, isCut = false, link }) {
  const regions = unique(read.filter(({ answer }) => answer.regions.leftOut.length).map(({ question, answer }) => sayAnswer(question, answer).regions));
  const counted = read.filter(({ answer }) => stepOf(answer).people > 0);
  if (!counted.length) return without({ sentences: regions, link });
  const [first, ...more] = counted;
  const tooFew = unique(counted.flatMap(({ question, answer, facts }) => question.traits.filter((trait) => facts[trait] && !stepOf(answer).traits.includes(trait))));
  const notUsed = unique([...others, ...counted.flatMap(({ facts }) => Object.keys(facts))]).filter((trait) => counted.every(({ question }) => !question.traits.includes(trait)));
  return {
    figures: join([intro, headline(first, closest), more.length ? first.question.note : stillAble(first), ...more.flatMap((one) => [headline(one), one.question.note])]),
    details: more.length ? `Each of these was counted from at least ${sayPeople(fewest(counted))}.` : detailsOf(first),
    open: join([
      tooFew.length ? `Too few people were the same in this, so it is left out: ${list(tooFew.map((trait) => TOPIC[trait]))}.` : "",
      isMixed ? "People were not asked about everything in the request." : "",
      isCut ? "The request asks about more than fits in here. Ask about the rest on its own." : "",
      unread ? UNREAD : "",
      notKnown(unread ? [] : counted, missing),
    ]),
    changes: join([
      more.length || tooFew.length ? "" : whatIf(first),
      notUsed.length ? `Not part of the count: ${list(notUsed.map((trait) => TOPIC[trait]))}.` : "",
    ]),
    limits: join([...regions, LIMITS]),
    link,
  };
}

/** When there is nothing to count. */
export const without = ({ sentences, link }) => ({ limits: join(sentences.map(capital)), link });

const fewest = (counted) => counted.map(({ answer }) => stepOf(answer)).reduce((least, step) => (step.people < least.people ? step : least));

/** How many people a figure is from, how sure it is, and everyone's figure. */
function detailsOf({ question, answer }) {
  return join([
    `That was counted from ${sayPeople(stepOf(answer))}. ${sayAnswer(question, answer).range}`,
    question.note,
    answer.chosen === "everyone" ? "" : `Of everyone who had ${newJoint(question)}, it was ${sayFigure(answer.everyone)}.`,
  ]);
}

/** Somebody who can do it already wants to know how many lost that. */
function stillAble({ question: { counted, can }, answer }) {
  const { match, share } = stepOf(answer);
  if (!counted.includes(match.now) || share > 0.99) return "";
  const others = sayFigure({ share: 1 - Math.round(share * 100) / 100 });
  return can.startsWith("could ") ? `The other ${others} could not, or not as easily.` : `For the other ${others} that was no longer true.`;
}

/** "Not known here: how it is for them today, and whether they have a disability." */
function notKnown(read, missing) {
  const traits = unique(read.flatMap(({ question }) => question.traits)).filter((trait) => read.some(({ question, facts }) => question.traits.includes(trait) && !facts[trait]));
  const topics = [...missing, ...traits].map((trait) => (trait === "now" ? nowTopic(read) : TOPIC[trait]));
  return topics.length ? `Not known here: ${list(topics)}.` : "";
}

/** How it is today may be known for one figure of several, or be said without a measure. */
function nowTopic(read) {
  if (read.some(({ facts }) => facts.now)) return "how some of this is for them today";
  return read.some(({ unclear }) => unclear.includes("now")) ? "exactly how it is for them today" : TOPIC.now;
}

/** What the missing facts would change: both sides of a single one, or the usual start step by step. */
function whatIf({ question, facts, unclear, ask }) {
  const start = unclear.includes("now") ? TROUBLE : USUAL;
  const missing = question.traits.filter((trait) => !facts[trait]);
  if (missing.length === 1 && EITHER[missing[0]]) {
    const [trait] = missing;
    const sides = EITHER[trait].map(([value, words]) => ({ words, step: stepOf(ask({ ...facts, [trait]: value })) }));
    if (!sides.every(({ step }) => step.traits.includes(trait))) return "";
    return `It was ${sides.map(({ words, step }) => `${sayFigure(step)} ${words}`).join(" and ")}.`;
  }
  const sentences = [];
  let assumed = facts;
  for (const trait of missing.filter((one) => start[one]).slice(0, MOST_IFS)) {
    assumed = { ...assumed, [trait]: start[trait] };
    const step = stepOf(ask(assumed));
    if (!step.traits.includes(trait)) break;
    sentences.push(sentences.length && TOO[trait] ? `${TOO[trait]}, ${sayFigure(step)}.` : `For ${describeGroup(question, step)}, it was ${sayFigure(step)}.`);
  }
  return sentences.join(" ");
}
