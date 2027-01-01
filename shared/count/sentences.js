// The sentences about a counted result. Every page and every agent takes them from here, so that a figure
// is always put the same way, with the group it was counted from. These are sentences of translate.js,
// for a page that speaks the visitor's language. say.js has the same ones as plain English text.

import { ENOUGH_PEOPLE, FEWEST_PEOPLE, ofHundred, outOfHundred } from "../../kit/lib/answer.js";
import { othersOf } from "../../kit/lib/layout.js";
import { capital, list, t, together } from "../ui/translate.js";
import { groupOf } from "./groups.js";

export { groupOf };

/** When the operations took place that everything is counted from. A test compares it with tools/sources.json. */
export const PERIOD = t`from April 2022 to March 2025`;

export const NEW_JOINT = { knee: t`a new knee`, hip: t`a new hip` };
const THEIR_NEW_JOINT = { knee: t`their new knee`, hip: t`their new hip` };
const IN_WORDS = [t`none`, t`one`, t`two`, t`three`, t`four`, t`five`, t`six`, t`seven`, t`eight`, t`nine`];
const WITHOUT_ARTICLE = ["London", "Yorkshire and the Humber"];
/** An answer that too few people gave: what they said, and how to mention it. Sex has words of its own. */
const TOO_FEW = {
  now: [t`said the same about today as you`, t`today`],
  disability: [t`said the same about having a disability as you`, t`having a disability`],
  anxious: [t`said the same about feeling anxious or low as you`, t`feeling anxious or low`],
  conditions: [t`said the same about other health conditions as you`, t`other health conditions`],
  long: [t`said the same as you about how long it has been a problem`, t`how long it has been a problem`],
};
/** For each goal, how to say that so many of a hundred had a better answer than their own before the operation, and that so many had a worse one. */
const EASIER = [(n) => t`${n} of 100 found it easier than before the operation.`, (n) => t`${n} found it harder`];
const THAN_BEFORE = {
  kneel: EASIER,
  shop: EASIER,
  socks: EASIER,
  stairs: EASIER,
  wash: EASIER,
  transport: EASIER,
  pain: [(n) => t`${n} of 100 had less pain than before the operation.`, (n) => t`${n} had more pain`],
  night: [
    (n) => t`${n} of 100 had pain in bed on fewer nights than before the operation.`,
    (n) => t`${n} had pain on more nights`,
  ],
  sudden: [
    (n) => t`${n} of 100 had sudden pain on fewer days than before the operation.`,
    (n) => t`${n} had sudden pain on more days`,
  ],
  walk: [
    (n) => t`${n} of 100 could walk for longer than before the operation.`,
    (n) => t`${n} could not walk for as long`,
  ],
  stand: [(n) => t`${n} of 100 found it less painful than before the operation.`, (n) => t`${n} found it more painful`],
  limp: [(n) => t`${n} of 100 limped less often than before the operation.`, (n) => t`${n} limped more often`],
  work: [
    (n) => t`${n} of 100 had less pain in the way than before the operation.`,
    (n) => t`${n} had more pain in the way`,
  ],
  giveway: [(n) => t`${n} of 100 felt it less often than before the operation.`, (n) => t`${n} felt it more often`],
};

/** "12 of 100", for the middle of a sentence. */
export const sayFigure = ({ share }) => t`${sayNumber(share)} of 100`;

/** "12 of 100 people like you". The number in it is { text }: a page shows it large, and some languages say the hundred first. */
export const sayAmong = ({ share }, likeYou) => {
  const number = { text: capital(t`${sayNumber(share)}`) };
  return likeYou ? t`${number} of 100 people like you` : t`${number} of 100 people`;
};

/** "10,068 people". */
export const sayPeople = ({ people }) => (people === 1 ? t`1 person` : t`${people} people`);

