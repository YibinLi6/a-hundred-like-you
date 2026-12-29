// A model's words without what it adds around them, before the guard reads them.

import { plainDigit } from "./numbers.js";
import { readReference } from "./references.js";

// Characters nobody sees. Some scripts need two of them between letters, but no number does, and neither do ours.
const UNSEEN =
  /[\u00ad\u034f\u200b\u2060-\u2064\ufeff]|(?<=[\p{N}\p{Script=Latin}\p{Script=Han}])[\u200c-\u200f\ufe00-\ufe0f\u20e3]+/gu;
// Letters of other alphabets that look like ours. In the middle of one of our words they only hide it from the guard.
const LOOKS_LIKE = new Map(
  [..."аеорсхуіјѕһԛԝοανρτυικχ"]
    .map((one, i) => [one, "aeopcxyijshqwoavptuikx"[i]])
    .concat([..."АВЕКМНОРСТХУІЈЅΑΒΕΖΗΙΚΜΝΟΡΤΥΧ"].map((one, i) => [one, "ABEKMHOPCTXYIJSABEZHIKMNOPTYX"[i]])),
);
const TWO_ALPHABETS = /(?<!\p{L})(?=\p{L}*\p{Script=Latin})(?=\p{L}*[\p{Script=Cyrillic}\p{Script=Greek}])\p{L}+/gu;
const inOurLetters = (word) => [...word].map((one) => LOOKS_LIKE.get(one) ?? one).join("");

const withoutMarks = (text) =>
  text
    .replace(UNSEEN, "")
    .replace(TWO_ALPHABETS, inOurLetters)
    .replace(/\p{Nd}/gu, plainDigit)
    .replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, "")
    .replace(/<\/?[a-z!][^<>]*>/gi, "")
    .replace(/!?\[([^\]\n]+)\]\((?:https?:|mailto:|www\.|\/|#)[^)\s]*\)/gi, (whole, label) =>
      readReference(label) ? `[${label}]` : label,
    )
    .replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, "$2")
    .replace(/^\s{0,3}(?:#{1,6}|[-*•])\s+/gm, "")
    .trim();

/**
 * Takes away what a model adds around its words: hidden reasoning, tags, marks of markdown, and what hides a word. One
 * mark can hide in another: "sto<a<b>>p" becomes "sto<a>p", and only then "stop". So it looks until nothing is left to take.
 */
export function plainText(text) {
  let plain = String(text ?? "");
  for (let before = null; plain !== before;) [before, plain] = [plain, withoutMarks(plain)];
  return plain;
}

// Chinese has no space after a full stop.
const SENTENCE_END = /[.!?…।۔]["'”’»)\]]*(?=\s)|[。！？]["'”’»」』)\]]*(?=[^"'”’»」』)\]])|\n/gu;

/** The part of a text still being written that ends with a finished sentence. */
export function completeSentences(text) {
  const ends = [...text.matchAll(SENTENCE_END)];
  const last = ends.at(-1);
  return last ? text.slice(0, last.index + last[0].length) : "";
}

// "38.5", "Dr. Smith", "e.g. in London".
const INNER_STOP =
  /(?<=\p{Nd})\.(?=\p{Nd})|(?<=(?<!\p{L})(?:dr|dra|mr|mrs|ms|prof|sr|sra|approx|aprox|vs|bzw|e\.?g|i\.?e))\.|(?<=(?<!\p{L})[ei])\.(?=[ge]\.)/giu;
/** A text whose full stops all end a sentence. Every sign stays where it was. */
export const withoutInnerStops = (text) =>
  text.replace(INNER_STOP, (stop, at) => (/\p{Nd}/u.test(text[at - 1]) ? "," : " "));
