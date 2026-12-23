// Says a counted result in plain English. Every page and every agent takes its sentences from here,
// so that a figure is always put the same way, with the group it was counted from.

import { ENOUGH_PEOPLE, FEWEST_PEOPLE, ofHundred, outOfHundred } from "../../kit/lib/answer.js";
import { othersOf } from "../../kit/lib/layout.js";
import { describeGroup, groupParts, inOne } from "./groups.js";

export { describeGroup };

/** When the operations took place that everything is counted from. A test compares it with tools/sources.json. */
export const PERIOD = "from April 2022 to March 2025";

const AFTER = "about six months after";
const NEW_JOINT = { knee: "a new knee", hip: "a new hip" };
const IN_WORDS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const WITHOUT_ARTICLE = ["London", "Yorkshire and the Humber"];
/** An answer that too few people gave: what they said, and how to mention it. Sex has words of its own. */
const TOO_FEW = {
  now: ["said the same about today as you", "today"],
  disability: ["said the same about having a disability as you", "having a disability"],
  anxious: ["said the same about feeling anxious or low as you", "feeling anxious or low"],
  conditions: ["said the same about other health conditions as you", "other health conditions"],
  long: ["said the same as you about how long it has been a problem", "how long it has been a problem"],
};
/** For each goal, how to say that somebody's answer was better than their own before the operation, and that it was worse. */
const EASIER = ["found it easier", "found it harder"];
const THAN_BEFORE = {
  kneel: EASIER, shop: EASIER, socks: EASIER, stairs: EASIER, wash: EASIER, transport: EASIER,
  pain: ["had less pain", "had more pain"],
  night: ["had pain in bed on fewer nights", "had pain on more nights"],
  sudden: ["had sudden pain on fewer days", "had sudden pain on more days"],
  walk: ["could walk for longer", "could not walk for as long"],
  stand: ["found it less painful", "found it more painful"],
  limp: ["limped less often", "limped more often"],
  work: ["had less pain in the way", "had more pain in the way"],
  giveway: ["felt it less often", "felt it more often"],
};

/** "12 of 100", for the middle of a sentence. */
export function sayFigure({ share }) {
  return `${sayNumber(share)} of 100`;
}

/** "10,068 people". */
export const sayPeople = ({ people }) => `${grouped(people)} ${people === 1 ? "person" : "people"}`;

/**
 * Says an answer, for the group in `answer.chosen`.
 *
 * :param question: the question from the catalogue
 * :param answer: what Count.answer returned. To say it for another group, change its `chosen`.
 * :return: parts for a page to lay out, and `aloud` for a voice to read:
 *   number    "12"
 *   of        "of 100 people like you"
 *   did       "could kneel down and get up again with little or no difficulty"
 *   when      "about six months after a new knee"
 *   sentence  all of that as one sentence
 *   others    what became of everybody else, from best to worst, as sentences to stand right after it:
 *             [{ of100: 30, text: "30 more could, but with more difficulty." }, { of100: 58, text:
 *             "58 could not." }]. With the headline they make 100. A `text` is "" when it is nobody
 *   partly    how many of them came close, for a picture: all of `others` but the last, or 0
 *   counts    what counts: 'That counts everyone who answered "With a little difficulty" or "Yes, easily".'
 *   still     for somebody who can do it already: how many still could, and how many could not
 *   note      what the catalogue wants said with this question's figure
 *   from      "Counted from 10,068 women with a disability who could not kneel ... before the operation."
 *   fromParts the same sentence in pieces: strings, and { trait: "sex", text: "women" } for each
 *             thing the visitor said about themselves, so that a page can let them change it there
 *   unused    which of the visitor's answers are left out because too few people gave the same
 *   range     how sure the figure is
 *   everyone  the figure for everyone, to compare
 *   close     "Much the same as for everyone: 30 of 100.", when it is that close and the group is large
 *             enough to tell. Without it, people wonder what "like you" is for
 *   regions   which regions are in, and why one is not
 *   `still`, `note`, `unused` and `close` are "" when there is nothing to say.
 */
