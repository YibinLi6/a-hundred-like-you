// Finds the phrases of one language in what somebody typed. It knows when a phrase is denied,
// asked about, or long past. phrases.js says how the phrases are written.
//
// An everyday phrase takes away its own words, and never the rest of a message: "I've had a bad knee for years,
// and today I'm out of breath" is about today. So what takes a sign away has to stand in the same clause.
//
// Some lines have a job of their own: honest ("to be honest" goes before anything is read, for "getting up to be
// honest" is no getting up to do something), idioms (it means something else altogether), quiet (it only sounds like a sign), no, noAfter, turn (a new thought starts), goesOn (those of them that explain
// what stands before), instead (behind a comma: what somebody has, after what they haven't), never and likeThis ("I've never
// had chest pain like this": they have it now), past, lately, asks, asksAfter, howTo and maybe (it is a question or a fear), others (a question
// about how others got on, or how it will be: "how many can", "will I ever") and mine (an operation that somebody has had).
//
// A strict reading leaves nearly all of that out. "How do I stop this chest pain?" is a question, and
// "my chest hurts when I breathe, I had surgery last month" names a month, and both need help now. So
// there a phrase counts unless somebody plainly says no ("no chest pain", with nothing but the small
// words of the line `between` in between), or tells an old story about somebody else.

import { HAN, inClauses, Line, plain, Said } from "../phrases.js";

const SENTENCE = /(?<=[.!?…])\s+|(?<=[。！？])|\n+/u;
const DENIED_WITHIN = 3; // words between "no" and what it is about. In Chinese it stands right before
const DOUBTED_WITHIN = 4;
const DATED_WITHIN = 4; // words between an operation and its date
const OPENING = 4; // words, at most, before an operation that a question begins with: "Six months after a new hip, how many …"
const DATE = 4; // words, at most, in a clause that says only when: "about three years ago, …"

/** The sentences of a text, as they were typed. */
export const sentencesIn = (text) => String(text ?? "").split(SENTENCE).filter((sentence) => plain(sentence));

const made = new WeakMap(); // the lines of a language, made when they are first needed

