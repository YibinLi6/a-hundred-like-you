// The page's sentences in the visitor's language. The English stands in the code, where it is used:
//
//   t`Yes, go on: ${size} short questions`        and a text from the catalogue: t(question.name)
//
// Every other language is one file with the same sentences. The gaps have numbers there: "Yes, go on: {1}
// short questions". A sentence only decides what it says when it is shown. So whatever keeps one has it
// in the language that the page speaks by then, and a page can turn from one language into another.

import { languageOf } from "../agents/language.js";

/** A language: `region` is how it writes numbers and lists, `sentences` has each one under the English. */
export const ENGLISH = { code: "en", region: "en-GB", sentences: {} };
let spoken = ENGLISH;

const GAP = /\{(\d+)\}/;

/** From now on every sentence is said in this language. Without one it is English again. */
export const speak = (language = ENGLISH) => {
  spoken = language;
};

/** The language the page speaks, with everything that its file has. */
export const spokenNow = () => spoken;

/**
 * For the words of others, as a lang attribute: which language they are in, when that is clear and the page speaks
 * another. A few words don't say it. `probably` is the code of the language that whoever wrote them writes in.
 */
export function langOf(text, probably = null) {
  const code = languageOf(text)?.code ?? probably;
  return code && code !== spoken.code ? code : null;
}

export class Sentence {
  /**
   * `say(language)` gives its pieces. Most have one, a string. What is more than text stands between
   * strings: an element, or words that a page does something with, as { text, ... }.
   */
  constructor(say) {
    this.say = say;
  }

  get pieces() {
    return this.say(spoken);
  }

  toString() {
    return textOf(this.pieces);
  }

  /** The same with its texts changed: change(text, i, language). The one with i = 0 is what it begins with. */
  changed(change) {
    const through = (pieces, language, before = 0) =>
      pieces.map((piece, i) => {
        if (typeof piece === "string") return change(piece, before + i, language);
        if (isEnglish(piece)) return { ...piece, pieces: through(piece.pieces, ENGLISH, before + i) };
        return isMarked(piece) ? { ...piece, text: change(piece.text, before + i, language) } : piece;
      });
    return new Sentence((language) => through(this.say(language), language));
  }

  /** The same with something made of every { text, ... } in it, such as a button: make(piece). */
  with(make) {
    return new Sentence((language) => this.say(language).map((piece) => (isMarked(piece) ? make(piece) : piece)));
  }
}

/**
 * A sentence of the page. In a gap can be a number, which every language writes in its own way, another
 * sentence, { text, ... } with one of these, or anything that stays as it is: a name, the visitor's own
 * words, an element.
 */
export function t(english, ...gaps) {
  const key = typeof english === "string" ? english : english.reduce((text, part, i) => `${text}{${i}}${part}`);
  return new Sentence((language) => {
    const words = wordsFor(key, gaps, language);
    if (words === undefined) return [{ lang: ENGLISH.code, pieces: t(key, ...gaps).say(ENGLISH) }];
    return joined(words.split(GAP).flatMap((part, i) => (i % 2 ? inGap(gaps[part - 1], language) : part)));
  });
}

/** Words that are in this language, whichever the page speaks, such as a card that nobody has translated. A screen reader has to know. */
export const inLanguage = (lang, text) => new Sentence(() => [{ lang, pieces: [String(text)] }]);

/** One of the page's sentences as it was written, in English, whichever language the page speaks. */
export const original = (sentence) => new Sentence(() => [{ lang: ENGLISH.code, pieces: sentence.say(ENGLISH) }]);
/** For whatever can say its sentences in both ways: this one is in the language of the page. */
export const asItIs = (sentence) => sentence;

/** The same, but all of it in English as soon as a part of it is: "One small trial, 60 people". */
export const whole = (sentence) =>
  new Sentence((language) => {
    const pieces = sentence.say(language);
    return pieces.some(isEnglish) ? [{ lang: ENGLISH.code, pieces: sentence.say(ENGLISH) }] : pieces;
  });

/** A text that can be one of the page's sentences, or somebody's own words, which stay as they are. */
export const ours = (text) =>
  new Sentence((language) => (Object.hasOwn(language.sentences, plain(text)) ? t(text).say(language) : [text]));

/** Whether an English text can be said in the language that the page speaks now. */
export const canSay = (text) => spoken === ENGLISH || Object.hasOwn(spoken.sentences, plain(text));