export function sayAnswer(question, answer) {
  const regions = sayRegions(answer.regions);
  const step = answer.chosen === "everyone" ? answer.everyone : answer.steps[answer.chosen];
  if (step.people === 0) return { regions, aloud: `${regions} So there is nothing to count at the moment.` };

  const likeYou = answer.chosen !== "everyone";
  const newJoint = NEW_JOINT[question.joint];
  const number = capital(sayNumber(step.share));
  const of = likeYou ? "of 100 people like you" : "of 100 people";
  const did = question.can;
  const sentence = `${capital(AFTER)} ${newJoint}, ${sayNumber(step.share)} ${of} ${did}.`;
  const others = sayOthers(question, step);
  const counts = `That counts everyone who answered ${answersAt(question, question.counted)}.`;
  const still = sayStill(question, step);
  const { note = "" } = question;
  const fromParts = sayFrom(question, answer, step);
  const from = inOne(fromParts);
  const unused = sayUnused(question, answer, step);
  const range = `With many more people the figure would most likely land between ${Math.floor(step.low * 100)} and ${Math.ceil(step.high * 100)}.`;
  const everyone = `Everyone: ${sayFigure(answer.everyone)}.`;
  const close = likeYou && isClose(step, answer.everyone) ? `Much the same as for everyone: ${sayFigure(answer.everyone)}.` : "";
  const compare = likeYou ? close || `Of everyone who had ${newJoint}, it was ${sayFigure(answer.everyone)}.` : "";
  const missing = answer.regions.leftOut.length > 0 ? regions : "";
  return {
    number,
    of,
    did,
    when: question.kind === "worry" ? `asked ${AFTER} ${newJoint}` : `${AFTER} ${newJoint}`,
    sentence,
    others,
    partly: others.slice(0, -1).reduce((sum, { of100 }) => sum + of100, 0),
    counts,
    still,
    note,
    from,
    fromParts,
    unused,
    range,
    everyone,
    close,
    regions,
    // The note can be about other people. Between two sentences about these, it would mix them up.
    aloud: [sentence, ...others.map(({ text }) => text), still, from, unused, range, compare, note, missing].filter(Boolean).join(" "),
  };
}

/**
 * "12 of 100 could" sounds as if the other 88 could not. So the others are never left to guesswork:
 * the catalogue has a sentence for each group of them. Without one, their answers have to do.
 */
function sayOthers(question, step) {
  return othersOf(question).map((group, i) => {
    const { people, of100 } = step.others[i];
    const text = group.text ?? `{n} answered ${answersAt(question, group.levels)}.`;
    // After "89 of 100 could", "5 could not" is clear. "Fewer than 1 could not" needs the hundred once more.
    const number = of100 > 0 && of100 < 100 ? of100 : `${inFull(of100)} of 100`;
    return { of100, text: people > 0 ? capital(text.replace("{n}", number)) : "" };
  });
}

/** Answers as people read them on the form: '"With a little difficulty" or "Yes, easily"'. */
const answersAt = ({ levels, answers }, some) => list(some.map((level) => `"${answers[levels.indexOf(level)]}"`), "or");

/**
 * How many did better or worse than before their own operation: "42 of 100 found it easier than before
 * the operation. For 58 it was the same." It says what happened, and never why.
 *
 * :param change: what Count.change returned
 * :return: "" when there is nothing to say, as for a question that has no answer from before
 */
export function sayChange({ id }, change) {
  if (!change?.people) return "";
  const [better, same, worse] = outOfHundred([change.better, change.same, change.worse], [0], [[1], [2]]).map(inFull);
  const [didBetter, didWorse] = THAN_BEFORE[id.slice(id.indexOf("-") + 1)];
  const andWorse = change.worse > 0 ? [`${worse} ${didWorse}`] : [];
  // Nobody can do better than somebody who gave the best answer before.
  if (change.better === 0) return `${[`For ${same} of 100 it was the same as before the operation`, ...andWorse].join(", and ")}.`;
  const rest = [...(change.same > 0 ? [`for ${same} it was the same`] : []), ...andWorse].join(", and ");
  return [`${better} of 100 ${didBetter} than before the operation`, rest].filter(Boolean).map((sentence) => `${capital(sentence)}.`).join(" ");
}

