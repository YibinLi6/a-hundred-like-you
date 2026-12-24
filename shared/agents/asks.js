// What a visitor asks, as far as code can tell: which desk can answer it, or what the page knows
// itself. asks/ has the phrases, one file per language. A phrase counts within one question.
//
//   evidence, onEvidence    for the desk that knows the research: ways to ask for it, such as "does
//                           it help", and its topics, such as exercises
//   science                 words for research itself. Who asks for a study always gets that desk
//   without                 what comes of it without the operation, which that desk has a card on
//   may, howTo, onRecovery  for the desk that knows the weeks before and after: whether and when one
//                           may do something, how to go about it, and its topics, such as stitches
//   hospital, went, worse   for the hospital's own desk
//   sheet                   questions for the appointment
//   meaning, compare        what a figure means, and whether it is a lot
//   behind                  what a figure leaves out: "Only 12?", "And the others?"
//   alike                   who "people like you" are
//   wrong, safe             what can go wrong, and whether it is safe for somebody like them
//   doctor                  what only a doctor can tell who knows them: whether they can have it with their
//                           illness, and what to do about their other medicines
//   food                    what they may eat or drink. Next to a topic of our cards it doesn't count
//   lasts                   how long a new joint lasts, which only the evidence desk has cards on
//   works, worseOff, fails  whether the operation does any good, whether it can leave one worse off, how many fail
//   tooOld                  whether somebody is too old or too young for it
//   ranking                 which hospital or surgeon is the best
//   desks                   what our desks are
//   lost, next, help        they don't know what to do, or what comes now, or call for help
//   elsewhere               an operation on another part of the body
//   coward, afraid          somebody needs a kind word first
//   ai                      which AI answers, where it runs, who pays for it and what it costs
//   owner, source, guide, page, privacy   the page itself
//   wish                    somebody tells what they want, which is no question
//   hello, thanks           nothing but that: see Words.isOnly
//   bare                    words that say nothing about a subject, as in "What helps most?"
//   no, noAfter             before or after one of the line "may", they make a remark of it
//   quiet, and, n, …        parts of the others, or how to read them. What is quiet doesn't count
//
// A line that ends in Alone counts only when it is all they wrote: "What is this?" The words of the line
// fillers may stand around it: "OK, so what is this then?"

import en from "./asks/en.js";
import { isBackground, namesSomebody } from "./background.js";
import { LanguageFiles } from "./language-files.js";
import { HAN, patternOf, plain, readAs } from "./phrases.js";
import { contentWords } from "./quotes.js";
import { Reading } from "./urgent/reading.js";

const PHRASES = new LanguageFiles(en, (code) => import(`./asks/${code}.js`), (code) => `The words for what people ask in "${code}" did not load, so an AI has to tell.`);

// The most telling lines first: "When may I start the exercises?" is not about research. The
// last three only count when nothing else does, and only in a real question. Next to another question
// "howTo" is one too: "What helps, and what do I need at home?"
const DESKS = [["evidence", "evidence"], ["may", "recovery"], ["onEvidence", "evidence"], ["howTo", "recovery"], ["onRecovery", "recovery"]];
const RESEARCH = 0, WHEN = 1;
const WAYS = 2; // of asking. The others are topics and everyday words
const HOW_TO = 3;
const counts = (rank) => rank === HOW_TO || (rank >= 0 && rank < WAYS);

/** Fetches the phrases of these languages, or of all of them. It never fails. */
export const learnAsks = (codes) => PHRASES.learn(codes);

/** The languages whose phrases are here. */
export const knownAsks = () => PHRASES.codes;

const reading = (question, code) => new Reading([question], PHRASES.get(code));
const here = (codes) => codes.filter((code) => PHRASES.get(code));

/** Whether a question is nothing but one of the short ones of a line: "Does it work?" */
export const isJust = (line, question, codes) => here(codes).some((code) => reading(question, code).isAll(`${line}Alone`));