// A line by its name, or null when the language has none. With an index, only that one of a line that is a list.
function lineOf(words, name, index = "") {
  if (!made.has(words)) made.set(words, new Map());
  const lines = made.get(words), key = `${name} ${index}`;
  if (!lines.has(key)) {
    const phrases = index === "" ? words[name] : words[name][index];
    lines.set(key, phrases?.length ? new Line(phrases, words) : null);
  }
  return lines.get(key);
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

/** A sentence as it is read, for whoever reads the same one more than once. */
export const inSaid = (sentence) => new Said(inClauses(sentence));

const wordsIn = (text) => (HAN.test(text) ? text.length / 2 : text.split(" ").filter((word) => word && word !== "/").length);

export class Reading {
  #words;
  #isStrict;
  #said; // the text, taken apart for the lines that it is compared with
  #commas; // where the clauses end
  #asked; // where it asks about others
  #found = new Map(); // line > where it stands in the whole text. Many signs ask for the same lines

  /**
   * sentences: one, or two that follow each other. words: from one of the language files. folded: what gives a sentence
   * as a Said of inClauses(), for whoever reads the same one more than once.
   */
  constructor(sentences, words, { isStrict = false, folded = inSaid } = {}) {
    this.#words = words;
    this.#isStrict = isStrict;
    // A fear among the idioms ("afraid of a stroke") stays for an ordinary reading: the line asks knows what it means.
    const isAsked = (phrase) => !isStrict && this.#has("asks", phrase);
    const without = (said, line) => {
      const pattern = lineOf(words, line)?.for(said), text = pattern && said.text.replace(pattern, (phrase, ...rest) => (isAsked(phrase) ? phrase : gapsOf(phrase, rest)));
      return pattern && text !== said.text ? new Said(text) : said;
    };
    const all = sentences.map((sentence) => this.#plainly(folded(sentence)));
    this.#said = (isStrict ? ["idioms"] : ["idioms", "quiet"]).reduce(without, all.length === 1 ? all[0] : new Said(all.map(({ text }) => text).join(" . ")));
    this.text = this.#said.text;
  }

  // A sentence without "to tell you the truth" and the like, and without the commas around it.
  #plainly(said) {
    const honest = lineOf(this.#words, "honest")?.for(said), sentence = said.text;
    return honest && sentence.search(honest) >= 0 ? new Said(sentence.replace(honest, "").split("/").map((clause) => clause.trim().replace(/ +/g, " ")).filter(Boolean).join(" / ")) : said;
  }

  // Where the phrases of a line stand: [{ from, to, gaps }], in the whole text unless another one is given.
  #find(line, text, index) {
    if (text !== undefined) return this.#findIn(text, line, index);
    if (!this.#found.has(line)) this.#found.set(line, this.#findIn(this.#said, line));
    return this.#found.get(line);
  }

  #findIn(said, line, index) {
    const pattern = lineOf(this.#words, line, index)?.for(said), places = [], text = said.text ?? said;
    if (!pattern) return places;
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

  /** Whether a text ends with a phrase of a line. */
  endsWith(line) {
    return this.#find(line).some(({ to }) => to === this.text.length);
  }

  /**
   * Whether a line with an operation is there, and not only in a question about how others got on. sign: the line of what
   * is wrong. Where it follows in the same sentence, the operation is somebody's own: "How many get this, she can't stand
   * after a new hip", "Hello people, after the operation I can't walk".
   */
  hasHappened(line, sign) {
    return this.#find(line).some((place) => this.#isMine(place) || !this.#isAskedAbout(place, sign));
  }

  // "my operation", "ten days ago"
  #isMine({ from, to }) {
    return this.#find("mine").some((own) => own.from < to && own.to > from);
  }

  // "how many can do it after a new hip", and "after a new hip, how many can do it"
  #isAskedAbout({ from, to }, sign) {
    const [start, end] = this.#sentence(from, to), [near, far] = this.#clause(from, to, start, end), [, next] = this.#clause(from, Math.min(far + 1, end), start, end);
    const others = this.#questions, isWrongIn = (first, last) => this.#find(sign).some((place) => place.from >= first && place.to <= last);
    return others.some((asked) => asked.from >= near && asked.from < from && !isWrongIn(asked.to, end))
      || (wordsIn(this.text.slice(near, from)) <= OPENING && others.some((asked) => asked.from >= to && asked.from < next) && !isWrongIn(start, end));
  }

  // Where it asks about others. "It doesn't get better after the operation" asks nothing.
  get #questions() {
    if (!this.#asked) {
      const no = new Set(this.#find("no").map(({ to }) => to));
      this.#asked = this.#find("others").filter(({ from }) => !no.has(from) && !no.has(from - 1)); // with a space, or in Chinese without one
    }
    return this.#asked;
  }

  #sentence(from, to) {
    const start = this.text.lastIndexOf(" . ", from), end = this.text.indexOf(" . ", to);
    return [start < 0 ? 0 : start + 3, end < 0 ? this.text.length : end];
  }

  /**
   * Whether a phrase of a line is all there is, but for fillers around it, openings before it and small talk up to a comma:
   * "Great, by the way, what now?" Else a comma makes no difference: "OK, thanks". But when all of it is small talk, only
   * fillers count: "Dziękuję, to pomaga" thanks for something that helps, and "To pomaga?" asks whether it does.
   */
  isAll(line) {
    const phrases = lineOf(this.#words, line), space = phrases?.inSigns ? "" : " ", clauses = this.text.split(" / "), text = clauses.join(space);
    if (!phrases?.sourceFor(text)) return false;
    if (this.isSmallTalk) return this.#isAfter(["fillers"], phrases, text);
    const first = clauses.findIndex((one) => !this.#isTalk(one));
    return clauses.slice(0, first + 1).some((_, i) => this.#isAfter(["fillers", "openings"], phrases, clauses.slice(i).join(space)));
  }

  // Whether a phrase is all there is in a text behind some phrases of these lines, but for fillers.
  #isAfter(lines, phrases, text) {
    const whole = phrases.sourceFor(text), filler = lineOf(this.#words, "fillers")?.sourceFor(text), space = phrases.inSigns ? "" : " ";
    if (!whole) return false;
    const rest = new RegExp(`(?:${whole})${filler ? `(?:${space}(?:${filler}))*?` : ""}$`, "uy");
    for (rest.lastIndex of this.#endsOf(lines, text)) if (rest.test(text)) return true;
    return false;
  }

  /** Whether all of it is small talk, which asks and tells nothing: "Great, thanks. Can I ask something else?" */
  get isSmallTalk() {
    return this.#isTalk(this.text.replaceAll(" / ", HAN.test(this.text) ? "" : " "));
  }

  #isTalk(text) {
    return text !== "" && this.#endsOf(["fillers", "openings", "smallTalk"], text).has(text.length);
  }

  // How far a text goes with nothing but phrases of these lines, one after the other: 0, and where each of them ends. One
  // pattern for all of it would try every way to put "hi all hi all hi all" together, and that takes forever.
  #endsOf(lines, text) {
    const space = HAN.test(text) ? "" : "(?: |$)", ends = new Set([0]);
    const phrases = lines.flatMap((line) => lineOf(this.#words, line)?.sourcesFor(text) ?? []).map((source) => new RegExp(`(?:${source})${space}`, "uy"));
    for (const end of ends) for (const phrase of phrases) {
      phrase.lastIndex = end;
      if (phrase.test(text)) ends.add(phrase.lastIndex);
    }
    return ends;
  }

  /**
   * Whether a line is there and meant. With `doubt`, "what if", "could" and "how do I prevent" before it make
   * it a question. A strict reading knows no such doubt.
   *
   * besides: lines that take the meaning away, but only in the same clause. "My knee has been bad for years, and now I'm
   * out of breath" is not about being out of breath for years. "Out of breath when I climb the stairs" is one clause.
   * ahead: the same, but only for what comes after them. In "diabetes, no asthma, cancer" the diabetes stays.
   * over: lines that take it away from anywhere behind it. "It was swollen. That has settled." Not "The wound has settled.
   * Now it is swollen."
   * isDated: a year next to an operation is the one of the operation: "my new knee from 2019 is hot".
   * elsewhere: lines with other parts of the body: "I have a new hip. A wasp got my hand, and it is swollen"
   */
  says(line, { doubt = false, isDated = false, besides = [], ahead = [], over = [], elsewhere = [] } = {}) {
    return this.#find(line).some((place) => (this.#isStrict ? this.#isMeantStrictly(place) : this.#isMeant(place, doubt, isDated)) && !this.#hasBeside(besides, place) && !this.#hasBeside(ahead, place, { isAhead: true })
      && !over.some((one) => this.#find(one).some(({ from }) => from >= place.from)) && !elsewhere.some((one) => this.#isElsewhere(place, one)));
  }

  // Whether something is about another part of the body than the joint: about the one that was named last, unless the joint
  // stands in the same clause.
  #isElsewhere({ from, to }, line) {
    const [first, last] = this.#clause(from, to, ...this.#thought(from, to)), isInClause = (place) => place.from < last && place.to > first;
    const others = this.#find(line), joints = this.#find("joint"), latest = (places) => Math.max(-1, ...places.map((place) => place.from).filter((at) => at < to));
    return others.length > 0 && !joints.some(isInClause) && (others.some(isInClause) || latest(others) > latest(joints));
  }

  #hasBeside(lines, { from, to }, { isAhead = false } = {}) {
    if (!lines.length) return false;
    const [first, last] = this.#clause(from, to, ...this.#thought(from, to, { goesOn: true }));
    return lines.some((line) => this.#find(line).some((place) => place.from < last && place.to > first && !(isAhead && place.from > from)));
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

  #isMeant({ from, to, gaps }, doubt, isDated) {
    const [start, end] = this.#thought(from, to);
    const before = this.text.slice(start, from);
    const after = this.text.slice(to, end);
    const endsWith = (line, text, most) => this.#find(line, text).some((place) => wordsIn(text.slice(place.to)) <= most);
    const inGaps = (line) => gaps.some((gap) => this.#has(line, gap.trim()));
    const [near, far] = this.#clause(from, to, start, end), inClause = this.text.slice(near, from);
    const isInThought = (place) => place.from <= end && place.to > start && ((place.from <= far && place.to > near) || this.#isAlone(place)); // "when I was a girl" is a turn too
    const isDenied = endsWith("no", before.slice(before.lastIndexOf("/") + 1), HAN.test(before) ? 0 : DENIED_WITHIN) || this.#isRightBehind("noAfter", after) || inGaps("no");
    return !(isDenied && !this.#isNew(this.text.slice(start, end)))
      && !this.#isRightBehind("asksAfter", after)
      && !this.#find("past").some((place) => isInThought(place) && !(isDated && this.#isDateOfOperation(place)))
      && !this.#find("lately").some((place) => isInThought(place) && !this.#isDateOfOperation(place))
      && !this.#has("asks", inClause)
      && !(doubt && (endsWith("maybe", inClause, DOUBTED_WITHIN) || inGaps("maybe") || this.#has("howTo", inClause)))
      && !inGaps("asks");
  }

  #isMeantStrictly({ from, to, gaps }) {
    const [start, end] = this.#thought(from, to);
    const before = this.text.slice(start, from), after = this.text.slice(to, end), clause = this.text.slice(...this.#clause(from, to, start, end));
    const isDenied = this.#isDenied(before) || this.#isRightBehind("noAfter", after) || gaps.some((gap) => this.#endsInNo(gap.trim()));
    return !(isDenied && !this.#isNew(this.text.slice(start, end)))
      && !(this.#has("who", clause) && this.#has("longAgo", clause)); // "my father had chest pains in 1998"
  }

  // "I've never had chest pain like this" tells of one that is there.
  #isNew(thought) {
    return this.#has("never", thought) && this.#has("likeThis", thought);
  }

  /** "no chest pain", "I don't have any chest pain", "no fever or chest pain". Not "I don't know why my chest hurts". */
  #isDenied(before) {
    if (this.#endsInNo(before.slice(before.lastIndexOf("/") + 1))) return true;
    const or = this.#find("or", before).at(-1);
    if (!or || !this.#isSmall(before.slice(or.to))) return false;
    const list = before.slice(0, or.from), no = this.#find("no", list).at(-1);
    if (!no || this.#has("wonders", list.slice(no.from))) return false;
    const [, ...others] = list.slice(no.to).split(" / "); // what stands behind a comma may be there: "no fever, just sweating or chest pain"
    return !others.some((one) => this.#has("instead", one));
  }

  #endsInNo(text) {
    return this.#find("no", text).some((place) => this.#isSmall(text.slice(place.to)));
  }

  #isSmall(text) {
    const between = lineOf(this.#words, "between")?.for(text);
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
