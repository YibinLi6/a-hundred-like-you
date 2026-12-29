// How numbers are written, in digits and in words, and what they are worth.
//
// The patterns in statistics.js and numerals.js know digits only. A text is put into digits first:
// "ninety-five out of a hundred" becomes "95 out of 100". With all the words for numbers in each
// pattern, the browser would need two seconds for the first sentence.

import { quick } from "../agents/patterns.js";
import { ALSO_ARTICLES, NUMBER_WORDS, OF_PERCENT, TURKISH_PARTS, TURKISH_TEN } from "./number-words.js";

/** A long pattern that is made for the first text it has to read, because all at once hold up a slow phone: (text) => the pattern. */
export const whenNeeded = (source) => {
  let made = null;
  return (text) => (made ??= quick(new RegExp(source, "gu"), text));
};

/** The source of a pattern for any of these. Longest first, so that "out of every" wins over "out of". */
export const oneOf = (list) =>
  `(?:${[...list]
    .sort((a, b) => b.length - a.length)
    .map((word) => word.replace(/ /g, "\\s+"))
    .join("|")})`;

// Chinese, Japanese, Korean and Thai put no space around a number: "95人".
const NO_SPACES = String.raw`[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}]`;
export const START = String.raw`(?<!\p{N}|(?!${NO_SPACES})[\p{L}\p{M}])`;
export const END = String.raw`(?![\p{L}\p{M}\p{N}])`;
export const END_OF_DIGITS = String.raw`(?!\p{N}|(?!${NO_SPACES})[\p{L}\p{M}])`;
export const DIGITS = String.raw`(?:\p{Nd}{1,3}(?:[,.'’٬ \u00a0\u202f]\p{Nd}{3})+(?!\p{Nd})|\p{Nd}+)(?:[.,٫]\p{Nd}+)?`;
export const ARTICLE = oneOf(ALSO_ARTICLES);
export const NUMBER = `(?:${DIGITS}|${ARTICLE})`;
// "6 to 12", "6-12", "one or two". Turkish and Chinese need no "or".
export const TO =
  "(?:\\s*[-–—到至]\\s*|\\s+(?:to|till|until|a|à|bis|and|or|y|o|ou|oder|e|i|do|la|până la|ila|veya|lub|albo|sau)\\s+)";
export const RANGE = `(?:bir\\s+(?=2(?!\\p{Nd})))?${NUMBER}(?:${TO}${NUMBER})?`;
export const HAN = "[〇零一二三四五六七八九十百千两兩]|\\p{Nd}";
// A whole number in these signs. It is looked for from its first sign only: from every sign of a long
// row, the search would take many seconds.
export const HAN_NUMBER = `(?<!${HAN})(?:${HAN})+`;

const TOKEN = new RegExp(`${DIGITS}|[\\p{L}\\p{M}]+`, "gu");
const BETWEEN_WORDS = /^[\s-]+$/;
const AND = new Set(["and", "y", "et", "e", "und", "și"]);
const isDigit = (char) => /\p{Nd}/u.test(char);
const lower = (text) => text.toLowerCase().replace(/i\u0307/g, "i"); // of the Turkish "İ"
// "⁹⁵" and "⑨⑤" are digits as well. Each stays one character, so that all places stay the same.
const SMALL_DIGITS = /[²³¹⁰⁴-⁹₀-₉①-⑨]/g;