/** Whether a question has a phrase of a line in it, in one of these languages. */
export const isAsked = (line, question, codes) => here(codes).some((code) => reading(question, code).mentions(line)) || isJust(line, question, codes);

const patterns = new Map(); // "en bare" > what finds the phrases of this line
function patternFor(line, code) {
  const key = `${code} ${line}`, words = PHRASES.get(code);
  if (words[line] && !patterns.has(key)) {
    const phrases = patternOf(words[line], words);
    patterns.set(key, new RegExp(HAN.test(phrases) ? phrases : `(?<= |^)(?:${phrases})(?= |$)`, "gu"));
  }
  return patterns.get(key);
}
/** A text without the phrases of a line, the way phrases are compared. */
const without = (line, text, code) => (patternFor(line, code) ? plain(text).replace(patternFor(line, code), " ") : text);
// The same, though the words in the gaps of a phrase stay: "Can the doctor still tell?" is about the doctor.
const withoutAsking = (line, text, code) => (patternFor(line, code) ? plain(text).replace(patternFor(line, code), (...all) => ` ${all.slice(1, all.findIndex((one) => typeof one === "number")).join(" ")} `) : text);
/** A text without the phrases of a line in any of these languages. */
export const leftWithout = (line, text, codes) => here(codes).reduce((left, code) => without(line, left, code), text);
/** The first phrase of a line in a text, as it stands there, or "". */
export function firstOf(line, text, codes) {
  const { text: folded, at } = readAs(text);
  const [found] = here(codes).flatMap((code) => (patternFor(line, code) ? [...folded.matchAll(patternFor(line, code))] : []));
  return found ? text.slice(at[found.index], at[found.index + found[0].length - 1] + 1) : "";
}

/** Whether a text only asks, without a word on what it is about: "What helps most after the operation?" */
export const onlyAsks = (text, codes) => here(codes).some((code) => {
  const rest = without("bare", text, code);
  return (!contentWords(rest).length || (isBackground(rest) && !namesSomebody(rest))) && !reading(text, code).mentions("without");
});

const FIGURES = ["willI", "howMany", "doThey", "canI", "others", "likeMe", "andX"], ANYWHERE = 3; // of them. The others only ask in a question
// What they can name, as in the ids of the catalogue. Said of a wish, some of these words would mean too much.
const THINGS = ["kneel", "pain", "sudden", "night", "wash", "transport", "walk", "stand", "limp", "work", "giveway", "socks", "shop", "stairs", "better", "result", "wound", "again", "readmitted", "urine", "bleeding", "allergy"];
// Which of them a text names, and what it names that nobody was asked about, in its own words ("golf"), or "".
function namedIn(text, code) {
  const read = reading(without("likeMe", text, code), code), things = THINGS.filter((line) => read.mentions(line));
  return { things, uncounted: firstOf("uncounted", text, [code]) || (things.length ? "" : firstOf("theirs", text, [code])) };
}

/** The same in the first of these languages in which a text names anything. */
export const thingsIn = (text, codes) => here(codes).map((code) => namedIn(text, code)).find(({ things, uncounted }) => things.length || uncounted) ?? { things: [], uncounted: "" };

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
    const read = reading(question, code), about = without("likeMe", question, code), named = reading(about, code);
    const hasMark = /[?？]/.test(question);
    const isThere = (line) => {
      if (line === "andX") return isShortFor(read, question);
      if (line === "others" && !hasMark) return read.says(line); // "No se puede levantar" tells what somebody can't do
      return read.mentions(line) || named.mentions(line); // "Did any like me kneel?"
    };
    const how = FIGURES.find((line, i) => (i < ANYWHERE || isQuestion) && isThere(line));
    if (!how || read.mentions("notAFigure") || read.mentions("alike")) continue;
    const { things, uncounted } = namedIn(question, code);
    const isBare = !uncounted && how !== "canI" && onlyAsks(["howMany", "willI", "doThey", "others", "doIt"].reduce((text, line) => withoutAsking(line, text, code), about), [code]);
    return { how, about, things, uncounted, isBare, isOfAll: read.mentions("everybody") };
  }
  return null;
}