/**
 * Says an answer, for the group in `answer.chosen`.
 *
 * :param question: the question from the catalogue
 * :param answer: what Count.answer returned. To say it for another group, change its `chosen`.
 * :return: parts for a page to lay out, and `aloud` for a voice to read:
 *   number    "12"
 *   among     "12 of 100 people like you", see sayAmong()
 *   did       "could kneel down and get up again with little or no difficulty"
 *   when      "about six months after a new knee"
 *   sentence  all of that as one sentence
 *   others    what became of everybody else, from best to worst, as sentences to stand right after it:
 *             [{ of100: 30, text: "42 if you count those who found it harder." }, { of100: 58, text:
 *             "58 could not." }]. The first says the two together, 12 and 30; `of100` is the group alone. With the
 *             headline the groups make 100. A `text` is "" when it is nobody.
 *             The number in it is { of100, text }, so that a page can make it stand out
 *   partly    how many of them came close, for a picture: all of `others` but the last, or 0
 *   counts    what counts: 'That counts everyone who answered "With a little difficulty" or "Yes, easily".'
 *   already   for somebody who can do it already: that they can
 *   still     the same, and how many could not afterwards. The headline has said how many still could
 *   note      what the catalogue wants said with this question's figure
 *   from      "Counted from 10,068 women with a disability who could not kneel ... before the operation."
 *             What the visitor said about themselves is { trait: "sex", text: "women" } in it, so that
 *             a page can let them change it there
 *   unused    which of the visitor's answers are left out because too few people gave the same
 *   range     how sure the figure is: where it would most likely be in another year
 *   everyone  the figure for everyone, to compare
 *   close     "Much the same as for everyone: 30 of 100.", when it is that close and the group is large
 *             enough to tell. Without it, people wonder what "like you" is for
 *   regions   which regions are in, and why one is not
 *   `already`, `still`, `note`, `unused` and `close` are "" when there is nothing to say.
 */
export function sayAnswer(question, answer) {
  const step = answer.chosen === "everyone" ? answer.everyone : answer.steps[answer.chosen];
  const regions = sayRegions(answer.regions, step.match);
  if (step.people === 0) return { regions, aloud: t`${regions} So there is nothing to count at the moment.` };

  const likeYou = answer.chosen !== "everyone";
  const newJoint = NEW_JOINT[question.joint];
  const number = sayNumber(step.share);
  const did = t(question.can, number);
  const sentence = likeYou
    ? t`About six months after ${newJoint}, ${number} of 100 people like you ${did}.`
    : t`About six months after ${newJoint}, ${number} of 100 people ${did}.`;
  const others = sayOthers(question, step);
  const counts = t`That counts everyone who answered ${answersAt(question, question.counted)}.`;
  const { already, still } = sayStill(question, step);
  const note = question.note ? t(question.note) : "";
  const from = sayFrom(question, answer, step);
  const unused = sayUnused(question, answer, step);
  const range = t`Counted in another year, the figure would most likely be between ${Math.floor(step.low * 100)} and ${Math.ceil(step.high * 100)}.`;
  const everyone = t`Everyone: ${sayFigure(answer.everyone)}.`;
  const close =
    likeYou && isClose(step, answer.everyone) ? t`Much the same as for everyone: ${sayFigure(answer.everyone)}.` : "";
  const compare = likeYou ? close || t`Of everyone who had ${newJoint}, it was ${sayFigure(answer.everyone)}.` : "";
  const missing = answer.regions.leftOut.length > 0 ? regions : "";
  return {
    number: capital(t`${number}`),
    among: sayAmong(step, likeYou),
    did,
    when:
      question.kind === "worry" ? t`asked about six months after ${newJoint}` : t`about six months after ${newJoint}`,
    sentence,
    others,
    partly: others.slice(0, -1).reduce((sum, { of100 }) => sum + of100, 0),
    counts,
    already,
    still,
    note,
    from,
    unused,
    range,
    everyone,
    close,
    regions,
    // The note can be about other people. Between two sentences about these, it would mix them up.
    aloud: together(sentence, ...others.map(({ text }) => text), still, from, unused, range, compare, note, missing),
  };
}

/**
 * What those who came close add up to, with everybody whom the headline counts: "42 if you count those who
 * found it harder." Two numbers side by side, "30 more could" beside "Everyone: 30 of 100", read like one
 * number said twice. By the catalogue's words for those who came close.
 */