/**
 * A share alone hides that some people lose what they have. So somebody who can already do what the
 * question is about hears how many like them still could, and how many could not. It has to be clear
 * after the sentences about the others, too: there "This is already true for you" would mean the worst.
 */
function sayStill({ counted, can }, { match, share }) {
  if (!counted.includes(match.now)) return "";
  const still = ofHundred(share);
  const [kept, lost] = [still, 100 - still].map(inFull);
  return can.startsWith("could ")
    ? `You can do this now. Of 100 people like you, ${kept} still could, and ${lost} could not, or not that well.`
    : `You have little or no trouble with this now. Of 100 people like you, ${kept} still had little or no trouble, and ${lost} had more.`;
}

/** Whether two figures say the same. In a small group chance alone moves the figure by more, so there nobody can tell. */
function isClose({ share, low, high }, everyone) {
  const canTell = share - low <= 0.1 && high - share <= 0.1;
  return canTell && Math.abs(ofHundred(share) - ofHundred(everyone.share)) <= 2;
}

/** Whom the figure was counted from, in pieces. */
function sayFrom(question, answer, step) {
  if (answer.chosen !== "everyone") return joined([`Counted from ${grouped(step.people)} `, ...groupParts(question, step), "."]);
  const everyone = `Counted from ${sayPeople(step)} in England who had ${NEW_JOINT[question.joint]}.`;
  const tooFew = answersTo(question, answer.about).length > 0 && firstChoice(answer.steps) < 0;
  return [tooFew ? `Too few people started out like you to say something fair, so this is everyone. ${everyone}` : everyone];
}

/** The same pieces, with neighbouring strings put together. */
function joined(parts) {
  const list = [];
  for (const part of parts) {
    if (typeof part === "string" && typeof list.at(-1) === "string") list.push(list.pop() + part);
    else list.push(part);
  }
  return list;
}

/**
 * Without this, a better start can come with a lower figure, and nobody can see why: the group for
 * "very mild pain" is large enough, the one for "no pain" is not, and its figure is a wider one.
 *
 * Somebody who asked for a wider group knows what it leaves out, so then there is nothing to say.
 */
function sayUnused(question, answer, step) {
  if (answer.chosen === "everyone" || answer.chosen < firstChoice(answer.steps)) return "";
  const [first, ...others] = answersTo(question, answer.about).filter((trait) => !step.traits.includes(trait));
  if (!first) return "";
  if (first === "sex") return `Too few ${answer.about.sex === "woman" ? "women" : "men"} said the same as you, so this figure counts women and men together.`;
  const [same] = TOO_FEW[first];
  const topics = others.filter((trait) => trait !== "sex").map((trait) => TOO_FEW[trait][1]);
  const also = topics.length > 0 ? `, and what you said about ${list(topics)}` : "";
  const together = others.includes("sex") ? " and counts women and men together" : "";
  return `Too few people ${same}, so this figure leaves that answer out${also}${together}.`;
}

/** The question's traits that the visitor said something about. */
const answersTo = ({ traits }, about) => traits.filter((trait) => about[trait] && about[trait] !== "?");

/** The group that an answer starts with: the narrowest one with enough people, or -1. */
const firstChoice = (steps) => steps.findLastIndex(({ people }) => people >= ENOUGH_PEOPLE);

/**
 * How many others gave the answer the visitor just tapped: "Of 100 people who had a new knee, 42
 * said the same before the operation."
 *
 * :param spread: what Count.spread returned for that trait
 */
