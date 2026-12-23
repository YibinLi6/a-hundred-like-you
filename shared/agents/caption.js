// Makes a caption of what a guide wrote: the answer, in two sentences at most.
//
// The visitor sees the page and knows what they wrote. Small models still like to begin with
// both: "The page shows: ... You wrote: ...". That run-up is left out.

import { referencesIn } from "../guard/references.js";
import { contentWords, fold } from "./quotes.js";

const SENTENCES = 2;
const LONGEST = 400; // characters, about sixty words
const TOO_LONG = 900; // nothing with an answer in it needs this much

// A full stop after one of these ends no sentence.
const SHORT_FORM = /(?:^|[\s("“«])(?:\p{L}|dr|mr|mrs|ms|st|prof|no|nr|approx|aprox|ca|etc|vs|sr|sra|dra|e\.g|i\.e|ej|bzw|np|itp)\.$/iu;
const GAP = /(?<=[.!?…]["'”’»)\]]*)\s+|(?<=[。！？]["”’»)\]]*)|\n+/gu;
// A source named after the full stop belongs to the sentence before it: "... helped. [E01] More ..."
const SOURCE_AFTER = /^(?:\[[^\]\n]+\]\s*)+(?=$|[^\p{Ll}\s])/u;

/** Cuts a text into sentences. A quote belongs whole to the sentence it stands in. */
export function sentencesOf(text) {
  const masked = text.replace(/["“„«][^"“”„«»\n]*["”“»]/gu, (quote) => quote.replace(/[.!?。！？…](?![.!?…]*["”“»]$)/gu, "_"));
  const out = [];
  let from = 0;
  for (const gap of masked.matchAll(GAP)) {
    const end = gap.index + gap[0].length;
    if (end <= from || SHORT_FORM.test(masked.slice(from, gap.index))) continue;
    const source = SOURCE_AFTER.exec(masked.slice(end))?.[0] ?? "";
    out.push(text.slice(from, end + source.length));
    from = end + source.length;
  }
  return [...out, text.slice(from)].map((sentence) => sentence.trim()).filter(Boolean);
}

// The second one is how our own reports begin. Small models copy that too.
const LABEL = /^(?:(?:answer|guide|reply|response|translation)|tell the visitor this[^:]{0,90})\s*:\s*/i;
// The name of a tool or a field, such as website_show_answer. References stand in brackets.
const CODE_NAME = /(?<![[\w:./-])[a-z]+(?:_[a-z]+)+(?![\]\w-])/i;
const CODE_NAME_FIRST = new RegExp(`^(?:${CODE_NAME.source}(?:\\([^)]*\\))?[:.]?\\s*)+`, "i");
const THE_PAGE = /^(?:(?:right )?now,? )?(?:(?:on )?(?:the|this|your) page\b[^:.!?]{0,30}|(?:the |your )?(?:joint|goals?|cards?|hospital|sheet|on screen|page state))\s*:/i;
const THEIR_WORDS = /^(?:you|the visitor|the user|they)\s+(?:have\s+|has\s+|just\s+|also\s+|now\s+)?(?:wrote|writes?|said|says?|asked|asks?|typed|wants? to know|(?:are|is) asking)\b/i;
const HAS_AN_ANSWER = /,\s*(?:but|so|and|yet)\b|\bbut\b/i;

// Whether a sentence only tells the visitor what they see or wrote.
function isRunUp(sentence, asked) {
  if (THE_PAGE.test(sentence)) return true;
  if (THEIR_WORDS.test(sentence)) return !HAS_AN_ANSWER.test(sentence) && referencesIn(sentence).length === 0;
  const repeated = fold(sentence).text;
  if (repeated.length > 12 && asked.text.includes(repeated)) return true;
  const words = contentWords(sentence);
  return sentence.endsWith("?") && words.length > 0 && words.filter((word) => asked.words.has(word)).length >= words.length * 0.8;
}

// A reply that stands in quotation marks as a whole, often after a few words such as "The tool
// says:". What visitors wrote is quoted too, but it is no sentence with an end.
const IN_QUOTES = /^(?:[^"“„«.!?\n]{0,40}:\s*)?["“„«]([^\n]*[.!?。！？])["”“»](?=\s|$)/u;

// The sentences from the answer on. If all of it is run-up, the last one has to do.
function answerIn(text, asked) {
  const bare = text.trim().replace(CODE_NAME_FIRST, "").replace(LABEL, "").replace(IN_QUOTES, "$1");
  const sentences = sentencesOf(bare).filter((sentence) => !CODE_NAME.test(sentence));
  const theirs = { text: fold(asked).text, words: new Set(contentWords(asked)) };
  const first = sentences.findIndex((sentence) => !isRunUp(sentence, theirs));
  return first < 0 ? sentences.slice(-1) : sentences.slice(first);
}

function shorten(sentence) {
  const start = sentence.slice(0, LONGEST);
  return `${start.replace(/[;,:][^;,:]*$/, "").trimEnd()}.`;
}

/**
 * :param text: what the guide wrote
 * :param asked: what the visitor wrote
 */
export function captionOf(text, asked = "") {
  const [first = "", ...others] = answerIn(text, asked);
  if (first.length > LONGEST) return shorten(first);
  return others.slice(0, SENTENCES - 1).reduce((caption, next) => (caption.length + next.length < LONGEST ? joined([caption, next]) : caption), first);
}

/** Puts sentences next to each other. Chinese has no space between them. */
export const joined = (sentences) => sentences.reduce((text, next) => `${text}${/[。！？]["”’»)\]]*$/u.test(text) || !text ? "" : " "}${next}`, "");

/** Whether a text still being written holds its whole caption, so that the rest need not come. */
export function isFull(text, asked = "") {
  if (text.length > TOO_LONG) return true;
  const next = answerIn(text, asked)[SENTENCES];
  return next !== undefined && next.length > 3 && !/^\[[^\]]*\]?\s*$/.test(next);
}