const WITH_THOSE = {
  "{n} more could, but with more difficulty.": (n) => t`${n} if you count those who found it harder.`,
  "{n} more could, but with more trouble.": (n) => t`${n} if you count those who found it harder.`,
  "{n} more had mild pain.": (n) => t`${n} if you count those who had mild pain.`,
  "{n} had it on some nights.": (n) => t`${n} if you count those who had it on some nights.`,
  "{n} more could walk for 5 to 15 minutes.": (n) => t`${n} if you count those who could walk for 5 to 15 minutes.`,
  "{n} more could, but with moderate pain.": (n) => t`${n} if you count those who could, but with moderate pain.`,
  "{n} often limped.": (n) => t`${n} if you count those who often limped.`,
  "For {n}, pain got in the way moderately.": (n) =>
    t`${n} if you count those for whom pain got in the way moderately.`,
  "{n} often felt it.": (n) => t`${n} if you count those who often felt it.`,
  "{n} more said a little better.": (n) => t`${n} if you count those who said a little better.`,
  "{n} called it fair.": (n) => t`${n} if you count those who called it fair.`,
  "{n} had it on some days.": (n) => t`${n} if you count those who had it on some days.`,
};

/**
 * "12 of 100 could" sounds as if the other 88 could not. So the others are never left to guesswork:
 * the catalogue has a sentence for each group of them. Without one, their answers have to do.
 */
function sayOthers(question, step) {
  return othersOf(question).map((group, i, groups) => {
    const { people, of100 } = step.others[i];
    const withThose = i === 0 && groups.length === 2 && WITH_THOSE[group.text];
    if (withThose) {
      // With nobody left over it is all hundred, and that is said as it is.
      const sum = ofHundred(step.share) + of100,
        all = sum === 100 && step.others[1].people === 0;
      const figure = all ? { of100: sum, text: sum } : inFigures(sum);
      const counted = sum < 100 ? figure : t`${figure} of ${100}`;
      // Where they round to nobody, it would be the headline over again.
      return { of100, text: people > 0 && of100 > 0 ? capital(withThose(counted)) : "" };
    }
    // After "89 of 100 could", "5 could not" is clear. "Fewer than 1 could not" needs the hundred once more. Its gap
    // is for the languages in which this is said in another way than sayFigure(), because a verb comes behind it.
    const number = of100 > 0 && of100 < 100 ? inFigures(of100) : t`${inFigures(of100)} of ${100}`;
    const text = group.text
      ? t(group.text.replace("{n}", "{1}"), number)
      : t`${number} answered ${answersAt(question, group.levels)}.`;
    return { of100, text: people > 0 ? capital(text) : "" };
  });
}

/** Answers as people read them on the form: '"With a little difficulty" or "Yes, easily"'. */
const answersAt = ({ levels, answers }, some) =>
  list(
    some.map((level) => t`"${t(answers[levels.indexOf(level)])}"`),
    "disjunction",
  );

/**
 * How many did better or worse than before their own operation: "42 of 100 found it easier than before
 * the operation. For 58 it was the same." It says what happened, and never why.
 *
 * :param change: what Count.change returned
 * :return: one or two sentences, or none when there is nothing to say, as for a question that has no
 *   answer from before. The numbers in them are { of100, text }
 */
export function sayChange({ id }, change) {
  if (!change?.people) return [];
  const [better, same, worse] = outOfHundred([change.better, change.same, change.worse], [0], [[1], [2]]).map(
    inFigures,
  );
  const [didBetter, didWorse] = THAN_BEFORE[id.slice(id.indexOf("-") + 1)];
  const isSame = change.same > 0,
    isWorse = change.worse > 0;
  // Nobody can do better than somebody who gave the best answer before.
  if (change.better === 0) {
    return [
      isWorse
        ? t`For ${same} of 100 it was the same as before the operation, and ${didWorse(worse)}.`
        : t`For ${same} of 100 it was the same as before the operation.`,
    ];
  }
  const first = capital(didBetter(better));
  if (isSame)
    return [first, isWorse ? t`For ${same} it was the same, and ${didWorse(worse)}.` : t`For ${same} it was the same.`];
  return isWorse ? [first, capital(t`${didWorse(worse)}.`)] : [first];
}

/**
 * A share alone hides that some people lose what they have. So somebody who can already do what the
 * question is about hears how many like them could not afterwards. It has to be clear after the sentences
 * about the others, too: there "This is already true for you" would mean the worst.
 */
function sayStill({ counted, can }, { match, share }) {
  if (!counted.includes(match.now)) return { already: "", still: "" };
  const lost = inFull(100 - ofHundred(share));
  const [already, afterwards] = can.startsWith("could ")
    ? [t`You can do this now.`, t`Afterwards, ${lost} of 100 people like you could not, or not that well.`]
    : [t`You have little or no trouble with this now.`, t`Afterwards, ${lost} of 100 people like you had more.`];
  return { already, still: together(already, afterwards) };
}

