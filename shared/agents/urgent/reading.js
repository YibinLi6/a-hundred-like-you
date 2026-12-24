// Finds the phrases of one language in what somebody typed. It knows when a phrase is denied,
// asked about, or long past. phrases.js says how the phrases are written.
//
// An everyday phrase takes away its own words, and never the rest of a message: "I've had a bad knee for years,
// and today I'm out of breath" is about today. So what takes a sign away has to stand in the same clause.
//
// Some lines have a job of their own: honest ("to be honest" goes before anything is read, for "getting up to be
// honest" is no getting up to do something), idioms (it means something else altogether), quiet (it only sounds like a sign), no, noAfter, turn (a new thought starts), goesOn (those of them that explain
// what stands before), past, lately, asks, asksAfter, howTo and maybe (it is a question or a fear).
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
const DATE = 4; // words, at most, in a clause that says only when: "about three years ago, …"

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

// What is left of an everyday phrase: the words that stood in its gaps. "I saw him fall and there was blood" is not
// all about the sight of blood. rest: what String.replace gives behind the match, the gaps first.
function gapsOf(phrase, rest) {
  const space = HAN.test(phrase) ? "" : " ";
  let left = phrase, made = "~";
  for (const gap of rest.slice(0, rest.findIndex((one) => typeof one === "number"))) {
    if (!gap) continue;
    left = left.slice(left.indexOf(gap) + gap.length);
    made += `${gap}${left.startsWith(" /") ? " /" : ""}${space}~`;
  }
  return made;
}

const wordsIn = (text) => (HAN.test(text) ? text.length / 2 : text.split(" ").filter((word) => word && word !== "/").length);

export class Reading {
  #words;
  #isStrict;
  #commas; // where the clauses end
  #found = new Map(); // line > where it stands in the whole text. Many signs ask for the same lines

  /** sentences: one, or two that follow each other. words: from one of the language files. */
  constructor(sentences, words, { isStrict = false } = {}) {
    this.#words = words;
    this.#isStrict = isStrict;
    // A fear among the idioms ("afraid of a stroke") stays for an ordinary reading: the line asks knows what it means.
    const isAsked = (phrase) => !isStrict && this.#has("asks", phrase);
    const without = (text, line) => (phrasesOf(words, line) ? text.replace(phrasesOf(words, line), (phrase, ...rest) => (isAsked(phrase) ? phrase : gapsOf(phrase, rest))) : text);
    this.text = (isStrict ? ["idioms"] : ["idioms", "quiet"]).reduce(without, sentences.map((sentence) => this.#plainly(inClauses(sentence))).join(" . "));
  }

  // A sentence without "to tell you the truth" and the like, and without the commas around it.
  #plainly(sentence) {
    const honest = phrasesOf(this.#words, "honest");
    return honest && sentence.search(honest) >= 0 ? sentence.replace(honest, "").split("/").map((clause) => clause.trim().replace(/ +/g, " ")).filter(Boolean).join(" / ") : sentence;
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
   *
   * besides: lines that take the meaning away, but only in the same clause. "My knee has been bad for years, and now I'm
   * out of breath" is not about being out of breath for years. "Out of breath when I climb the stairs" is one clause.
   */
  says(line, { doubt = false, besides = [] } = {}) {
    return this.#find(line).some((place) => (this.#isStrict ? this.#isMeantStrictly(place) : this.#isMeant(place, doubt)) && !this.#hasBeside(besides, place));
  }

  #hasBeside(lines, { from, to }) {
    if (!lines.length) return false;
    const [first, last] = this.#clause(from, to, ...this.#thought(from, to, { goesOn: true }));
    return lines.some((line) => this.#find(line).some((place) => place.from < last && place.to > first));
  }

  // The clause of a thought that a phrase stands in: from comma to comma. A comma before "dass" is none.
  #clause(from, to, start, end) {
    this.#commas ??= [...this.text.matchAll(/ \/ /g)].map(({ index }) => index).filter((at) => !this.#isRightBehind("goesOn", this.text.slice(at + 3)));
    return [Math.max(start, ...this.#commas.filter((at) => at < from)), Math.min(end, ...this.#commas.filter((at) => at >= to))];
  }

  // Whether a phrase has a clause nearly to itself: "years ago, I fainted at work". Not "she had a stroke in 2016, …".
  #isAlone({ from, to }) {
    const clause = this.text.slice(...this.#clause(from, to, 0, this.text.length)), length = wordsIn(clause);
    return !clause.includes("~") && length <= DATE && length - wordsIn(this.text.slice(from, to)) <= 1;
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
    const [near, far] = this.#clause(from, to, start, end), inClause = this.text.slice(near, from);
    const isInThought = (place) => place.from <= end && place.to > start && ((place.from <= far && place.to > near) || this.#isAlone(place)); // "when I was a girl" is a turn too
    return !endsWith("no", before.slice(before.lastIndexOf("/") + 1), HAN.test(before) ? 0 : DENIED_WITHIN)
      && !this.#isRightBehind("noAfter", after) && !this.#isRightBehind("asksAfter", after)
      && !this.#find("past").some(isInThought)
      && !this.#find("lately").some((place) => isInThought(place) && !this.#isDateOfOperation(place))
      && !this.#has("asks", inClause)
      && !(doubt && (endsWith("maybe", inClause, DOUBTED_WITHIN) || inGaps("maybe") || this.#has("howTo", inClause)))
      && !inGaps("no") && !inGaps("asks");
  }

  #isMeantStrictly({ from, to, gaps }) {
    const [start, end] = this.#thought(from, to);
    const before = this.text.slice(start, from), after = this.text.slice(to, end), clause = this.text.slice(...this.#clause(from, to, start, end));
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

  // The thought a phrase belongs to: from the last "but" or "and" before it to the next one. With goesOn, a "when"
  // or "because" after it doesn't end it.
  #thought(from, to, { goesOn = false } = {}) {
    const turns = [...this.#find("turn"), ...[...this.text.matchAll(/ \. /g)].map((match) => ({ from: match.index, to: match.index + match[0].length }))];
    const start = Math.max(0, ...turns.filter((turn) => turn.to <= from).map((turn) => turn.to));
    const isEnd = (turn) => turn.from >= to && !(goesOn && this.#has("goesOn", this.text.slice(turn.from, turn.to)));
    return [start, Math.min(this.text.length, ...turns.filter(isEnd).map((turn) => turn.from))];
  }
}
