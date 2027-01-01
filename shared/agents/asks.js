// What a visitor asks, as far as code can tell: which desk can answer it, or what the page knows
// itself. asks/ has the phrases, one file per language. A phrase counts within one question.
//
//   evidence                for the desk that knows the research: ways to ask for it, such as "does it help"
//   science                 words for research itself. Who asks for a study always gets that desk
//   without                 what comes of it without the operation, which that desk has a card on
//   may, howTo              for the desk that knows the weeks before and after: whether and when one may do
//                           something, and how to go about it
//   getBy                   how to get through it, in the first weeks or at home: see isToGetBy
//   training                exercises and lessons, a part of others
//   hospital, went, worse   for the hospital's own desk
//   there, notThere         "there" for a place, and the ways to say it that mean none: "Are there any?" See Words.saysThere
//   itsFigure               why a hospital's figure is what it is, and how it compares, beside the name of the hospital
//   lives                   where somebody lives, before the name of the place
//   able                    whether they will be able to do it one day, which a figure answers best
//   leave                   whether they may do what they told: "I want to fly in June. Is that too soon?"
//   sheet                   questions for the appointment
//   meaning, compare        what a figure means, and whether it is a lot
//   behind                  what a figure leaves out: "Only 12?", "And the others?"
//   alike                   who "people like you" are
//   wrong, safe             what can go wrong, and whether it is safe for somebody like them
//   doctor                  what only a doctor can tell who knows them: whether they can have it with their
//                           illness, and what to do about their other medicines
//   food                    what they may eat or drink. Next to a topic of our cards it doesn't count
//   works, worseOff, fails  whether the operation does any good, whether it can leave one worse off, how many fail
//   chances                 "What are my chances?", and no word on what for
//   died                    somebody close to them has died
//   tooOld                  whether somebody is too old or too young for it
//   ranking                 which hospital or surgeon is the best
//   desks                   what our desks are
//   stands, sound           whether the studies behind our cards still count or have been withdrawn, and whether they
//                           are any good: "Can I trust that study?" The line "study" has the words for one
//   surgeonSays             what their surgeon or doctor would say, which only that one can tell
//   talkTo                  whom they can talk to when something worries them
//   joining, areReal        how a hospital joins here, and whether the hospitals are real
//   checking                how anybody knows that the counting is right
//   lost, next, help        they don't know what to do, or what comes now, or call for help
//   elsewhere               an operation on another part of the body
//   coward, afraid          somebody needs a kind word first
//   ai                      which AI answers, where it runs, who pays for it and what it costs
//   owner, source, guide, page, privacy   the page itself
//   crossedOut              why some words are crossed out
//   madeUp                  whether an AI makes things up, gets them wrong or can be trusted, and what it is here for
//   withoutAi               whether they need the AI, and whether it can be turned off
//   hiding                  how the tables of the hospitals are hidden and added up
//   agents                  what an agent is, and which ones work here
//   talking                 how they talk with the agents of other websites, and to see them do it
//   askUs                   how another website can ask this one
//   openCode                whether they may see the code
//   fixing, startAgain, aloud, bigger, tongue, addOne, picture   how to use the page: to change an answer, to start
//                           again, to have it read out, larger letters, other languages, one more goal, what is drawn
//   dropOne, tapWhere, device   the same: to take a goal off the list, where to tap, on which phone or computer
//   purpose, special, hundred   what the page is for and for whom, what is special about it, and why it is a hundred
//   otherSites              which other websites this one asks
//   tracks                  cookies, accounts, and whether we keep anything that can be deleted
//   theAi                   the words for an AI, a part of these
//   howManyAnswered         which share of the people answered at all: "What percentage replied?"
//   itsRange                the interval around our figure, or how that was worked out: "What is the confidence interval?"
//   otherRange              a range that is none of ours: how far a knee bends, or prices
//   placeLies               a hospital, a desk or a website that lies, cheats or sends a false table
//   notPlaceLies            the same words, about somebody else who lies, or about lying down
//   sumUp                   they want it all in short: "Can you sum it up?"
//   sells                   next to private care: who pays us, whether we sell it, or who stands behind this page
//   behindPage              who is behind this page, where the words for "behind" would mean our desks
//   being                   what may be answering here: a person, a doctor, a robot. "Is" has to stand close before it. In
//                           some languages it is also "and" or "to have" once the accents are gone
//   wish                    somebody tells what they want, which is no question
//   hello, thanks           nothing but that: see Words.isOnly
//   bare                    words that say nothing about a subject, as in "What helps most?"
//   verdict                 the same in a question that points at what was told: "Is that normal?" "Will it go away?"
//   pointing                words such as "it" and "that", which mean what was told: "Any truth in that?"
//   no, noAfter             before or after one of the line "may", they make a remark of it
//   quiet, and, n, …        parts of the others, or how to read them. What is quiet doesn't count
//
// A line that ends in Last counts only at the end: "The surgeon says six weeks, is it true?" asks us, and "Is it true that
// most people can kneel?" asks about what follows.
//
// A line that ends in Alone counts only when it is all they wrote: "What is this?" Three lines tell what makes no
// difference to that:
//
//   fillers                 small words, which may stand around it: "OK, so what is this then?"
//   openings                what may stand before it: "By the way, what is this?" "One more thing: …"
//   smallTalk               what else people say first, up to a comma or in a sentence of its own: "Great, thanks."
//                           "Really?" "Can I ask something?" Their parts are oneMore, mayI, canTell
//                           ("can you tell me") and wantToAsk ("I'd like to know")