/** So far apart may two figures of a hundred be and still count as much the same. */
export const CLOSE = 2;

/** Whether two figures say the same. In a small group the range is so wide that nobody can tell. */
function isClose({ share, low, high }, everyone) {
  const canTell = high - low <= 0.1;
  return canTell && Math.abs(ofHundred(share) - ofHundred(everyone.share)) <= CLOSE;
}

/** Whom the figure was counted from. */
function sayFrom(question, answer, step) {
  if (answer.chosen !== "everyone") return t`Counted from ${step.people} ${groupOf(question, step)}.`;
  const everyone = t`Counted from ${sayPeople(step)} in England who had ${NEW_JOINT[question.joint]}.`;
  const tooFew = answersTo(question, answer.about).length > 0 && firstChoice(answer.steps) < 0;
  return tooFew
    ? t`Too few people started out like you to say something fair, so this is everyone. ${everyone}`
    : everyone;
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
  if (first === "sex") {
    return answer.about.sex === "woman"
      ? t`Too few women said the same as you, so this figure counts women and men together.`
      : t`Too few men said the same as you, so this figure counts women and men together.`;
  }
  const [same] = TOO_FEW[first];
  const topics = others.filter((trait) => trait !== "sex").map((trait) => TOO_FEW[trait][1]);
  return together(
    topics.length === 0
      ? t`Too few people ${same}, so we left that answer out.`
      : t`Too few people ${same}, so we left out that answer and what you said about ${list(topics)}.`,
    others.includes("sex") && t`The number is for women and men together.`,
  );
}

/** The question's traits that the visitor said something about. */
const answersTo = ({ traits }, about) => traits.filter((trait) => about[trait] && about[trait] !== "?");

/** The group that an answer starts with: the narrowest one with enough people, or -1. */
const firstChoice = (steps) => steps.findLastIndex(({ people }) => people >= ENOUGH_PEOPLE);

/**
 * How many others gave the answer the visitor just tapped: "Before their new knee, 42 of 100 people
 * said the same." The time comes first, or somebody takes the number for what became of them.
 *
 * :param spread: what Count.spread returned for that trait
 */
export function saySame(question, trait, value, spread) {
  const { people } = spread.bins.find((bin) => bin.value === value);
  const newJoint = NEW_JOINT[question.joint],
    theirs = THEIR_NEW_JOINT[question.joint],
    number = sayNumber(people / spread.people);
  if (trait === "sex")
    return value === "woman"
      ? t`Of 100 people with ${newJoint}, ${number} were women.`
      : t`Of 100 people with ${newJoint}, ${number} were men.`;
  if (trait !== "conditions") return t`Before ${theirs}, ${number} of 100 people said the same.`;
  return {
    0: t`Before ${theirs}, ${number} of 100 had none of these either.`,
    1: t`Before ${theirs}, ${number} of 100 had one of these too.`,
    "2+": t`Before ${theirs}, ${number} of 100 had two or more of these too.`,
  }[value];
}

/**
 * What one region just did: "The North East has answered." Or why it is left out.
 *
 * :param match: the group that is on show, for a region that says something else about it than all the others
 */
export function sayRegion({ name, ok, reason, wrongDesks = [], apart = [] }, match = null) {
  const region = capital(t(WITHOUT_ARTICLE.includes(name) ? name : `the ${name}`));
  if (ok) return t`${region} has answered.`;
  if (reason === "late") return t`${region} is left out: it did not answer in time.`;
  if (reason === "missing") return t`${region} is left out: it could not be reached.`;
  if (reason === "nonsense") return t`${region} is left out: the sum of its numbers makes no sense.`;
  if (reason === "apart") return sayApart(region, apart, match);
  if (wrongDesks.length === 0 || wrongDesks.length > 3)
    return t`${region} is left out: its numbers are not the ones it published.`;
  return t`${region} is left out: the numbers of ${list(wrongDesks.map((desk) => desk.name))} are not the ones published there.`;
}

/** Where its figure doesn't fit the others: for the people on show if it is so for them, and otherwise for some others. */
function sayApart(region, apart, match) {
  if (apart.length === 0) return t`${region} is left out, because its numbers don't fit those of all other regions.`;
  const here = match && apart.find((some) => isSame(some.match, match));
  const [there, elsewhere] = [here ?? apart[0]]
    .flatMap((some) => [some.there, some.elsewhere])
    .map((share) => sayFigure({ share }));
  return here
    ? t`${region} is left out, because its figures don't fit: ${there} there, ${elsewhere} in all other regions together.`
    : t`${region} is left out, because its figures for some people don't fit: ${there} there, ${elsewhere} in all other regions together.`;
}