export function saySame(question, trait, value, spread) {
  const { people } = spread.bins.find((bin) => bin.value === value);
  const start = `Of 100 people who had ${NEW_JOINT[question.joint]}, ${sayNumber(people / spread.people)}`;
  if (trait === "sex") return `${start} were ${value === "woman" ? "women" : "men"}.`;
  if (trait === "conditions") return `${start} had ${{ 0: "none of these either", 1: "one of these too", "2+": "two or more of these too" }[value]}.`;
  return `${start} said the same before the operation.`;
}

/** What one region just did: "The North East has answered." Or why it is left out. */
export function sayRegion({ name, ok, reason, wrongDesks = [] }) {
  const region = capital(withArticle(name));
  if (ok) return `${region} has answered.`;
  if (reason === "late") return `${region} is left out: it did not answer in time.`;
  if (reason === "missing") return `${region} is left out: it could not be reached.`;
  if (reason === "nonsense") return `${region} is left out: the sum of its numbers makes no sense.`;
  if (wrongDesks.length === 0 || wrongDesks.length > 3) return `${region} is left out: its numbers are not the ones it published.`;
  const names = list(wrongDesks.map((desk) => desk.name));
  return `${region} is left out: the numbers of ${names} are not the ones published there.`;
}

function sayRegions({ answered, asked, leftOut }) {
  if (leftOut.length === 0) return `All ${inWords(asked)} regions answered.`;
  if (answered === 0 && leftOut.every(({ reason }) => reason === "changed")) return "Our numbers may be changing right now, so none of them is used. Ask again in a minute, or load the page again.";
  if (answered === 0) return "None of the regions can be reached right now. Check your connection and try again.";
  const others = answered === 1 ? "One region answered." : `The other ${inWords(answered)} regions answered.`;
  return `${leftOut.map(sayRegion).join(" ")} ${others}`;
}

/**
 * What one hospital's desk says on its own.
 *
 * :param own: what Count.own returned
 * :return: { number, sentence, before, from, aloud }. Without a figure only `sentence` and `aloud`.
 */
export function sayOwn(question, own) {
  const hospital = own.name.replace(/^The /, "the ");
  if (!own.ok) {
    const why = { late: "did not answer in time", missing: "could not be reached", changed: "sent something else than it published" }[own.reason];
    return only(`The desk for ${hospital} ${why}, so its figure is not shown.`);
  }
  if (own.leftOut) return only(`The answers to this question from ${hospital} are not used, because something seems to have gone wrong when they were recorded.`);
  if (!own.figure) return only(`Fewer than ${FEWEST_PEOPLE} people operated on at ${hospital} answered this. That is too few to say something fair. It is why the desks add up.`);
  const { figure } = own;
  const share = figure.of100 / 100;
  const sentence = `${capital(AFTER)} ${NEW_JOINT[question.joint]}, ${sayNumber(share)} of 100 people operated on at ${hospital} ${question.can}.`;
  const before = figure.before === undefined ? "" : `Before the operation it was ${sayNumber(figure.before / 100)} of 100.`;
  const from = `About ${grouped(figure.people)} people answered there.`;
  return { number: capital(sayNumber(share)), sentence, before, from, aloud: [sentence, before, from].filter(Boolean).join(" ") };
}

const only = (sentence) => ({ sentence, aloud: sentence });

const sayNumber = (share) => inFull(ofHundred(share));

/** Shares under 1 or over 99 of 100 are said as such, never as "0" or "100". */
function inFull(of100) {
  if (of100 === 0) return "fewer than 1";
  if (of100 === 100) return "more than 99";
  return String(of100);
}

const withArticle = (region) => (WITHOUT_ARTICLE.includes(region) ? region : `the ${region}`);
export const inWords = (number) => IN_WORDS[number] ?? String(number);
const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const grouped = (number) => number.toLocaleString("en-GB");
const list = (items, last = "and") => (items.length === 1 ? items[0] : `${items.slice(0, -1).join(", ")} ${last} ${items.at(-1)}`);
