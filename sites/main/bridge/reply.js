// Puts a count into a few sentences that another site's agent can pass on as they are: the figure
// and its group in one sentence, what became of the others, how sure it is, everyone's figure, what
// the count did not know about the person, the limits, the source and a link.
//
// Nothing here repeats what the caller wrote. So nobody can make us say a number of their own.

import { aiOf, privacyOf, WELCOME } from "../agents/for-others.js";
import { describeGroup, PERIOD, sayAnswer, sayFigure, sayPeople } from "../count/say.js";

const LIMITS = "This is what happened to others after a first operation, not a forecast and not advice.";
const NOT_ASKED = "People were not asked about everything in the request.";
const CUT = "The request asks about more than fits in here. Ask about the rest on its own.";
const UNREAD = "What the request says about the person is not used, because only English can be read here.";
/** Behind how many people a figure is from. Without it the AI of another website made "a study of 10,068 people" of them. */
const ANSWERS = "'s answers, not a study";
const MOST_IFS = 2;
/** What this site says about itself, by what somebody asks: see askedAboutUs in agents/for-others.js. */
export const ABOUT_US = {
  page: "A Hundred Like You shows how it went for people in England who had a first new hip or knee, counted from what they told the NHS themselves. Ask how many could do one thing again, such as kneel, climb the stairs or sleep without pain.",
  source: `The NHS in England asked people the same questions before a first hip or knee replacement and about six months after. NHS England publishes the answers without names, and A Hundred Like You counts them: operations ${PERIOD}.`,
  owner:
    "A Hundred Like You is an independent website. The NHS does not run it, and no hospital has checked it. It counts answers that patients gave the NHS, and it sells nothing.",
  ai: aiOf("A Hundred Like You"),
  guide:
    "No person and no doctor sits here. A computer program counts the figures of A Hundred Like You, and an AI passes them on.",
  privacy: privacyOf("A Hundred Like You"),
  thanks: WELCOME,
};

const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const list = (items) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")}, and ${items.at(-1)}`);
/**
 * Which regions are in a figure, and why one is not. What people in a region that is out are said to have told stays here:
 * another site's AI could take it for the answer.
 */
const regionsOf = ({ question, answer: { regions, ...answer } }) =>
  sayAnswer(question, {
    ...answer,
    regions: { ...regions, leftOut: regions.leftOut.map((region) => ({ ...region, apart: [] })) },
  }).regions;
const stepOf = (answer) => (answer.chosen === "everyone" ? answer.everyone : answer.steps[answer.chosen]);
const newJoint = ({ joint }) => `a new ${joint}`;
const join = (sentences, between = " ") => sentences.filter(Boolean).join(between);
const unique = (items) => [...new Set(items)];

/**
 * The whole reply, for an agent to pass on. This shape came through two small models best: short
 * paragraphs, with all figures in one. In paragraphs of their own, some of them got lost. The link
 * is Markdown, because the official chat makes nothing else clickable. A short reply is one paragraph.
 */
export function inFull({ figures, details, open, changes, limits, lead, link, more, isShort = false }) {
  const at = (address) => `[A Hundred Like You](${address})`;
  const source = figures
    ? `Source: ${at(link)}, counted from NHS England patient questionnaires for operations ${PERIOD}.`
    : link && `${lead ? `${lead}:` : "See"} ${at(link)}.`;
  return join(
    [
      join([figures, details]),
      join([open, changes]),
      join([limits, source, more && `${more.lead}: ${at(more.link)}.`]),
    ],
    isShort ? " " : "\n\n",
  );
}

/** What the note is for. The assistant has just said the same, and the official chat writes above the note that the assistant can't see it. */
export const COPY = "This copy went around the assistant and came straight from our website, so you can compare.";

/**
 * Its core as plain text, for a note beside the agent's answer: what the note is for, the figures with what became of the
 * others, what was not known, the limits and where it is from. In a reply to a thank you there is nothing to compare.
 */
export const inShort = ({ figures, open, limits, lead, link }) =>
  join([link && COPY, figures, open, limits, lead && `${lead}.`, link && `A Hundred Like You: ${link}`]);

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
  disability: [
    ["yes", "with a disability"],
    ["no", "without one"],
  ],
  conditions: [
    ["2+", "with two or more other illnesses"],
    ["0", "with none"],
  ],
  sex: [
    ["woman", "for women"],
    ["man", "for men"],
  ],
  anxious: [
    ["yes", "for those who felt anxious or low"],
    ["no", "for the others"],
  ],
  long: [
    ["yes", "for those who had had it for six years or more"],
    ["no", "for the others"],
  ],
};

/**
 * "People, women and men together, who had ...": whom a figure counts, and what somebody asked about that is no part
 * of it. At the end of a reply that comes too late: an AI made "71 % of men" of such a figure.
 */