// "Vent'anni", "trent'anni": before a vowel, Italian leaves out the last letter.
const IS_CUT = /^['’]anni(?!\p{L})/iu;
const uncut = (word) => ["i", "a", "o"].map((end) => NUMBER_WORDS.get(word + end)).find((value) => value > 1);

// Whether a word for a number goes on with the number before it: "two hundred", "hundred twenty",
// "ninety five", and as French has it "soixante-dix" (60 and 10), "dix-huit" and "quatre-vingts".
function goesOn(last, value) {
  if (value >= 100) return value % 100 === 0 && last.value < value && value !== 200;
  if (last.value >= 100 || (last.value === 4 && /^vingts?$/.test(last.next))) return true;
  if ([60, 80].includes(last.value) && value >= 10 && value < 20) return true;
  if (value >= 10) return false;
  return (last.value >= 20 && last.value % 10 === 0) || /^(?:dix|on)$/.test(last.word);
}

// The number that starts at this word, or null: { value, next }. next is the word after it.
function numberAt(words, at, text) {
  let [thousands, part] = [0, 0];
  let last = null;
  let next = at;
  for (let i = at; i < words.length; i += 1) {
    const { word, start } = words[i];
    if (last && !BETWEEN_WORDS.test(text.slice(words[i - 1].end, start))) break;
    if (last && AND.has(word)) continue;
    const isAfterAnd = last && AND.has(words[i - 1].word); // "2 and 100", "1999 and 2000" and "fifty and a hundred" are two numbers
    const isAn = i === at && /^an?$/.test(word);
    const value = isAn ? 1 : words[i].value;
    if (value === undefined || (last && !goesOn({ ...last, next: word }, value))) break;
    if (isAfterAnd && (value >= 100 || isDigit(word))) break;
    if (value < 100) part += last?.value === 4 && value === 20 ? 76 : value;
    else if (value < 1000) part = last && value === 100 ? (part || 1) * 100 : part + value;
    else [thousands, part] = [thousands + (part || 1) * value, 0];
    last = { value: last?.value === 4 && value === 20 ? 80 : value, word };
    next = i + 1;
  }
  const first = words[at];
  // Alone they are words like any other.
  const isAlone = next === at + 1;
  if (next === at || (isAlone && (/^an?$/.test(first.word) || ALSO_ARTICLES.includes(first.word)))) return null;
  return { value: thousands + part, next };
}

/**
 * A text in lower case with its numbers in digits. Words that are mostly articles stay words. "’" becomes "'": for a text
 * with one letter of that kind, a browser makes every pattern once more.
 * Returns { text, place(start, end) }: place says where a stretch of it stood in the original.
 */
export function inDigits(written) {
  const text = written
    .replace(SMALL_DIGITS, (digit) => digit.normalize("NFKC"))
    .replace(/(?![0-9])\p{Nd}/gu, (digit) => (digit.length > 1 ? digit : plainDigit(digit)))
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"');
  const words = [...text.matchAll(TOKEN)].map(({ 0: token, index }) => {
    const word = lower(token);
    let value = isDigit(token)
      ? (valueOfDigits(token) ?? undefined)
      : (NUMBER_WORDS.get(word) ?? TURKISH_PARTS.get(word));
    if (value === undefined && IS_CUT.test(text.slice(index + token.length))) value = uncut(word);
    if (word === "on") {
      TURKISH_TEN.lastIndex = index;
      if (!TURKISH_TEN.test(text)) value = undefined;
    }
    if (value === 100 && !isDigit(token) && OF_PERCENT.test(lower(text.slice(0, index)))) value = undefined;
    return { word, value, start: index, end: index + token.length };
  });
  let made = "";
  const [starts, ends] = [[], []];
  const add = (piece, start, end) => {
    for (const _ of piece.split("")) {
      starts.push(start);
      ends.push(end);
    }
    made += piece;
  };
  let from = 0;
  const copy = (until) => {
    for (; from < until; from += 1) add(lower(text[from]), from, from + 1);
  };
  for (let i = 0; i < words.length;) {
    const number = numberAt(words, i, text);
    const isWritten = number && !(number.next === i + 1 && isDigit(text[words[i].start]));
    if (isWritten) {
      copy(words[i].start);
      from = words[number.next - 1].end;
      add(String(number.value), words[i].start, from);
    }
    i = number?.next ?? i + 1;
  }
  copy(text.length);
  return { text: made, place: (start, end) => ({ start: starts[start] ?? text.length, end: ends[end - 1] ?? 0 }) };
}

const HAN_DIGITS = { 〇: 0, 零: 0, 一: 1, 二: 2, 两: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const HAN_UNITS = { 十: 10, 百: 100, 千: 1000 };
function valueOfHan(text) {
  let sum = 0;
  let digit = null;
  for (const char of text) {
    if (char in HAN_DIGITS) digit = HAN_DIGITS[char];
    else if (char in HAN_UNITS) {
      sum += (digit ?? 1) * HAN_UNITS[char];
      digit = null;
    } else return null;
  }
  return sum + (digit ?? 0);
}

/** A digit of any script as one of ours: "１", "١" and "𝟭" are 1. */
export const plainDigit = (char) => {
  const code = char.codePointAt(0);
  if (code >= 48 && code <= 57) return char;
  if (code >= 0x1d7ce && code <= 0x1d7ff) return String((code - 0x1d7ce) % 10); // five rows without a gap, for formulas
  // Every script's ten digits stand in a row that starts at a multiple of 16, or 6 after one.
  for (let zero = code; zero >= code - 9; zero -= 1)
    if (!isDigit(String.fromCodePoint(zero - 1))) return String(code - zero);
  return char;
};
function valueOfDigits(written) {
  const plain = written
    .replace(/\p{Nd}/gu, plainDigit)
    .replace(/(?<=\d)[,.'’٬\s\u00a0\u202f](?=\d{3}(?!\d))/g, "")
    .replace(/[,٫]/, ".");
  return Number.isFinite(Number(plain)) ? Number(plain) : null;
}

/** The value of a number written in digits or words, or null when it cannot be told. */
export function valueOf(text) {
  const written = String(text ?? "").trim();
  if (/^\p{Script=Han}/u.test(written)) return valueOfHan(written);
  const plain = inDigits(written).text;
  return /^[.,٫]?\p{Nd}/u.test(plain) ? valueOfDigits(plain) : (NUMBER_WORDS.get(plain) ?? null);
}

const BETWEEN = new RegExp(TO, "iu");
const ONE_OR_TWO = /^(?:bir\s+2|一[两兩二])$/u;
/** The one or two values of a RANGE. */
export const valuesOf = (range) =>
  ONE_OR_TWO.test(range)
    ? [1, 2]
    : range
        .split(BETWEEN)
        .map(valueOf)
        .filter((value) => value !== null);
