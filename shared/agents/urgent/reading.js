// Finds the phrases of one language in what somebody typed. It knows when a phrase is denied,
// asked about, or long past. phrases.js says how the phrases are written.
//
// Some lines have a job of their own: idioms (it means something else altogether), quiet (it only
// sounds like a sign), no, noAfter, turn (a new thought starts), past, lately, asks, asksAfter, howTo
// and maybe (it is a question or a fear).
//
// A strict reading leaves nearly all of that out. "How do I stop this chest pain?" is a question, and
// "my chest hurts when I breathe, I had surgery last month" names a month, and both need help now. So
// there a phrase counts unless somebody plainly says no ("no chest pain", with nothing but the small
// words of the line `between` in between), or tells an old story about somebody else.

import { HAN, inClauses, lastWordsOf, patternOf, plain } from "../phrases.js";

const SENTENCE = /(?<=[.!?…])\s+|(?<=[。！？])|\n+/u;
const DENIED_WITHIN = 3; // words between "no" and what it is about. In Chinese it stands right before
const DOUBTED_WITHIN = 4;
const DATED_WITHIN = 4; // words between an operation and its date

/** The sentences of a text, as they were typed. */
export const sentencesIn = (text) => String(text ?? "").split(SENTENCE).filter((sentence) => plain(sentence));

const made = new WeakMap(); // the patterns of a language, made when they are first needed

// phrasesIn gives the phrases for a pattern, or null when there are none.
function patternFor(words, key, phrasesIn) {
  if (!made.has(words)) made.set(words, new Map());
  const patterns = made.get(words);
  if (!patterns.has(key)) {
    const phrases = phrasesIn(), source = phrases && patternOf(phrases, words);
    patterns.set(key, source ? new RegExp(HAN.test(source) ? source : `(?<=^| )(?:${source})(?= |$)`, "gu") : null);
  }
  return patterns.get(key);
}

// With an index, only that one of a line that is a list.
const phrasesOf = (words, line, index = "") => patternFor(words, `${line} ${index}`, () => (index === "" ? words[line] : words[line][index]));

// The gaps that allow only small words make the pattern of a line long, and it takes a while to make one. Most
// messages are about a knee and hold not one of the words that these phrases end in, so those are looked for first.
function mayStandIn(text, words, line) {
  const isLong = () => typeof words[line] === "string" && /…,?\w/.test(words[line]);
  const last = patternFor(words, `${line} ends`, () => (isLong() ? lastWordsOf(words[line]) : null));
  return !last || text.search(last) >= 0;
}

const isWithin = (one, other) => one !== other && other.from <= one.from && other.to >= one.to && other.to - other.from > one.to - one.from;

const wordsIn = (text) => (HAN.test(text) ? text.length / 2 : text.split(" ").filter((word) => word && word !== "/").length);

export class Reading {
  #words;
  #isStrict;
  #found = new Map(); // line > where it stands in the whole text. Many signs ask for the same lines

  /** sentences: one, or two that follow each other. words: from one of the language files. */
  constructor(sentences, words, { isStrict = false } = {}) {
    this.#words = words;
    this.#isStrict = isStrict;
    // A fear among the idioms ("afraid of a stroke") stays for an ordinary reading: the line asks knows what it means.
    const isAsked = (phrase) => !isStrict && this.#has("asks", phrase);
    const without = (text, line) => (phrasesOf(words, line) ? text.replace(phrasesOf(words, line), (phrase) => (isAsked(phrase) ? phrase : "~")) : text);
    this.text = (isStrict ? ["idioms"] : ["idioms", "quiet"]).reduce(without, sentences.map(inClauses).join(" . "));
  }

  // Where the phrases of a line stand: [{ from, to, gaps }], in the whole text unless another one is given.
  #find(line, text, index) {
    if (text !== undefined) return this.#findIn(text, line, index);
    if (!this.#found.has(line)) this.#found.set(line, this.#findIn(this.text, line));
    return this.#found.get(line);
  }

