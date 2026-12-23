// Finds the phrases of one language in what somebody typed. It knows when a phrase is denied,
// asked about, or long past.
//
// The phrases are written the way people type them, so that a speaker of the language can check
// them. Capitals, accents and apostrophes make no difference.
//
//   a | b     the one phrase or the other. A new line does the same
//   a/b       the one word or the other. Each is a single word: "not well/right" is two phrases
//   lip*      any word that begins like this
//   …         up to five words in between, or six Chinese characters
//   @cant     the phrases of the line that is called cant
//
// Some lines have a job of their own: quiet (it only sounds like a sign), no, noAfter, turn (a
// new thought starts), past, asks and maybe (it is a question or a fear).

import { fold } from "../quotes.js";

const SENTENCE = /(?<=[.!?…])\s+|(?<=[。！？])|\n+/u;
const CLAUSE = /[,;:()、，；：]+|\s[-–—]+\s|[–—]/u;
const DENIED_WITHIN = 3; // words between "no" and what it is about. In Chinese it stands right before
const DOUBTED_WITHIN = 4;
const HAN = /\p{Script=Han}/u;
// "l'opération" is two words, and many type "l operation". In "can't" it is one.
const ELISION = /(?<=\p{L})['’](?=[aeiouhyàâéèêëîôûœ])/giu;

// In a text that was read, "/" stands for a comma, "." for the end of a sentence, and "~" for a
// quiet phrase that was taken out.
const GAP = "((?:(?: /)? [^ /.~]+){0,5}?)(?: /)?";
const GAP_OF_SIGNS = "([^ /.~]{0,6}?)";

/** The sentences of a text, as they were typed. */
export const sentencesIn = (text) => String(text ?? "").split(SENTENCE).filter((sentence) => fold(sentence).text);

const plain = (text) => fold(text.replace(ELISION, " ")).text;
const readable = (sentence) => sentence.split(CLAUSE).map(plain).filter(Boolean).join(" / ");

function patternOf(phrases, words) {
  const space = HAN.test(phrases) ? "" : " ";
  const word = (one) => (one.startsWith("@") ? patternOf(words[one.slice(1)], words) : one.split("*").map(plain).join("[a-z0-9]*"));
  return phrases.trim().split(/\s*[|\n]\s*/).map((phrase) => phrase.split(/\s+/).reduce((made, token) => {
    if (token === "…") return made + (space ? GAP : GAP_OF_SIGNS);
    return `${made}${made && space}(?:${token.split("/").map(word).join("|")})`;
  }, "")).join("|");
}

const made = new WeakMap(); // the patterns of a language, made when they are first needed

function phrasesOf(words, line) {
  if (!words[line]) return null;
  if (!made.has(words)) made.set(words, new Map());
  const patterns = made.get(words);
  if (!patterns.has(line)) {
    const source = patternOf(words[line], words);
    patterns.set(line, new RegExp(HAN.test(source) ? source : `(?<=^| )(?:${source})(?= |$)`, "gu"));
  }
  return patterns.get(line);
}

const wordsIn = (text) => (HAN.test(text) ? text.length / 2 : text.split(" ").filter((word) => word && word !== "/").length);

export class Reading {
  #words;

  /** sentences: one, or two that follow each other. words: from one of the language files. */
  constructor(sentences, words) {
    this.#words = words;
    const quiet = phrasesOf(words, "quiet");
    const text = sentences.map(readable).join(" . ");
    this.text = quiet ? text.replace(quiet, "~") : text;
  }

  // Where the phrases of a line stand in a text: [{ from, to, gaps }].
  #find(line, text = this.text) {
    const pattern = phrasesOf(this.#words, line);
    const places = [];
    if (!pattern) return places;
    pattern.lastIndex = 0;
    for (let match; (match = pattern.exec(text)); pattern.lastIndex = match.index + 1) {
      places.push({ from: match.index, to: match.index + match[0].length, gaps: match.slice(1).filter(Boolean) });
    }
    return places;
  }

  /** Whether a line is there at all, also when it is denied. */
  mentions(line) {
    return this.#find(line).length > 0;
  }

  /** Whether a line is there and meant. With `doubt`, "what if" and "could" before it count as a question. */
  says(line, { doubt = false } = {}) {
    return this.#find(line).some((place) => this.#isMeant(place, doubt));
  }

  #isMeant({ from, to, gaps }, doubt) {
    const [start, end] = this.#thought(from, to);
    const before = this.text.slice(start, from);
    const after = this.text.slice(to, end);
    const has = (line, text) => this.#find(line, text).length > 0;
    const endsWith = (line, text, most) => this.#find(line, text).some((place) => wordsIn(text.slice(place.to)) <= most);
    const inGaps = (line) => gaps.some((gap) => has(line, gap.trim()));
    return !endsWith("no", before.slice(before.lastIndexOf("/") + 1), HAN.test(before) ? 0 : DENIED_WITHIN)
      && !this.#find("noAfter", after).some((place) => wordsIn(after.slice(0, place.from)) === 0)
      && !this.#find("past").some((place) => place.from <= end && place.to > start) // "when I was a girl" is a turn too
      && !has("asks", before)
      && !(doubt && (endsWith("maybe", before, DOUBTED_WITHIN) || inGaps("maybe")))
      && !inGaps("no") && !inGaps("asks");
  }

  // The thought a phrase belongs to: from the last "but" or "and" before it to the next one.
  #thought(from, to) {
    const turns = [...this.#find("turn"), ...[...this.text.matchAll(/ \. /g)].map((match) => ({ from: match.index, to: match.index + match[0].length }))];
    const start = Math.max(0, ...turns.filter((turn) => turn.to <= from).map((turn) => turn.to));
    return [start, Math.min(this.text.length, ...turns.filter((turn) => turn.from >= to).map((turn) => turn.from))];
  }
}