function whomItCounts(question, step, asked) {
  const isMixed = (trait) => asked.includes(trait) && !step.match[trait];
  const [, people, start = ""] = /^(.+?)( who .+)?$/.exec(describeGroup(question, step));
  const ages = isMixed("age") ? "of all ages" : "";
  const health = [isMixed("disability") && "a disability", isMixed("conditions") && "other illnesses"].filter(Boolean);
  const mixed = [
    isMixed("sex") ? `women and men ${ages || "together"}` : "",
    health.length ? `with and without ${health.join(" or ")}` : "",
  ].filter(Boolean);
  const who = ages && !isMixed("sex") ? people.replace(/^\w+/, `$& ${ages}`) : people;
  return mixed.length ? `${[who, ...mixed].join(", ")},${start}` : `${who}${start}`;
}

/** This stands behind the figure, in the same sentence. In front of it, a small model left it out one time in three. */
const CLOSEST = ", and that is the closest answer there is, because nobody was asked about exactly that";

/**
 * "About six months after a new knee, 12 of 100 women with a disability who ... could kneel ..." On its
 * own that sounds as if the other 88 could not. So what became of them always stands right behind it.
 */
function figureOf({ question, answer, isClosest, asked }) {
  const step = stepOf(answer);
  const headline = `About six months after ${newJoint(question)}, ${sayFigure(step)} ${whomItCounts(question, step, asked)} ${question.can}${isClosest ? CLOSEST : ""}.`;
  return join([headline, ...sayAnswer(question, answer).others.map(({ text }) => text)]);
}

/** A figure that is known to be off by more than a point never stands without that. */
const CORRECTION = /^The true figure is probably a few points \w+\./;

/** The same in two sentences: "41 more could, but with more difficulty, and 29 could not." */
function figureInShort(one) {
  const [headline] = figureOf(one).split(/(?<=\.) /, 1);
  const others = sayAnswer(one.question, one.answer).others.map(({ text }, i) =>
    (i ? text.charAt(0).toLowerCase() + text.slice(1) : text).replace(/\.$/, ""),
  );
  return join([headline, `${others.join(", and ")}.`, CORRECTION.exec(one.question.note)?.[0]]);
}

/**
 * What there is to say, in parts for inFull and inShort. One figure comes with its range, with
 * everyone's figure, and with what a missing fact would change. Several stand for themselves.
 *
 * :param read: a list with one entry for each figure:
 *   question   the question from the catalogue
 *   answer     what Count.answer returned for the facts
 *   facts      what the request said about the person
 *   unclear    what it mentions without saying it clearly, such as "now"
 *   ask        ask(facts) counts again for other facts
 *   isClosest  true when nobody was asked exactly what the request asks
 * :param intro: a sentence to say first
 * :param missing: what else is not known: "joint", "goal", or "question" when only the story
 *   around the question names what the figure is about
 * :param notHere: other things the request said that no figure here uses, such as "age", and "now" for a figure
 *   that is only the closest one
 * :param unread: true when the request is in a language that code can't check
 * :param isMixed: true when it also asks about something that nobody was asked about
 * :param isCut: true when it asks about more than there are figures here
 * :param left: a sentence about what else it asks that is not counted here
 * :param link: the address of our page
 * :param more: { lead, link } where another desk of ours knows more
 * :param isShort: true when it asks for one sentence, or for something else that a page can't take in much of.
 *   A figure that is only the closest one is short, too: nobody wants to read a lot about something else
 */
export function sayRead({
  read,
  intro = "",
  missing = [],
  notHere = [],
  unread = false,
  isMixed = false,
  isCut = false,
  left = "",
  link,
  more = null,
  isShort = false,
}) {
  const regions = unique(read.filter(({ answer }) => answer.regions.leftOut.length).map(regionsOf));
  // In another language nobody knows whom it is about. So it may be about a woman, or about somebody of 80.
  const besides = unread ? ["sex", "age"] : notHere;
  const counted = read
    .filter(({ answer }) => stepOf(answer).people > 0)
    .map((one) => ({ ...one, asked: [...besides, ...Object.keys(one.facts)] }));
  if (!counted.length) return without({ sentences: regions, link });
  const [first, ...others] = counted;
  // Of two figures for one question, one for women and one for men, only the last brings its note along.
  const noteOf = (one) =>
    one === counted.findLast(({ question }) => question === one.question) ? one.question.note : "";
  const tooFew = unique(
    counted.flatMap(({ question, answer, facts }) =>
      question.traits.filter((trait) => facts[trait] && !stepOf(answer).traits.includes(trait)),
    ),
  );
  const notUsed = unique([...notHere, ...counted.flatMap(({ facts }) => Object.keys(facts))]).filter((trait) =>
    counted.every(
      ({ question, facts, isClosest }) =>
        (isClosest && trait === "now" && !facts.now) || !question.traits.includes(trait),
    ),
  );
  // Whoever asks about people over 80 must not take a figure for everybody as theirs. So this stands in every reply.
  const leftOut = [
    tooFew.length
      ? `Too few people were the same in this, so it is left out: ${list(tooFew.map((trait) => TOPIC[trait]))}.`
      : "",
    notUsed.length ? `Not part of the count: ${list(notUsed.map((trait) => TOPIC[trait]))}.` : "",
  ];
  const asked = [left || (isMixed ? NOT_ASKED : ""), isCut ? CUT : "", unread ? UNREAD : ""];
  if (isShort || counted.every(({ isClosest }) => isClosest)) {
    const unsure = notKnown(
      [],
      missing.filter((one) => one !== "goal"),
    );
    // "Should she have the operation?" has only the figure for everybody. Whoever asks that has to hear that it is no advice.
    const limits = missing.includes("goal") ? [...regions, LIMITS] : regions;
    return {
      figures: join([intro, ...counted.map(figureInShort)]),
      open: join([...leftOut, ...asked, unsure]),
      limits: join(limits),
      link,
      more,
      isShort: true,
    };
  }
  return {
    figures: join([intro, ...counted.flatMap((one) => [figureOf(one), others.length ? noteOf(one) : ""])]),
    details: others.length
      ? `Each of these was counted from at least ${sayPeople(fewest(counted))}${ANSWERS}.`
      : detailsOf(first),
    open: join([leftOut[0], ...asked, notKnown(unread ? [] : counted, missing)]),
    changes: join([others.length || tooFew.length ? "" : whatIf(first), leftOut[1]]),
    limits: join([...regions, LIMITS]),
    link,
    more,
  };
}