  #findIn(text, line, index) {
    if (!mayStandIn(text, this.#words, line)) return [];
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

  /**
   * Whether a line is there and meant. With `doubt`, "what if", "could" and "how do I prevent" before it make
   * it a question. A strict reading knows no such doubt.
   */
  says(line, { doubt = false } = {}) {
    return this.#find(line).some((place) => (this.#isStrict ? this.#isMeantStrictly(place) : this.#isMeant(place, doubt)));
  }

  #has(line, text) {
    return this.#find(line, text).length > 0;
  }

  #isMeant({ from, to, gaps }, doubt) {
    const [start, end] = this.#thought(from, to);
    const before = this.text.slice(start, from);
    const after = this.text.slice(to, end);
    const endsWith = (line, text, most) => this.#find(line, text).some((place) => wordsIn(text.slice(place.to)) <= most);
    const inGaps = (line) => gaps.some((gap) => this.#has(line, gap.trim()));
    const isInThought = (place) => place.from <= end && place.to > start; // "when I was a girl" is a turn too
    return !endsWith("no", before.slice(before.lastIndexOf("/") + 1), HAN.test(before) ? 0 : DENIED_WITHIN)
      && !this.#isRightBehind("noAfter", after) && !this.#isRightBehind("asksAfter", after)
      && !this.#find("past").some(isInThought)
      && !this.#find("lately").some((place) => isInThought(place) && !this.#isDateOfOperation(place))
      && !this.#has("asks", before)
      && !(doubt && (endsWith("maybe", before, DOUBTED_WITHIN) || inGaps("maybe") || this.#has("howTo", before)))
      && !inGaps("no") && !inGaps("asks");
  }

  #isMeantStrictly({ from, to, gaps }) {
    const [start, end] = this.#thought(from, to);
    const before = this.text.slice(start, from), after = this.text.slice(to, end);
    const comma = after.indexOf(" / ");
    const clause = this.text.slice(start + before.lastIndexOf("/") + 1, comma < 0 ? end : to + comma);
    return !this.#isDenied(before) && !this.#isRightBehind("noAfter", after) && !gaps.some((gap) => this.#endsInNo(gap.trim()))
      && !(this.#has("who", clause) && this.#has("longAgo", clause)); // "my father had chest pains in 1998"
  }

  /** "no chest pain", "I don't have any chest pain", "no fever or chest pain". Not "I don't know why my chest hurts". */
  #isDenied(before) {
    if (this.#endsInNo(before.slice(before.lastIndexOf("/") + 1))) return true;
    const or = this.#find("or", before).at(-1);
    if (!or || !this.#isSmall(before.slice(or.to))) return false;
    const list = before.slice(0, or.from), no = this.#find("no", list).at(-1);
    return Boolean(no) && !this.#has("wonders", list.slice(no.from));
  }

  #endsInNo(text) {
    return this.#find("no", text).some((place) => this.#isSmall(text.slice(place.to)));
  }

  #isSmall(text) {
    const between = phrasesOf(this.#words, "between");
    return !/[^\s/]/u.test(between ? text.replace(between, "") : text);
  }

  #isRightBehind(line, after) {
    return this.#find(line, after).some((place) => wordsIn(after.slice(0, place.from)) === 0);
  }

  // "I had surgery last month, now my calf is swollen": the month is the one of the operation.
  #isDateOfOperation({ from, to }) {
    const before = this.text.slice(this.text.slice(0, from).search(/[^/.]*$/), from), after = this.text.slice(to).match(/^[^/.]*/)[0];
    return this.#find("dated", before).some((place) => wordsIn(before.slice(place.to)) <= DATED_WITHIN)
      || this.#find("dated", after).some((place) => wordsIn(after.slice(0, place.from)) <= DATED_WITHIN);
  }

  // The thought a phrase belongs to: from the last "but" or "and" before it to the next one.
  #thought(from, to) {
    const turns = [...this.#find("turn"), ...[...this.text.matchAll(/ \. /g)].map((match) => ({ from: match.index, to: match.index + match[0].length }))];
    const start = Math.max(0, ...turns.filter((turn) => turn.to <= from).map((turn) => turn.to));
    return [start, Math.min(this.text.length, ...turns.filter((turn) => turn.from >= to).map((turn) => turn.from))];
  }
}
