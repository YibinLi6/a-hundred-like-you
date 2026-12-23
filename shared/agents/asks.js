// What a visitor asks, as far as code can tell: which desk can answer it, or what the page knows
// itself. asks/ has the phrases, one file per language. A phrase counts within one question.
//
//   evidence, onEvidence    for the desk that knows the research: ways to ask for it, such as "does
//                           it help", and its topics, such as exercises
//   may, howTo, onRecovery  for the desk that knows the weeks before and after: whether and when one
//                           may do something, how to go about it, and its topics, such as stitches
//   hospital, went, worse   for the hospital's own desk
//   sheet                   questions for the appointment
//   meaning, compare        what a figure means, and whether it is a lot
//   behind                  what a figure leaves out: "Only 12?", "And the others?"
//   alike                   who "people like you" are
//   wrong, safe             what can go wrong, and whether it is safe for somebody like them
//   coward, afraid          somebody needs a kind word first
//   owner, source, guide, page, privacy   the page itself
//   wish                    somebody tells what they want, which is no question
//   quiet, and, n, …        parts of the others, or how to read them. What is quiet doesn't count
//
// A line that ends in Alone counts only when it is all they wrote: "What is this?"

import en from "./asks/en.js";
import { LanguageFiles } from "./language-files.js";
import { HAN, patternOf, plain } from "./phrases.js";
import { Reading } from "./urgent/reading.js";

const PHRASES = new LanguageFiles(en, (code) => import(`./asks/${code}.js`), (code) => `The words for what people ask in "${code}" did not load, so an AI has to tell.`);

// The most telling lines first: "When may I start the exercises?" is not about research. The
// last three only count when nothing else does, and only in a real question. Next to another question
// "howTo" is one too: "What helps, and what do I need at home?"
const DESKS = [["evidence", "evidence"], ["may", "recovery"], ["onEvidence", "evidence"], ["howTo", "recovery"], ["onRecovery", "recovery"]];
const WAYS = 2; // of asking. The others are topics and everyday words
const HOW_TO = 3;
const COMMA = /[,;，；]\s*/u;

/** Fetches the phrases of these languages, or of all of them. It never fails. */
export const learnAsks = (codes) => PHRASES.learn(codes);

/** The languages whose phrases are here. */
export const knownAsks = () => PHRASES.codes;

const reading = (question, code) => new Reading([question], PHRASES.get(code));
const here = (codes) => codes.filter((code) => PHRASES.get(code));

/** Whether a question has a phrase of a line in it, in one of these languages. */
export const isAsked = (line, question, codes) => here(codes).some((code) => {
  const read = reading(question, code);
  return read.mentions(line) || read.isAll(`${line}Alone`);
});

// "What helps, and when may I start?" is two questions.
function partsOf(question, code) {
  const { and } = PHRASES.get(code);
  const joint = HAN.test(and) ? new RegExp(patternOf(and), "u") : new RegExp(` (?:${patternOf(and)}) `, "u");
  return question.split(COMMA).flatMap((part) => plain(part).split(joint)).filter(Boolean);
}

/**
 * The desks that can answer a question: "evidence", "recovery", both or none.
 *
 * :param isQuestion: false for a remark such as "I live alone", which asks for nothing by itself
 */
export function desksFor(question, codes, isQuestion) {
  const rankOf = (part, code) => {
    const read = reading(part, code);
    return DESKS.findIndex(([line], i) => (i < WAYS || isQuestion) && read.mentions(line));
  };
  const ranks = here(codes).flatMap((code) => {
    const found = partsOf(question, code).map((part) => rankOf(part, code));
    return (found.some((rank) => rank >= 0) ? found : [rankOf(question, code)]).filter((rank) => rank >= 0); // "bath or shower?"
  });
  const counting = ranks.some((rank) => rank < WAYS) ? ranks.filter((rank) => rank < WAYS || rank === HOW_TO) : ranks.sort().slice(0, 1);
  return [...new Set(counting.map((rank) => DESKS[rank][1]))];
}
