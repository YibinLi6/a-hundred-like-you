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

import { fold, PLAIN } from "./quotes.js";
import { quick } from "./patterns.js";
import { remembering } from "./remember.js";

export { matchesOf, quick } from "./patterns.js"; // whoever compares texts with phrases needs these, too

export const HAN = /\p{Script=Han}/u;
// "l'opération" is two words, and many type "l operation". In "can't" it is one.
const ELISION = /(?<=\p{L})['’](?=[aeiouhyàâéèêëîôûœ])/giu;

// In a text that was read, "/" stands for a comma, "." for the end of a sentence, and "~" for a
// quiet phrase that was taken out.
const GAP = "((?:(?: /)? [^ /.~]+){0,5}?)(?: /)?";
const GAP_OF_SIGNS = "([^ /.~]{0,6}?)";
const BEFORE = "(?:[^ /.~]+ ){0,5}?";

const CLAUSE = /[,;:()、，；：]+|\s[-–—]+\s|[–—]/u;

const madeLater = new WeakSet();
/**
 * An object whose parts are made when somebody first asks for them: whenAsked({ name: () => part }). A text needs only
 * some of a language's patterns, and stepsOf() can make them ahead, one at a time.
 */
export function whenAsked(parts) {
  const all = {};
  for (const [name, make] of Object.entries(parts)) {
    Object.defineProperty(all, name, {
      enumerable: true,
      configurable: true,
      get() {
        const part = make();
        Object.defineProperty(all, name, { enumerable: true, value: part });
        return part;
      },
    });
  }
  madeLater.add(all);
  return all;
}

/** Makes all parts of such an object, and theirs, one with each step. */
export function* stepsOf(all) {
  for (const name of Object.keys(all)) {
    const part = all[name];
    yield;
    if (madeLater.has(part)) yield* stepsOf(part);
  }
}

const LONG = new Set(); // patterns that nobody has needed yet
/** Marks a pattern that takes a slow phone a while to make, so that whoever has time can make it before it is needed. */
export const long = (pattern) => {
  LONG.add(pattern);
  return pattern;
};
/** Makes one of them. False when there is none left. */
export function makeNext() {
  const [pattern] = LONG;
  if (pattern) quick(pattern);
  return LONG.delete(pattern);
}

/** A text as phrases are compared with it, and where each of its characters stood: { text, at }. */
export const readAs = remembering(
  (text) => fold(text.replace(ELISION, " ")),
  () => PLAIN["們"],
); // traditional.js brings that sign, with the first Chinese words
export const plain = (text) => readAs(text).text;
/** A sentence as it is read when its commas count: "dont drive / call 999". */
export const inClauses = (sentence) => sentence.split(CLAUSE).map(plain).filter(Boolean).join(" / ");

// What plain() does, but a whole line at once, because that is slow for the thousands of words of a language. The signs
// of a phrase stay, and so do the names behind @ and …
const inPlainLetters = (words) =>
  words.toLowerCase().replace(/[ßłıøđæœ\p{Script=Han}]/gu, (letter) => PLAIN[letter] ?? letter);
const flat = (line) =>
  line
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[@…],?\w+|[^@…]+/gu, (part) => (/^[@…]/.test(part) ? part : inPlainLetters(part)));
const plainly = (word) => (/^[a-z0-9\p{Script=Han}]*$/u.test(word) ? inPlainLetters(word) : plain(word));

const textOf = (line) => [line].flat().join(" | ").trim();
const apart = (text) => text.split(/\s*[|\n]\s*/);
/** Whether the phrases of a line stand among Chinese ones, which have no spaces. A line may consist of nothing but other lines. */
const isInSigns = (text, words) => HAN.test(text) || HAN.test(words[text.match(/[@…],?(\w+)/)?.[1]]);