import { isBackground, namesSomebody } from "./background.js";
import { LanguageFiles } from "./language-files.js";
import { HAN, Line, patternOf, plain, readAs, shareIn, vocabularyOf } from "./phrases.js";
import { isOpenQuestion } from "./questions.js";
import { contentWords } from "./quotes.js";
import { remembering } from "./remember.js";
import { desksOn, hasStepsFor, linesIn, topicsIn } from "./topics.js";
import { Reading } from "./urgent/reading.js";

const PHRASES = new LanguageFiles(
  undefined,
  (code) => import(`./asks/${code}.js`),
  (code) => `The words for what people ask in "${code}" did not load, so an AI has to tell.`,
);

// The ways of asking, and the desk that each sounds like, the most telling one first. "How to" is said in many
// remarks, too, so it only counts in a real question.
const WAYS = [
  ["evidence", "evidence"],
  ["may", "recovery"],
  ["howTo", "recovery"],
];

/** Fetches the phrases of these languages, or all there are. Before that nobody asks anything. It never fails. */
export const learnAsks = (codes) => PHRASES.learn(codes);

/** The languages whose phrases are here. */
export const knownAsks = () => PHRASES.codes;

const vocabularies = new Map(); // language > all words of its tables
/**
 * Whether more than half of the words of a text are in our tables for a language, once those are here. "Bandage on or
 * off" and "escaleras" have none of the small words that tell a language: see language.js.
 */
export function isMostlyIn(code, text) {
  const said = PHRASES.get(code);
  if (!said) return false;
  if (!vocabularies.has(code)) vocabularies.set(code, vocabularyOf([...Object.values(said), ...linesIn(code)]));
  return shareIn(vocabularies.get(code), text) > 0.5;
}

const readings = new Map(); // language > what makes a question ready to look for phrases in it
function reading(question, code) {
  if (!readings.has(code))
    readings.set(
      code,
      remembering((one) => new Reading([one], PHRASES.get(code))),
    );
  return readings.get(code)(question);
}
const here = (codes) => codes.filter((code) => PHRASES.get(code));

/** Whether a question is nothing but one of the short ones of a line: "Does it work?" */
export const isJust = (line, question, codes) =>
  here(codes).some((code) => reading(question, code).isAll(`${line}Alone`));

/** Whether a question has a phrase of a line in it, in one of these languages. */
export const isAsked = (line, question, codes) =>
  here(codes).some(
    (code) => reading(question, code).mentions(line) || reading(question, code).endsWith(`${line}Last`),
  ) || isJust(line, question, codes);

