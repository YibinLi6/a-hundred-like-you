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
//   works, worseOff         whether the operation does any good, and whether it can leave one worse off
//   tooOld                  whether somebody is too old or too young for it
//   ranking                 which hospital or surgeon is the best
//   desks                   what our desks are
//   stands, sound           whether the studies behind our cards still count or have been withdrawn, and whether they
//                           are any good: "Can I trust that study?" The line "study" has the words for one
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

const bare = new Map(); // language > its words that say nothing about a subject
function withoutBare(text, code) {
  if (!bare.has(code)) {
    const words = patternOf(PHRASES.get(code).bare);
    bare.set(code, new RegExp(HAN.test(words) ? words : `(?<= |^)(?:${words})(?= |$)`, "gu"));
  }
  return plain(text).replace(bare.get(code), " ");
}

/** Whether a text only asks, without a word on what it is about: "What helps most after the operation?" */
export const onlyAsks = (text, codes) => here(codes).some((code) => {
  const rest = withoutBare(text, code);
  return (!contentWords(rest).length || (isBackground(rest) && !namesSomebody(rest))) && !reading(text, code).mentions("without");
});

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