/** The source of a pattern for the phrases of a line. words are the other lines, for @ to point to. */
export function patternOf(line, words = {}, inSigns = isInSigns(textOf(line), words)) {
  const space = inSigns ? "" : " ";
  const whole = (one) => (inSigns && /^[a-z0-9]+$/.test(one) ? `(?<![a-z0-9])${one}(?![a-z0-9])` : one); // the "app" in "有什么app" is not the one in "happens"
  const word = (one) =>
    one === "~"
      ? one
      : one.startsWith("@")
        ? patternOf(words[one.slice(1)], words)
        : whole(one.split("*").map(plainly).join("[a-z0-9]*"));
  const patternFor = (tokens) =>
    tokens.reduce((made, token) => {
      if (token === "…") return made + (space ? GAP : GAP_OF_SIGNS);
      if (token.startsWith("…")) {
        const [, isOver, near] = token.match(/^…(,?)(\w+)$/),
          comma = isOver && `(?: /${space ? "" : " "})?`;
        return `${made}((?:${comma}${space}(?:${patternOf(words[near], words)})){0,5}?)${comma}`;
      }
      if (token === "_") return `${made}${made && space}[^ /.~]${space && "+"}`;
      return `${made}${made && space}(?:${token.split("/").map(word).join("|")})`;
    }, "");
  return apart(textOf(line))
    .map((phrase) => {
      const [head, ...tokens] = phrase.split(/\s+/);
      return space && head === "…" ? BEFORE + patternFor(tokens) : patternFor([head, ...tokens]);
    })
    .join("|");
}

/** All the words of some lines, for whoever only wants to know whether they have a word: "stairs", and "swim*" for all that begin like this. */
export const vocabularyOf = (lines) => new Set(flat(lines.map(textOf).join(" | ")).match(/[a-z0-9]+\*?/g));

const LONGEST = 30; // letters. No phrase asks for a longer beginning of a word
/** How much of a text stands in a vocabulary, from 0 to 1. */
export function shareIn(vocabulary, text) {
  const words = plain(text).split(" "),
    beginnings = (word) => Array.from(word.slice(0, LONGEST), (_, i) => `${word.slice(0, i + 1)}*`);
  return (
    words.filter((word) => vocabulary.has(word) || beginnings(word).some((one) => vocabulary.has(one))).length /
    words.length
  );
}

// The words that a phrase can't do without: [["when"], ["swim*", "pool"]] is "when", and one of the other two. The
// shortest list comes first.
function needsOf(phrase, inSigns) {
  const needed = (one) => {
    const [start, ...rest] = one.split("*"),
      [first] = plainly(start).split(" ");
    return first && (rest.length && !inSigns ? `${first}*` : first);
  };
  return phrase
    .split(/\s+/)
    .filter((token) => !/^[…_]|@|~/.test(token))
    .map((token) => token.split("/").map(needed))
    .filter((some) => some.every(Boolean))
    .sort((one, other) => one.length - other.length);
}
// Where a line keeps what needs a word: under its first three letters, or its first Chinese sign.
const keyOf = (need, inSigns) => (inSigns ? need.match(/./u)[0] : need.replace("*", "").slice(0, 3));
const keysOf = (words) => new Set([...words].flatMap((word) => [word.slice(0, 1), word.slice(0, 2), word.slice(0, 3)]));

/** A text that comes from plain() or inClauses(), taken apart once for all the lines that it is compared with. */
export class Said {
  #words;
  #keys;
  #signs;

  constructor(text) {
    this.text = text;
  }