const lines = new Map(); // "en bare" > the phrases of this line
function lineFor(line, code) {
  const key = `${code} ${line}`,
    words = PHRASES.get(code);
  if (!lines.has(key)) lines.set(key, words[line] ? new Line(words[line], words) : null);
  return lines.get(key);
}
/** A text without the phrases of a line, the way phrases are compared. */
function without(line, text, code) {
  const said = plain(text),
    phrases = lineFor(line, code)?.for(said);
  return phrases ? said.replace(phrases, " ") : said;
}
// The same, though the words in the gaps of a phrase stay: "Can the doctor still tell?" is about the doctor.
function withoutAsking(line, text, code) {
  const said = plain(text),
    phrases = lineFor(line, code)?.for(said);
  return phrases
    ? said.replace(
        phrases,
        (...all) =>
          ` ${all
            .slice(
              1,
              all.findIndex((one) => typeof one === "number"),
            )
            .join(" ")} `,
      )
    : said;
}
/** A text without the phrases of a line in any of these languages. */
export const leftWithout = (line, text, codes) => here(codes).reduce((left, code) => without(line, left, code), text);
/** The first phrase of a line in a text, as it stands there, or "". */
export function firstOf(line, text, codes) {
  const { text: folded, at } = readAs(text);
  const [found] = here(codes).flatMap((code) => {
    const phrases = lineFor(line, code)?.for(folded);
    return phrases ? [...folded.matchAll(phrases)] : [];
  });
  return found ? text.slice(at[found.index], at[found.index + found[0].length - 1] + 1) : "";
}

// "No entiendo." and "And then?" are made of the same small words, and yet somebody wants something.
const wantsMore = (sentence, codes) =>
  ["meaning", "help", ...(/[?？]\s*$/.test(sentence) ? ["next"] : [])].some((line) => isAsked(line, sentence, codes));
/** Whether a sentence is small talk, which neither asks nor tells anything: "Great, thanks." "Can I ask something else?" */
export const isSmallTalk = (sentence, codes) =>
  here(codes).some((code) => reading(sentence, code).isSmallTalk) && !wantsMore(sentence, codes);

/** Whether a text only asks, without a word on what it is about: "What helps most after the operation?" */
export const onlyAsks = (text, codes) =>
  here(codes).some((code) => {
    const rest = without("bare", text, code);
    return (
      (!contentWords(rest).length || (isBackground(rest) && !namesSomebody(rest))) &&
      !reading(text, code).mentions("without")
    );
  });

// How many words of its own a question may have that means what was told: "Is it a waste of a morning?"
const FEW = 2,
  FEW_SIGNS = 4;

/** Whether a question has no subject of its own: "Is that normal?" "How long will it go on?" */
export const hasNoSubject = (question, codes) =>
  here(codes).some((code) => onlyAsks(without("verdict", question, code), [code]));

/** The same, and also for one that points at what was told before it: "Do I change it or leave it be?" */
export const pointsBack = (question, codes) =>
  hasNoSubject(question, codes) ||
  here(codes).some((code) => {
    const few = HAN.test(question) ? FEW_SIGNS : FEW;
    return (
      reading(question, code).mentions("pointing") &&
      contentWords(without("bare", without("verdict", question, code), code)).length <= few
    );
  });

const FIGURES = ["willI", "howMany", "doThey", "canI", "others", "likeMe", "andX"],
  ANYWHERE = 3; // of them. The others only ask in a question
// What they can name, as in the ids of the catalogue. Said of a wish, some of these words would mean too much.
const THINGS = [
  "kneel",
  "pain",
  "sudden",
  "night",
  "wash",
  "transport",
  "walk",
  "stand",
  "limp",
  "work",
  "giveway",
  "socks",
  "shop",
  "stairs",
  "better",
  "result",
  "wound",
  "again",
  "readmitted",
  "urine",
  "bleeding",
  "allergy",
];
// Which of them a text names, and what it names that nobody was asked about, in its own words ("golf"), or "".
function namedIn(text, code) {
  const read = reading(without("likeMe", text, code), code),
    things = THINGS.filter((line) => read.mentions(line));
  const rest = things.length ? without("where", text, code) : text; // "Will I kneel in my garden again?" is about kneeling
  return {
    things,
    uncounted: firstOf("uncounted", rest, [code]) || (things.length ? "" : firstOf("theirs", text, [code])),
  };
}

/** The same in the first of these languages in which a text names anything. */
export const thingsIn = (text, codes) =>
  here(codes)
    .map((code) => namedIn(text, code))
    .find(({ things, uncounted }) => things.length || uncounted) ?? { things: [], uncounted: "" };

