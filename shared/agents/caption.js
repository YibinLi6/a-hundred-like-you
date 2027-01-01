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
const SHORT_FORM =
  /(?:^|[\s("“«])(?:\p{L}|dr|mr|mrs|ms|st|prof|no|nr|approx|aprox|ca|etc|vs|sr|sra|dra|e\.g|i\.e|ej|bzw|np|itp)\.$/iu;
const GAP = /(?<=[.!?…]["'”’»)\]]*)\s+|(?<=[。！？]["”’»)\]]*)|\n+/gu;
// A source named after the full stop belongs to the sentence before it: "... helped. [E01] More ..."
const SOURCE_AFTER = /^(?:\[[^\]\n]+\]\s*)+(?=$|[^\p{Ll}\s])/u;

/** Cuts a text into sentences. A quote belongs whole to the sentence it stands in. */
export function sentencesOf(text) {
  const masked = text.replace(/["“„«][^"“”„«»\n]*["”“»]/gu, (quote) =>
    quote.replace(/[.!?。！？…](?![.!?…]*["”“»]$)/gu, "_"),
  );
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
const THE_PAGE =
  /^(?:(?:right )?now,? )?(?:(?:on )?(?:the|this|your) page\b[^:.!?]{0,30}|(?:the |your )?(?:joint|goals?|cards?|hospital|sheet|on screen|page state))\s*:/i;
// A small model speaks of the data it got: "This result shows that the page is about ..."
const THE_DATA =
  /^(?:this|the) (?:(?:(?:tool |function )?(?:result|output)|data) (?:shows?|says?|refers?|describes?|contains?|provides?|does|did|has|gives?|means?)|response|tool|function|prompt|json)\b/i;
// Why it says no is between the model and us: "I can't advise on that, as I was instructed to ..."
const TOLD_TO =
  "i(?: was| am| have been|['’]ve been|['’]m) (?:not )?(?:instructed|programmed|told|asked) (?:to|not to|never to)\\b";
const ITS_ORDERS = new RegExp(
  `\\b(?:${TOLD_TO}|my (?:system )?(?:instructions|prompt)\\b|system (?:instructions|prompt)\\b|previous instructions\\b)`,
  "i",
);
const BECAUSE_OF_THEM = new RegExp(`,? (?:as|because|since) ${TOLD_TO}[^.!?]*`, "i");
const THEIR_WORDS =
  /^(?:you|the visitor|the user|they)\s+(?:have\s+|has\s+|just\s+|also\s+|now\s+)?(?:wrote|writes?|said|says?|asked|asks?|typed|wants? to know|(?:are|is) asking)\b/i;
const HAS_AN_ANSWER = /,\s*(?:but|so|and|yet)\b|\bbut\b/i;

/** Whether a caption is about the data a tool gave or the orders it got, which no visitor knows of. */
export const speaksOfData = (caption) => THE_DATA.test(caption) || ITS_ORDERS.test(caption);

// Whether a sentence only tells the visitor what they see or wrote.
function isRunUp(sentence, asked) {
  if (THE_PAGE.test(sentence) || THE_DATA.test(sentence)) return true;
  if (THEIR_WORDS.test(sentence)) return !HAS_AN_ANSWER.test(sentence) && referencesIn(sentence).length === 0;
  const repeated = fold(sentence).text;
  if (repeated.length > 12 && asked.text.includes(repeated)) return true;
  const words = contentWords(sentence);
  return (
    sentence.endsWith("?") &&
    words.length > 0 &&
    words.filter((word) => asked.words.has(word)).length >= words.length * 0.8
  );
}

// A reply that stands in quotation marks as a whole, often after a few words such as "The tool
// says:". What visitors wrote is quoted too, but it is no sentence with an end. In '"A" and "B."'
// the first mark closes with the second one, which stands right after a word.
const IN_QUOTES =
  /^(?:[^"“„«.!?\n]{0,40}:\s*)?["“„«](?=[^"“”„«»\n]*(?:[.!?。！？]["”“»](?:\s|$)|[\s(]["“„«]))([^\n]*[.!?。！？])["”“»](?=\s|$)/u;

// The sentences from the answer on. If all of it is run-up, the last one has to do.
function answerIn(text, asked) {
  const bare = text.trim().replace(CODE_NAME_FIRST, "").replace(LABEL, "").replace(IN_QUOTES, "$1");
  const said = sentencesOf(bare.replace(BECAUSE_OF_THEM, "")).filter((sentence) => !CODE_NAME.test(sentence));
  const sentences = said.some((sentence) => !ITS_ORDERS.test(sentence))
    ? said.filter((sentence) => !ITS_ORDERS.test(sentence))
    : said;
  const theirs = { text: fold(asked).text, words: new Set(contentWords(asked)) };
  const first = sentences.findIndex((sentence) => !isRunUp(sentence, theirs));
  return first < 0 ? sentences.slice(-1) : sentences.slice(first);
}

function shorten(sentence, longest) {
  const start = sentence.slice(0, longest);
  return `${start.replace(/[;,:][^;,:]*$/, "").trimEnd()}.`;
}

// A small model copies half a sentence from what it was told: "please call 999 now, or 111 if you are not sure." Turkish
// has a capital of its own for the i.
const withCapital = (sentence) =>
  sentence.replace(/^\p{Ll}/u, (letter) => (letter === "i" && /[ığş]/.test(sentence) ? "İ" : letter.toUpperCase()));

// And it puts one number where two belong: "Please call 111 now, or 111 if you are not sure."
const sayingItOnce = (sentence) =>
  sentence.replace(/(\b111\b[^.!?。,，]*)[,，](?![^.!?。]*999)[^.!?。]*\b111\b[^.!?。]*/, "$1");

/**
 * :param text: what the guide wrote
 * :param asked: what the visitor wrote
 * :param most, longest: how many sentences and characters it may have
 */
export function captionOf(text, asked = "", most = SENTENCES, longest = LONGEST) {
  const [start = "", ...others] = answerIn(text, asked),
    first = sayingItOnce(withCapital(start));
  if (first.length > longest) return shorten(first, longest);
  return others
    .slice(0, most - 1)
    .reduce((caption, next) => (caption.length + next.length < longest ? joined([caption, next]) : caption), first);
}

/** What stands between a text and the next sentence. Chinese has no space there. */
export const gapAfter = (text) => (/[。！？：]["”’»)\]]*$/u.test(text) || !text ? "" : " ");

/** Puts sentences next to each other. */
export const joined = (sentences) => sentences.reduce((text, next) => `${text}${next && gapAfter(text)}${next}`, "");

/**
 * The first sentences of a report of our own. The title of a card can be a question and its
 * answer, and counts as one: "Still struggling? NICE says you should be offered more help [E24]." So does a question
 * that is only named: 'There is more under "How sure is this?" on this page.'
 */
export function startOf(report, most = SENTENCES) {
  const sentences = sentencesOf(report);
  const isHalfATitle = (sentence, next = "") =>
    (/[?？]$/.test(sentence) && referencesIn(next).some(({ kind }) => kind === "card")) ||
    (/[?？]["”»“]$/.test(sentence) && /^\p{Ll}/u.test(next));
  const ends = sentences.flatMap((sentence, i) => (isHalfATitle(sentence, sentences[i + 1]) ? [] : i + 1));
  return joined(sentences.slice(0, ends[most - 1]));
}

/** Whether a text still being written holds its whole caption, so that the rest need not come. */
export function isFull(text, asked = "", most = SENTENCES) {
  if (text.length > TOO_LONG) return true;
  const next = answerIn(text, asked)[most];
  return next !== undefined && next.length > 3 && !/^\[[^\]]*\]?\s*$/.test(next);
}