// "And stairs?" "Stairs?"
const isShortFor = (read, question) => read.places("andX").some(({ from }) => from === 0) || (/[?？]\s*$/.test(question) && (HAN.test(question) ? question.length <= 5 : plain(question).split(" ").length <= 2));

// "What helps, and when may I start?" is two questions. Where the parts of one stand: [{ from, to, text }].
function partsOf(question, code) {
  const { and } = PHRASES.get(code);
  const joint = new RegExp(HAN.test(and) ? patternOf(and) : `(?<= )(?:${patternOf(and)})(?= )`, "gu");
  return [...question.matchAll(/[^,;，；]+/gu)].flatMap(({ 0: clause, index }) => {
    const { text, at } = readAs(clause);
    const cuts = [...` ${text} `.matchAll(joint)].flatMap((and) => [at[and.index - 1], at[and.index + and[0].length - 2] + 1]);
    const ends = [0, ...cuts, clause.length];
    return ends.flatMap((from, i) => (i % 2 ? [] : [{ from: index + from, to: index + ends[i + 1], text: clause.slice(from, ends[i + 1]) }]));
  }).filter(({ text }) => /[\p{L}\p{N}]/u.test(text));
}

// The line of DESKS that a part has first, or -1. "What helps against constipation?" sounds like research, but
// what it is about only the desk for the first weeks knows.
const isOfTheFirstWeeks = (read) => read.mentions("onRecovery") && !["onEvidence", "science", "without"].some((line) => read.mentions(line));
function rankOf(part, code, isQuestion) {
  const read = reading(part, code);
  if (read.mentions("lasts")) return RESEARCH; // "how long" sounds like the first weeks
  // "No puedo dormir" says what somebody can't do. "¿Puedo dormir de lado?" asks.
  const has = (line) => (line === "may" && !isQuestion ? read.says(line) : read.mentions(line));
  const rank = DESKS.findIndex(([line], i) => (i < WAYS || isQuestion) && has(line));
  return rank === RESEARCH && isOfTheFirstWeeks(read) ? WHEN : rank;
}

/**
 * The desks that can answer a question: "evidence", "recovery", both or none.
 *
 * :param isQuestion: false for a remark such as "I live alone", which asks for nothing by itself
 */
export function desksFor(question, codes, isQuestion) {
  const ranks = here(codes).flatMap((code) => {
    const found = partsOf(question, code).map(({ text }) => rankOf(text, code, isQuestion));
    return (found.some((rank) => rank >= 0) ? found : [rankOf(question, code, isQuestion)]).filter((rank) => rank >= 0); // "bath or shower?"
  });
  const counting = ranks.some((rank) => rank < WAYS) ? ranks.filter(counts) : ranks.sort().slice(0, 1);
  return [...new Set(counting.map((rank) => DESKS[rank][1]))];
}

/**
 * A question without the parts that only the other desk can answer: "When can I drive?" for the recovery
 * desk out of "What helps with sleep, and when can I drive?" It is empty when nothing is left.
 */
export function partFor(desk, question, codes) {
  if (!desksFor(question, codes, true).some((one) => one !== desk)) return question;
  for (const code of here(codes)) {
    const groups = []; // what belongs to no desk by itself goes with the part before it: "with sleep and pain"
    for (const { from, to, text } of partsOf(question, code)) {
      const rank = rankOf(text, code, true), whose = counts(rank) ? DESKS[rank][1] : null, last = groups.at(-1);
      if (last && (!whose || !last.whose || last.whose === whose)) Object.assign(last, { to, whose: last.whose ?? whose });
      else groups.push({ from, to, whose });
    }
    if (groups.length > 1) return groups.filter(({ whose }) => whose === desk).map(({ from, to }) => question.slice(from, to).trim()).join(", ");
  }
  return "";
}
