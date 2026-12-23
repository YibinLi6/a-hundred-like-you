// Stands between a model's words and the page. It puts checked facts where the model wrote
// a reference, puts the visitor's real words where it quoted them, strikes every statistic and
// every patient's story it made up, and hands the page plain parts.
// The page sets each part as text, never as HTML.

import { fold } from "../agents/quotes.js";
import { THEY_SAID } from "./languages.js";
import { quotesIn, settleQuotes } from "./quoted.js";
import { readReference, splitReferences } from "./references.js";
import { findStatistics } from "./statistics.js";
import { findStories } from "./stories.js";

const WHY = {
  percent: "a percentage without a source",
  share: "a share without a source",
  count: "a number of people without a source",
  odds: "odds without a source",
  link: "a web address nobody checked",
  phone: "a phone number nobody checked",
  story: "a story nobody told this page",
};

const LINK = /(?:https?:\/\/|www\.)[^\s<>()[\]]+|(?<![\p{L}\p{N}@])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/giu;
const PHONE = /(?<![\p{L}\p{N}])(?:\+\d{1,3}|0)[\d\s().-]{8,16}\d(?![\p{L}\p{N}])/gu;
const BARE_CARD = /(?<![\p{L}\p{N}:-])[EH]\d{2}(?![\p{L}\p{N}:-])/gu;
const WRONG_WHOLE = /^\s*(?:in|out\s+of|of|\/|de\s+cada|sur|von|su|em\s+cada|na)\s*(?:every\s+)?(?!100(?!\d)|a\s+hundred|one\s+hundred|cien|cent|hundert|cento|cem|sto)(?:\d+|ten|twenty|five|diez|dix|zehn|dieci|dez|dziesięć)(?![\p{L}\p{N}])/iu;

/**
 * Takes away what a model adds around its words: hidden reasoning, tags, marks of markdown.
 */
export function plainText(text) {
  return String(text ?? "")
    .replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, "")
    .replace(/<\/?[a-z!][^<>]*>/gi, "")
    .replace(/!?\[([^\]\n]+)\]\((?:https?:|mailto:|www\.|\/|#)[^)\s]*\)/gi, (whole, label) => (readReference(label) ? `[${label}]` : label))
    .replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, "$2")
    .replace(/^\s{0,3}(?:#{1,6}|[-*•])\s+/gm, "")
    .trim();
}

// Chinese has no space after a full stop.
const SENTENCE_END = /[.!?…।۔]["'”’»)\]]*(?=\s)|[。！？]["'”’»」』)\]]*(?=[^"'”’»」』)\]])|\n/gu;

/** The part of a text still being written that ends with a finished sentence. */
export function completeSentences(text) {
  const ends = [...text.matchAll(SENTENCE_END)];
  const last = ends.at(-1);
  return last ? text.slice(0, last.index + last[0].length) : "";
}

const has = (refs, ref) => {
  if (!refs) return false;
  if (refs instanceof Map || refs instanceof Set) return refs.has(ref);
  if (Array.isArray(refs)) return refs.some((item) => (item?.ref ?? item) === ref);
  return Object.hasOwn(refs, ref);
};
const valueFor = (numbers, ref) => (numbers instanceof Map ? numbers.get(ref) : numbers?.[ref]);

const digitsOf = (text) => text.replace(/\D/g, "");
const madeUp = (text) => [...findStatistics(text), ...findStories(text)];

// What the visitor may read back because they wrote it first.
function visitorsOwn(visitorText) {
  const text = String(visitorText ?? "");
  const keys = new Set(madeUp(text).map((item) => item.key));
  const digits = digitsOf(text);
  return { said: (key) => keys.has(key), link: (link) => text.includes(link), phone: (phone) => digits.includes(digitsOf(phone)) };
}

const TO_THE_START = /[^.!?…。！？\n]*$/u;
const TO_THE_END = /^[^.!?…。！？\n]*/u;
const SAYS_WHOSE = new RegExp(`(?<![\\p{L}\\p{N}])(?:${THEY_SAID.join("|")})`, "u");