/**
 * How a question asks for a figure: "howMany", "willI" and "canI" for somebody's own chances, "doThey", "others" and "likeMe" when
 * only the words for the people tell ("Kneeling, for somebody like me?"), or "andX" ("What about stairs?"). Null when it
 * asks for something else, such as what helps.
 *
 * :param isQuestion: false for a remark, in which nobody asks with words such as "like me"
 * :return: { how, about, things, uncounted, isBare }. about is the question without the words that only say whose figure it
 *   is, and things holds which of THINGS it names. uncounted is what it names that nobody was asked about, in its own
 *   words ("golf"), or "". isBare tells that it names nothing at all: "How many of them could?" The line doIt has the
 *   words that stand for whatever is on the page.
 */
export function figureIn(question, codes, isQuestion) {
  for (const code of here(codes)) {
    const read = reading(question, code),
      about = without("likeMe", question, code),
      named = reading(about, code);
    const hasMark = /[?？]/.test(question);
    const isThere = (line) => {
      if (line === "andX") return isShortFor(read, question);
      if (line === "others" && !hasMark) return read.says(line); // "No se puede levantar" tells what somebody can't do
      return read.mentions(line) || named.mentions(line); // "Did any like me kneel?"
    };
    const how = FIGURES.find((line, i) => (i < ANYWHERE || isQuestion) && isThere(line));
    if (!how || read.mentions("notAFigure") || read.mentions("alike")) continue;
    const { things, uncounted } = namedIn(question, code);
    // "Can I kneel after a month?" asks for leave, and "How many can do without a stick by then?" names what nobody counted.
    if (read.mentions("early") && (uncounted || ["willI", "canI"].includes(how))) continue;
    const isBare =
      !uncounted &&
      how !== "canI" &&
      onlyAsks(
        ["howMany", "willI", "doThey", "others", "doIt"].reduce((text, line) => withoutAsking(line, text, code), about),
        [code],
      );
    return { how, about, things, uncounted, isBare, isOfAll: read.mentions("everybody") };
  }
  return null;
}

// "And stairs?" "Stairs?"
const isShortFor = (read, question) =>
  read.places("andX").some(({ from }) => from === 0) ||
  (/[?？]\s*$/.test(question) && (HAN.test(question) ? question.length <= 5 : plain(question).split(" ").length <= 2));

// "What helps, and when may I start?" is two questions. Where the parts of one stand: [{ from, to, text }].
function partsOf(question, code) {
  const { and } = PHRASES.get(code);
  const joint = new RegExp(HAN.test(and) ? patternOf(and) : `(?<= )(?:${patternOf(and)})(?= )`, "gu");
  return [...question.matchAll(/[^,;，；]+/gu)]
    .flatMap(({ 0: clause, index }) => {
      const { text, at } = readAs(clause);
      const cuts = [...` ${text} `.matchAll(joint)].flatMap((and) => [
        at[and.index - 1],
        at[and.index + and[0].length - 2] + 1,
      ]);
      const ends = [0, ...cuts, clause.length];
      return ends.flatMap((from, i) =>
        i % 2 ? [] : [{ from: index + from, to: index + ends[i + 1], text: clause.slice(from, ends[i + 1]) }],
      );
    })
    .filter(({ text }) => /[\p{L}\p{N}]/u.test(text));
}

// The desk that a question or a part of one sounds like, or undefined when it has none of the ways to ask.
function soundsLike(part, code, isQuestion) {
  const read = reading(part, code);
  // "No puedo dormir" says what somebody can't do. "¿Puedo dormir de lado?" asks.
  const has = (line) => (line === "may" && !isQuestion ? read.says(line) : read.mentions(line));
  return WAYS.find(([line]) => (line !== "howTo" || isQuestion) && has(line))?.[1];
}

// "How do I manage the shower?" "What helps with the stairs in the first days?" Both sound like research, and yet somebody
// wants to know how to do it, which the other desk's card tells. "Does a grab rail help in the first days?" and "Which
// exercises help at home?" ask whether something works.
//
// :param setting: words that a part without a way to ask has put before it: "In the first days, what helps with stairs?"
function isToGetBy(part, code, topics, setting) {
  const read = reading(part, code),
    rest = ` ${without("getBy", part, code).replace(/^[ /]+/, "")} `;
  return (
    hasStepsFor(topics) &&
    (read.mentions("getBy") || setting) &&
    (isOpenQuestion(rest) || (code === "tr" && / ne /.test(rest)) || / help(?: me| us| please)* $/.test(rest)) && // Turkish has its "what" before the verb
    !read.mentions("science") &&
    !read.mentions("training")
  );
}