const isSame = (one, other) => Object.keys({ ...one, ...other }).every((trait) => one[trait] === other[trait]);

function sayRegions({ answered, asked, compared, leftOut }, match) {
  const tooFew = compared || answered === 0 ? "" : t`With so few regions, nobody can see if one is wrong.`;
  if (leftOut.length === 0)
    return together(asked === 1 ? t`One region answered.` : t`All ${inWords(asked)} regions answered.`, tooFew);
  if (answered === 0 && leftOut.every(({ reason }) => reason === "changed"))
    return t`Our numbers may be changing right now, so none of them is used. Ask again in a minute, or load the page again.`;
  if (answered === 0) return t`None of the regions can be reached right now. Check your connection and try again.`;
  const others = leftOut.some(({ reason }) => reason === "apart")
    ? t`Only the other ${inWords(answered)} regions are counted.`
    : answered === 1
      ? t`One region answered.`
      : t`The other ${inWords(answered)} regions answered.`;
  return together(...leftOut.map((region) => sayRegion(region, match)), others, tooFew);
}

/** A hospital in the middle of a sentence: "the Royal Wolverhampton". The article is for English only. */
export const placeName = (name) => (/^the /i.test(name) ? t`the ${name.slice(4)}` : name);

/**
 * What one hospital's desk says on its own.
 *
 * :param own: what Count.own returned
 * :return: { number, among, what, blurred, sentence, before, from, aloud }. Without a figure only `sentence` and `aloud`.
 *     `among` and `what` are the sentence in two parts, with the number first: "28 of 100 people operated on at ..." and
 *     "could kneel down and get up again, about six months after a new knee." The number in `among` is as in sayAmong()
 */
export function sayOwn(question, own) {
  const hospital = placeName(own.name);
  if (!own.ok) {
    return only(
      {
        late: t`The desk for ${hospital} did not answer in time, so its figure is not shown.`,
        missing: t`The desk for ${hospital} could not be reached, so its figure is not shown.`,
        changed: t`The desk for ${hospital} sent something else than it published, so its figure is not shown.`,
      }[own.reason],
    );
  }
  if (own.leftOut)
    return only(
      t`The answers to this question from ${hospital} are not used, because something seems to have gone wrong when they were recorded.`,
    );
  if (!own.figure)
    return only(
      t`Fewer than ${own.fewerThan ?? FEWEST_PEOPLE} people operated on at ${hospital} answered this. That is too few to say something fair. It is why we add up all the hospitals.`,
    );
  const { figure } = own;
  const number = sayNumber(figure.of100 / 100);
  const blurred =
    figure.giveOrTake &&
    t`Give or take ${figure.giveOrTake}. This hospital blurs its figures a little, so that nobody can be picked out.`;
  const did = t(question.can, number),
    joint = NEW_JOINT[question.joint],
    when = question.kind === "worry" ? t`asked about six months after ${joint}` : t`about six months after ${joint}`;
  const sentence = together(
    t`About six months after ${joint}, ${number} of 100 people operated on at ${hospital} ${did}.`,
    blurred,
  );
  const before =
    figure.before === undefined ? "" : t`Before the operation it was ${sayNumber(figure.before / 100)} of 100.`;
  const from = t`About ${figure.people} people answered there.`;
  return {
    number: capital(t`${number}`),
    among: t`${{ text: capital(t`${number}`) }} of 100 people operated on at ${hospital}`,
    what: t`${did}, ${when}.`,
    blurred,
    sentence,
    before,
    from,
    aloud: together(sentence, before, from),
  };
}

const only = (sentence) => ({ sentence, aloud: sentence });

export const sayNumber = (share) => inFull(ofHundred(share));

/** Shares under 1 or over 99 of 100 are said as such, never as "0" or "100". */
const inFull = (of100) => (of100 === 0 ? t`fewer than 1` : of100 === 100 ? t`more than 99` : of100);
/** The same for a number that a page can make stand out. */
export const inFigures = (of100) => ({ of100, text: inFull(of100) });

/** "nine", in the middle of a sentence. */
export const inWords = (number) => IN_WORDS[number] ?? t`${number}`;