// "95% of women can kneel" is no fact because the visitor wrote it. Their number may only
// stand as theirs: in quotation marks, or in a sentence that says who said it.
function isGivenAsTheirs(text, { start, end }) {
  if (quotesIn(text).some((quote) => quote.start < start && end < quote.end)) return true;
  return SAYS_WHOSE.test(fold(TO_THE_START.exec(text.slice(0, start))[0] + text.slice(start, end) + TO_THE_END.exec(text.slice(end))[0]).text);
}

function strikes(text, own) {
  const found = madeUp(text).filter((item) => !own.said(item.key) || !isGivenAsTheirs(text, item));
  for (const match of text.matchAll(LINK)) if (!own.link(match[0])) found.push({ start: match.index, end: match.index + match[0].length, kind: "link" });
  for (const match of text.matchAll(PHONE)) if (!own.phone(match[0])) found.push({ start: match.index, end: match.index + match[0].length, kind: "phone" });
  return found.sort((one, other) => one.start - other.start);
}

/**
 * Turns a model's text into parts the page can show.
 *
 * data.numbers      what the page counted: { "count:knee-kneel": 14 } or a Map. A hospital's own
 *                   figure may be in it too: { "RRF:knee-kneel": 81 }
 * data.cards        the references the page can show: an array, a Set, a Map or an object
 * data.visitorText  everything the visitor typed; a statistic of theirs may be repeated as theirs
 * data.names        what else may stand in quotation marks, such as the titles of cards
 *
 * Returns [{type:"text",text}, {type:"number",ref,value}, {type:"card",ref},
 *          {type:"unknown",ref}, {type:"struck",text,why}].
 */
export function guard(text, { numbers = {}, cards = [], visitorText = "", names = [] } = {}) {
  const own = visitorsOwn(visitorText);
  const parts = [];
  const addText = (piece) => {
    if (!piece) return;
    const last = parts.at(-1);
    if (last?.type === "text") last.text += piece;
    else parts.push({ type: "text", text: piece });
  };
  const addReference = ({ kind, ref }) => {
    const value = kind === "card" ? undefined : valueFor(numbers, ref);
    if (value !== undefined && value !== null) parts.push({ type: "number", ref, value });
    else if (kind !== "number" && has(cards, ref)) parts.push({ type: "card", ref });
    else parts.push({ type: "unknown", ref });
  };
  // Cards are sometimes named without brackets. An unknown one is left as the text it is.
  const addWords = (piece) => {
    let from = 0;
    for (const match of piece.matchAll(BARE_CARD)) {
      if (!has(cards, match[0])) continue;
      addText(piece.slice(from, match.index));
      parts.push({ type: "card", ref: match[0] });
      from = match.index + match[0].length;
    }
    addText(piece.slice(from));
  };

  for (const piece of splitReferences(settleQuotes(plainText(text), { visitorText, names }))) {
    if (piece.refs) {
      piece.refs.forEach(addReference);
      continue;
    }
    if (piece.odd !== undefined) {
      parts.push({ type: "unknown", ref: piece.odd });
      continue;
    }
    let rest = piece.text;
    // The page's numbers are out of a hundred. "[count:...] in 10" would turn one into nonsense.
    const wrongWhole = parts.at(-1)?.type === "number" && !parts.at(-1).ref.startsWith("people:") && WRONG_WHOLE.exec(rest);
    if (wrongWhole) {
      parts.push({ type: "struck", text: wrongWhole[0], why: WHY.share });
      rest = rest.slice(wrongWhole[0].length);
    }
    let from = 0;
    for (const { start, end, kind } of strikes(rest, own)) {
      if (start < from) continue;
      addWords(rest.slice(from, start));
      parts.push({ type: "struck", text: rest.slice(start, end), why: WHY[kind] });
      from = end;
    }
    addWords(rest.slice(from));
  }
  return parts;
}