/** "one, two and three". The type "disjunction" makes it "one, two or three". */
export function list(items, type = "conjunction") {
  return new Sentence((language) => {
    const parts = new Intl.ListFormat(language.region, { type }).formatToParts(items.map((_, i) => String(i)));
    return joined(
      parts.flatMap(({ type: what, value }) => (what === "element" ? inGap(items[value], language) : value)),
    );
  });
}

/** A date or a time of day. `how` is what Intl.DateTimeFormat wants to know about it. */
export const moment = (date, how) => new Sentence(({ region }) => [new Intl.DateTimeFormat(region, how).format(date)]);

/** A number with so many digits behind the point: "1.50". */
export const decimal = (number, digits) =>
  new Sentence(({ region }) => [
    number.toLocaleString(region, { minimumFractionDigits: digits, maximumFractionDigits: digits }),
  ]);

/** What stands between two sentences. Languages that are written without spaces have "" for it, as `between`. */
export const SPACE = new Sentence(({ between = " " }) => [between]);

/** What stands between two parts of a line, which are elements. Between two texts it belongs into the sentence. */
export const COMMA = t(", ");

/** Sentences that stand one after the other. What is empty is left out. */
export const together = (...sentences) =>
  beside(...sentences.filter(Boolean).flatMap((one, i) => (i > 0 ? [SPACE, one] : one)));

/** Texts and sentences right beside each other, as one. */
export const beside = (...texts) => new Sentence((language) => joined(texts.flatMap((one) => inGap(one, language))));

/** With a capital first letter. */
export const capital = (sentence) =>
  sentence.changed((text, i, { region }) =>
    i === 0 ? text.charAt(0).toLocaleUpperCase(region) + text.slice(1) : text,
  );

/** The same with every text in it changed, whether it is one, a list or an object with some in it. A text is a string or a sentence. */
export function everyText(said, change) {
  if (typeof said === "string" || said instanceof Sentence) return change(said);
  if (Array.isArray(said)) return said.map((one) => everyText(one, change));
  return said && typeof said === "object"
    ? Object.fromEntries(Object.entries(said).map(([name, one]) => [name, everyText(one, change)]))
    : said;
}

/** The same as plain English text, for whoever isn't a visitor: an agent, another website, a test. */
export const inEnglish = (said) =>
  everyText(said, (text) => (text instanceof Sentence ? textOf(text.say(ENGLISH)) : text));

/** The English pieces of one sentence. */
export const piecesInEnglish = (sentence) => sentence.say(ENGLISH);

/** Where a line may not break is a matter of the English words. A file of sentences has nothing to do with it. */
const plain = (text) => text.replaceAll("\u00A0", " ");

/**
 * What a language has for an English sentence, or undefined. Where one sentence isn't enough, a file has
 * more of them: by the number that is in a gap, as { 100, other }, by its kind, as { one, other }, or by the
 * English in it.
 * A text without letters, such as "{1}: {2}", may do without.
 */
function wordsFor(english, gaps, language) {
  if (language === ENGLISH) return english;
  const words = language.sentences[plain(english)] ?? (/\p{L}/u.test(english) ? undefined : english);
  if (typeof words !== "object") return words;
  const names = gaps
    .map((gap) => gap?.text ?? gap)
    .flatMap((gap) =>
      typeof gap === "number" ? [String(gap), new Intl.PluralRules(language.region).select(gap)] : inEnglish(gap),
    );
  return words[names.find((name) => Object.hasOwn(words, name)) ?? "other"];
}

function inGap(gap, language) {
  if (gap instanceof Sentence) return gap.say(language);
  if (typeof gap === "number") return gap.toLocaleString(language.region);
  return isMarked(gap) ? { ...gap, text: textOf([inGap(gap.text, language)].flat()) } : gap;
}

/** Words with something known about them. A link has a text as well, but is an element. */
const isMarked = (piece) => piece?.text !== undefined && !piece.nodeType;
/** What stands in the middle of another language in English, because there is no line for it. */
const isEnglish = (piece) => piece?.pieces !== undefined;

const textOf = (pieces) =>
  pieces
    .map((piece) =>
      typeof piece === "string" ? piece : piece.pieces ? textOf(piece.pieces) : (piece.text ?? piece.textContent),
    )
    .join("");

/** Neighbouring strings put together, and what is in the same other language. */
function joined(pieces) {
  const all = [];
  for (const piece of pieces) {
    const last = all.at(-1);
    if (typeof piece === "string" && typeof last === "string") all.push(all.pop() + piece);
    else if (piece.pieces && last?.pieces && piece.lang === last.lang)
      all.push({ ...all.pop(), pieces: joined([...last.pieces, ...piece.pieces]) });
    else if (piece !== "") all.push(piece);
  }
  return all;
}
