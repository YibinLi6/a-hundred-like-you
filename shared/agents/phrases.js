// How this project writes down phrases of a language: the way people type them, so that a speaker
// of the language can check them. Capitals, accents and apostrophes make no difference.
//
//   a | b     the one phrase or the other. A new line does the same
//   a/b       the one word or the other. Each is a single word: "not well/right" is two phrases
//   lip*      any word that begins like this
//   …         up to five words in between, or six Chinese characters. At the start of a phrase that has to
//             be all there is, up to five words before it
//   …near     the same, but every one of them has to be a phrase of the line that is called near
//   …,near    the same, also over a comma
//   _         one more word, or one more Chinese character, whichever it is
//   @cant     the phrases of the line that is called cant
//   ~         where a quiet phrase stood, which is taken out before a text is read: "is the knee"
//
// A line can be a list, too, when it matters which of its phrases stands somewhere: ["january/jan", …].

import { fold } from "./quotes.js";

export const HAN = /\p{Script=Han}/u;
// "l'opération" is two words, and many type "l operation". In "can't" it is one.
const ELISION = /(?<=\p{L})['’](?=[aeiouhyàâéèêëîôûœ])/giu;

// In a text that was read, "/" stands for a comma, "." for the end of a sentence, and "~" for a
// quiet phrase that was taken out.
const GAP = "((?:(?: /)? [^ /.~]+){0,5}?)(?: /)?";
const GAP_OF_SIGNS = "([^ /.~]{0,6}?)";
const BEFORE = "(?:[^ /.~]+ ){0,5}?";

const CLAUSE = /[,;:()、，；：]+|\s[-–—]+\s|[–—]/u;

/** A text as phrases are compared with it, and where each of its characters stood: { text, at }. */
export const readAs = (text) => fold(text.replace(ELISION, " "));
export const plain = (text) => readAs(text).text;
/** A sentence as it is read when its commas count: "dont drive / call 999". */
export const inClauses = (sentence) => sentence.split(CLAUSE).map(plain).filter(Boolean).join(" / ");

/**
 * The last word of every phrase of a line, as a line. No phrase stands in a text that has none of them, and that is
 * much quicker to find out than with the whole pattern of a long line. Null when a phrase ends in a gap.
 */
export function lastWordsOf(line) {
  const last = [line].flat().join(" | ").trim().split(/\s*[|\n]\s*/).map((phrase) => phrase.split(/\s+/).at(-1));
  return last.some((token) => /^[…_]/.test(token)) ? null : [...new Set(last)].join(" | ");
}

/** The source of a pattern for the phrases of a line. words are the other lines, for @ to point to. */
export function patternOf(line, words = {}) {
  const phrases = [line].flat().join(" | ");
  const [, first] = phrases.match(/[@…],?(\w+)/) ?? []; // a line may consist of nothing but other lines
  const space = HAN.test(phrases) || HAN.test(words[first]) ? "" : " ";
  const word = (one) => (one === "~" ? one : one.startsWith("@") ? patternOf(words[one.slice(1)], words) : one.split("*").map(plain).join("[a-z0-9]*"));
  const patternFor = (tokens) => tokens.reduce((made, token) => {
    if (token === "…") return made + (space ? GAP : GAP_OF_SIGNS);
    if (token.startsWith("…")) {
      const [, isOver, near] = token.match(/^…(,?)(\w+)$/), comma = isOver && `(?: /${space ? "" : " "})?`;
      return `${made}(?:${comma}${space}(?:${patternOf(words[near], words)})){0,5}?${comma}`;
    }
    if (token === "_") return `${made}${made && space}[^ /.~]${space && "+"}`;
    return `${made}${made && space}(?:${token.split("/").map(word).join("|")})`;
  }, "");
  return phrases.trim().split(/\s*[|\n]\s*/).map((phrase) => {
    const [head, ...tokens] = phrase.split(/\s+/);
    return space && head === "…" ? BEFORE + patternFor(tokens) : patternFor([head, ...tokens]);
  }).join("|");
}