/** When there is nothing to count. A thank you needs no link. `lead` says what another desk of ours has behind it. */
export const without = ({ sentences, lead = "", link = "" }) => ({ limits: join(sentences.map(capital)), lead, link });

const fewest = (counted) =>
  counted.map(({ answer }) => stepOf(answer)).reduce((least, step) => (step.people < least.people ? step : least));

/** How many people a figure is from, how sure it is, and everyone's figure. */
function detailsOf({ question, answer }) {
  return join([
    `That was counted from ${sayPeople(stepOf(answer))}${ANSWERS}. ${sayAnswer(question, answer).range}`,
    answer.chosen === "everyone"
      ? ""
      : `Of everyone who had ${newJoint(question)}, it was ${sayFigure(answer.everyone)}.`,
    question.note, // last, because it can be about other people
  ]);
}

/** "Not known here: how it is for them today, and whether they have a disability." */
function notKnown(read, missing) {
  const traits = unique(read.flatMap(({ question }) => question.traits)).filter((trait) =>
    read.some(({ question, facts }) => question.traits.includes(trait) && !facts[trait]),
  );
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
    sentences.push(
      sentences.length && TOO[trait]
        ? `${TOO[trait]}, ${sayFigure(step)}.`
        : `For ${describeGroup(question, step)}, it was ${sayFigure(step)}.`,
    );
  }
  return sentences.join(" ");
}

/** Which answers to a missing question somebody wants to hear about next. */
const NEXT = {
  now: ["0"],
  disability: ["yes", "no"],
  conditions: ["2+", "0"],
  sex: ["woman", "man"],
  anxious: ["yes", "no"],
  long: ["yes", "no"],
};

/**
 * For the page of one of our own desks: a finished `report`, and as `counted` everything as numbers. The
 * page words them itself, next to its own figure, so that it never has to show the text of another site.
 *
 *   question   the id of the question
 *   group      whom it counted, such as { sex: "woman" }. When too few people were like those it was asked
 *              about, this is a wider group
 *   of100, others   of 100 of them, how many did what the question is about, and what became of the others
 *   people     how many they are
 *   range      from and to: where the figure would most likely be in another year
 *   everyone   of 100 of all people who answered
 *   next       what one more fact would change: [{ group, of100 }]
 *   desks      how many desks were added up
 *   missing    the regions that are left out
 *
 * Without any region there is only a `report` that says so.
 *
 * :param said: what sayRead returned for one figure
 * :param question: that question, from the catalogue
 * :param answer: what Count.answer returned for it
 * :param ask: ask(facts) counts again for other facts
 */
export function forDesk(said, { question, answer, ask }) {
  if (!said.figures) return { report: said.limits };
  const step = stepOf(answer);
  return {
    report: join([said.figures, `That was added up from ${answer.desks} websites that we run, one for each hospital.`]),
    counted: {
      question: question.id,
      group: step.match,
      of100: of100(step),
      others: step.others.map((group) => group.of100),
      people: step.people,
      range: [Math.floor(step.low * 100), Math.ceil(step.high * 100)],
      everyone: of100(answer.everyone),
      next: nextOf({ question, step, ask }),
      desks: answer.desks,
      missing: answer.regions.leftOut.map(({ name }) => name),
    },
  };
}

/** Those who did it, and the others of a step, are 100 together. */
const of100 = ({ others }) => 100 - others.reduce((sum, group) => sum + group.of100, 0);

function nextOf({ question, step, ask }) {
  const trait = question.traits.find((one) => !step.match[one]);
  const steps = (NEXT[trait] ?? []).map((value) => stepOf(ask({ ...step.match, [trait]: value })));
  return steps.every(({ match }) => match[trait]) ? steps.map((one) => ({ group: one.match, of100: of100(one) })) : [];
}
