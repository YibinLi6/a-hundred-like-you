// Finds the phrases of one language in what somebody typed. It knows when a phrase is denied,
// asked about, or long past. phrases.js says how the phrases are written.
//
// Some lines have a job of their own: quiet (it only sounds like a sign), no, noAfter, turn (a
// new thought starts), past, asks and maybe (it is a question or a fear).

import { HAN, inClauses, patternOf, plain } from "../phrases.js";

const SENTENCE = /(?<=[.!?…])\s+|(?<=[。！？])|\n+/u;
const DENIED_WITHIN = 3; // words between "no" and what it is about. In Chinese it stands right before
const DOUBTED_WITHIN = 4;

/** The sentences of a text, as they were typed. */
export const sentencesIn = (text) => String(text ?? "").split(SENTENCE).filter((sentence) => plain(sentence));

const made = new WeakMap(); // the patterns of a language, made when they are first needed

// With an index, only that one of a line that is a list.
function phrasesOf(words, line, index = "") {
  const phrases = index === "" ? words[line] : words[line][index];
  if (!phrases) return null;
  if (!made.has(words)) made.set(words, new Map());
  const patterns = made.get(words), key = `${line} ${index}`;
  if (!patterns.has(key)) {
    const source = patternOf(phrases, words);
    patterns.set(key, new RegExp(HAN.test(source) ? source : `(?<=^| )(?:${source})(?= |$)`, "gu"));
  }
  return patterns.get(key);
}

const isWithin = (one, other) => one !== other && other.from <= one.from && other.to >= one.to && other.to - other.from > one.to - one.from;

const wordsIn = (text) => (HAN.test(text) ? text.length / 2 : text.split(" ").filter((word) => word && word !== "/").length);

export class Reading {
  #words;

  /** sentences: one, or two that follow each other. words: from one of the language files. */
  constructor(sentences, words) {
    this.#words = words;
    const quiet = phrasesOf(words, "quiet");
    const text = sentences.map(inClauses).join(" . ");
    this.text = quiet ? text.replace(quiet, "~") : text;
  }

  // Where the phrases of a line stand in a text: [{ from, to, gaps }].
  #find(line, text = this.text, index) {
    const pattern = phrasesOf(this.#words, line, index);
    const places = [];
    if (!pattern) return places;
    pattern.lastIndex = 0;
    for (let match; (match = pattern.exec(text)); pattern.lastIndex = match.index + 1) {
      places.push({ from: match.index, to: match.index + match[0].length, gaps: match.slice(1).filter(Boolean) });
    }
    return places;
  }

  /**
   * Where the phrases of a line stand: [{ from, to, index }]. index is the place of a phrase in a line that is
   * a list. "十一月" is November and not January, so that a phrase inside a longer one doesn't count.
   */
  places(line) {
    const all = [this.#words[line] ?? []].flat().flatMap((_, index) => this.#find(line, this.text, Array.isArray(this.#words[line]) ? index : "").map(({ from, to }) => ({ from, to, index })));
    return all.filter((one) => !all.some((other) => isWithin(one, other))).sort((one, other) => one.from - other.from);
  }

  /** Whether a line is there at all, also when it is denied. */
  mentions(line) {
    return this.#find(line).length > 0;
  }

  /** Whether a phrase of a line is all there is, but for fillers. A comma makes no difference: "OK, thanks". */
  isAll(line) {
    const { [line]: phrases, fillers } = this.#words;
    if (!phrases) return false;
    const whole = patternOf(phrases, this.#words), space = HAN.test(whole) ? "" : " ", filler = fillers && `(?:${patternOf(fillers)})`;
    const [before, after] = filler ? [`(?:${filler}${space})*?`, `(?:${space}${filler})*?`] : ["", ""];
    return new RegExp(`^${before}(?:${whole})${after}$`, "u").test(this.text.replaceAll(" / ", space));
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