// "Does a check-up help when the pain stays?" Where one of these is named as well, the evidence desk has a card on it.
const ALSO_TESTED = new Set([
  "lasting pain",
  "back to work",
  "balance",
  "more help",
  "approach",
  "goals",
  "strength",
  "limping",
  "exercise before the operation",
  "precautions",
]);

// The desk that a part of a question is for, or null. "What helps against constipation?" sounds like research, and
// "How long does a new knee last?" like the first weeks. But where only the other desk has a card on it, it goes
// there. `told` are the topics that it means when it names none: see toldIn. `before` are those of the sentences around it.
function deskOf(part, code, isQuestion, { told = [], before = [], setting = false } = {}) {
  const desk = soundsLike(part, code, isQuestion),
    named = topicsIn(part),
    topics = named.length ? named : told,
    able = desksOn(topics);
  // "Which position is best in the first weeks?" No line knows every such way to ask.
  if ((desk === "evidence" || (!desk && isQuestion)) && isToGetBy(part, code, topics.length ? topics : before, setting))
    return "recovery";
  if (!desk) return null;
  // "Does a check-up help when the pain stays?" The second topic has a card there, though the first has none.
  const isKnown = able.includes(desk) || (desk === "evidence" && topics.some((topic) => ALSO_TESTED.has(topic)));
  return !able.length || isKnown || reading(part, code).mentions("science") ? desk : able[0];
}

// "My scar itches, what helps?" is about the scar. But in "What helps, and when can I drive?" each part asks for itself.
function toldIn(question, parts, code, isQuestion) {
  // "头几天" has "几天" in it, which asks for how many days.
  const isSetting = (part) =>
    reading(part, code).mentions("getBy") && !soundsLike(without("getBy", part, code), code, isQuestion);
  const asks = (part) => soundsLike(part, code, isQuestion) && !isSetting(part),
    asked = parts.filter(asks).flatMap((part) => topicsIn(part));
  return { told: topicsIn(question).filter((topic) => !asked.includes(topic)), setting: parts.some(isSetting) };
}

/**
 * The desks that can answer a question: "evidence", "recovery", both or none.
 *
 * :param isQuestion: false for a remark such as "I live alone", which asks for nothing by itself
 * :param before: the topics of the whole message, for "The stairs are hard. What helps in the first days?"
 */
export function desksFor(question, codes, isQuestion, before = []) {
  return [
    ...new Set(
      here(codes).flatMap((code) => {
        const parts = partsOf(question, code).map(({ text }) => text),
          around = { ...toldIn(question, parts, code, isQuestion), before };
        const found = parts.map((part) => deskOf(part, code, isQuestion, around)).filter(Boolean);
        return found.length ? found : [deskOf(question, code, isQuestion, { before })].filter(Boolean); // "bath or shower?"
      }),
    ),
  ];
}

/**
 * A question without the parts that only the other desk can answer: "When can I drive?" for the recovery
 * desk out of "What helps with sleep, and when can I drive?" It is empty when nothing is left.
 */
export function partFor(desk, question, codes) {
  if (!desksFor(question, codes, true).some((one) => one !== desk)) return question;
  for (const code of here(codes)) {
    const groups = []; // what belongs to no desk by itself goes with the part before it: "with sleep and pain"
    const parts = partsOf(question, code),
      around = toldIn(
        question,
        parts.map(({ text }) => text),
        code,
        true,
      );
    for (const { from, to, text } of parts) {
      const whose = deskOf(text, code, true, around),
        last = groups.at(-1);
      if (last && (!whose || !last.whose || last.whose === whose))
        Object.assign(last, { to, whose: last.whose ?? whose });
      else groups.push({ from, to, whose });
    }
    if (groups.length > 1)
      return groups
        .filter(({ whose }) => whose === desk)
        .map(({ from, to }) => question.slice(from, to).trim())
        .join(", ");
  }
  return "";
}