  get words() {
    return (this.#words ??= new Set(this.text.split(" ")));
  }

  /** Where a line may keep a phrase that stands here: see keyOf(). */
  keys(inSigns) {
    return inSigns ? (this.#signs ??= new Set(this.text)) : (this.#keys ??= keysOf(this.words));
  }

  /** Whether it has what a phrase needs: "when", or "swim*" for any word that begins like this. */
  has(need, inSigns) {
    if (inSigns) return this.text.includes(need);
    if (!need.endsWith("*")) return this.words.has(need);
    const start = need.slice(0, -1);
    return this.text.startsWith(start) || this.text.includes(` ${start}`);
  }
}

const KEPT = 200,
  kept = new Map(); // texts > what was said. The same few are compared with one line after the other
function saidIn(text) {
  if (text instanceof Said) return text;
  if (!kept.has(text)) {
    if (kept.size === KEPT) kept.clear();
    kept.set(text, new Said(text));
  }
  return kept.get(text);
}

/**
 * A line that many texts are compared with. The pattern of a long line is long, and a slow phone needs a while to make
 * one. But hardly any of its phrases can stand in a short text, because their words aren't there, and that is quick to
 * find out. So this makes the pattern for each text out of the few that can.
 */
export class Line {
  #words;
  #inSigns;
  #phrases;
  #places = new Map(); // key > the places of the phrases that need a word with it, or another one in its stead
  #always = []; // the places of those that need no word at all
  #made = new Map(); // some of its phrases > the pattern for them

  constructor(line, words = {}) {
    const phrases = this.#open(flat(textOf(line)), words);
    this.#words = words;
    this.#inSigns = isInSigns(phrases.join(" | "), words);
    this.#phrases = phrases.map((phrase) => ({ phrase, needs: needsOf(phrase, this.#inSigns) }));
    this.#phrases.forEach(({ needs: [first] }, place) => {
      if (!first) this.#always.push(place);
      for (const key of new Set(first?.map((need) => keyOf(need, this.#inSigns)))) {
        if (this.#places.has(key)) this.#places.get(key).push(place);
        else this.#places.set(key, [place]);
      }
    });
  }

  // "@science" by itself is all the phrases of that line.
  #open(text, words) {
    return apart(text).flatMap((phrase) =>
      /^@\w+$/.test(phrase) ? this.#open(flat(textOf(words[phrase.slice(1)])), words) : [phrase],
    );
  }

  /** Whether its phrases stand among Chinese ones. */
  get inSigns() {
    return this.#inSigns;
  }

  // Those of its phrases that may stand in a text, as a line again.
  #some(text) {
    const said = saidIn(text),
      keys = said.keys(this.#inSigns),
      near = new Set(this.#always),
      [fewer, more] = keys.size < this.#places.size ? [keys, this.#places] : [this.#places, keys];
    for (const key of fewer.keys()) if (more.has(key)) this.#places.get(key).forEach((place) => near.add(place));
    if (!near.size) return "";
    const may = [...near].filter((place) =>
      this.#phrases[place].needs.every((any) => any.some((need) => said.has(need, this.#inSigns))),
    );
    return may
      .sort((one, other) => one - other)
      .map((place) => this.#phrases[place].phrase)
      .join(" | ");
  }

  /** The source of a pattern for a text that comes from plain() or inClauses(), or "" when no phrase can stand there. */
  sourceFor(text) {
    const some = this.#some(text);
    return some && patternOf(some, this.#words, this.#inSigns);
  }

  /**
   * The same, with a pattern of its own for each phrase that can stand there. The longest words come first, because no
   * space shows where a Chinese one ends.
   */
  sourcesFor(text) {
    const some = this.#some(text),
      longestFirst = (words) =>
        words
          .split("/")
          .sort((one, other) => other.length - one.length)
          .join("/");
    return some
      ? some
          .split(" | ")
          .map((phrase) => patternOf(phrase.split(/\s+/).map(longestFirst).join(" "), this.#words, this.#inSigns))
      : [];
  }

  /** A pattern that finds the phrases in such a text as whole words, or null. It may be a Said. */
  for(text) {
    const some = this.#some(text);
    if (!some) return null;
    if (!this.#made.has(some)) {
      const source = patternOf(some, this.#words, this.#inSigns);
      this.#made.set(some, quick(new RegExp(this.#inSigns ? source : `(?<= |^)(?:${source})(?= |$)`, "gu")));
    }
    const pattern = this.#made.get(some);
    pattern.lastIndex = 0;
    return pattern;
  }
}
