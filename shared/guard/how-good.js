// A number that says how good the outcome or the chance is: "Your chance of kneeling is about 8", "your score goes up
// by 9 points", "on a scale of 10 it will be a 9". Up to ten a number is everyday talk (numerals.js), and points are
// counted like cards and steps. Not where the number is the value of a chance, a score or a place on a scale.

import {
  ABOUT,
  AMOUNTS,
  CHANCES,
  EVERYDAY,
  FROM_TO,
  LENGTHS,
  MARK_ENDS,
  MARK_LEAD,
  MARKS,
  MEASURES_IN_HAN,
  OR_MAYBE,
  ORDINARY_BEFORE,
  PEOPLE,
  POINTS,
  RISES,
  RISES_IN_HAN,
  SAID_AS,
  SAID_AS_IN_HAN,
  SCORES,
  SCORES_IN_HAN,
  THINGS,
  THINGS_IN_HAN,
} from "./languages.js";
import { DIGITS, END_OF_DIGITS, inDigits, oneOf, START, valueOf, whenNeeded } from "./numbers.js";
import { findTimes, without } from "./numerals.js";

// All of these are for a text in digits, which is in lower case.
const word = (list) => `(?<!\\p{L})${oneOf(list)}(?!\\p{L})`;
const MEASURE = whenNeeded(`${word([...CHANCES, ...SCORES])}|${SCORES_IN_HAN}`);
const RISE = whenNeeded(`${word(RISES)}|${RISES_IN_HAN}`);
// "8", and "八" where nothing else is counted with it. "十分" is "very".
const NUMBER = new RegExp(
  `(?<![\\p{L}\\p{N}][-.,:]|[.,]\\p{N}*)${START}${DIGITS}${END_OF_DIGITS}` +
    "|(?<![百千分第之\\p{Nd}〇零一二三四五六七八九十])(?!十分)[二三四五六七八九十两兩](?=分(?![钟鐘之开開])|[。，！？、；,.!?;]|$)",
  "gu",
);
const ARE_POINTS = new RegExp(`^(?:[\\s-]*${oneOf(POINTS)}(?!\\p{L})|\\s*(?:分(?![钟鐘之开開])|[个個]点))`, "u");
// What is counted or measured is no score: "3 questions", "2 tablets", "at 3 hospitals". Points are looked at apart.
const COUNTS_SOMETHING = new RegExp(
  `^(?:\\s+(?:of\\s+(?:an?\\s+)?|de\\s+)?|[\\s-]*)(?:°|${oneOf([
    ...THINGS.filter((thing) => !thing.startsWith("point")),
    ...PEOPLE,
    ...LENGTHS,
    ...AMOUNTS,
  ])})(?!\\p{L})|^\\s*(?!分|[个個]点)(?:${THINGS_IN_HAN}|${MEASURES_IN_HAN}|[个個项項种種条條位次人名张張步])`,
  "u",
);
const IS_NAMED = new RegExp(`${word(ORDINARY_BEFORE)}\\s+$`, "u"); // "page 3"
const SAID = new RegExp(
  `(?:(?:${word(SAID_AS)}|${word(CHANCES)}|${word(SCORES)}|[:=：])(?:\\s+${word(ABOUT)})?|${SAID_AS_IN_HAN}|大[约約])\\s*$`,
  "u",
);
// A mark for the visitor: after words that give one, or after "Your chance?". Nothing that it counts may follow it.
const LEAD = `[,:]?(?:\\s*(?:${oneOf([...MARK_LEAD, ...ABOUT])})(?!\\p{L}))*\\s*`;
// Chinese puts no space before such words.
const SAYS_A_MARK = `(?:(?<!\\p{L})|(?=\\p{Script=Han}))${oneOf(MARKS)}(?![a-z])`;
const MARKS_SAID = whenNeeded(SAYS_A_MARK);
const GIVEN = whenNeeded(`(?:${SAYS_A_MARK}|(?:${word(CHANCES)}|${word(SCORES)})\\s*[?:？：])${LEAD}$`);
const ENDS_A_MARK = new RegExp(
  `^\\s*(?:$|[.!?;,)。！？；，）]|${oneOf(MARK_ENDS)}(?![a-z])(?!\\s*\\p{Nd}+\\s+\\p{L}))`,
  "u",
);
const AS_WELL = new RegExp(`^\\s*,?\\s*(?:${oneOf(OR_MAYBE)})${LEAD}$`, "u");

// "From 0 to 10", "a scale of 10": the ends of a scale say nothing about anybody.
const ENDS_OF_A_SCALE =
  /(?<![\p{N}.,])(?:[01]\s*(?:to|a|à|bis|al|do|la|ile|[-–—到至])\s*(?:4|5|10|48|100)(?![\p{N}])|(?<=(?:scale|escala|échelle|skala|scala)\s+(?:of|de|von|di)\s+)(?:5|10|100)(?![\p{N}]))/gu;
const NOT_HOURS = new RegExp(EVERYDAY.filter((pattern) => pattern !== FROM_TO).join("|"), "gu");
const LIST_MARK = { before: /(?:^|\n)\s*$/u, after: /^[.)]\s/u };
// A sentence ends at these. A point between two digits is none.
const ENDS = /(?:[!?…。！？\n]|\.(?!\p{N}))/u;

const placesOf = (pattern, text) =>
  [...text.matchAll(pattern)].map(({ 0: found, index }) => ({ start: index, end: index + found.length }));

/** The numbers that say how good something is: [{ start, end, value }]. */
export function findHowGood(text) {
  const { text: read, place } = inDigits(text);
  if (read.search(MEASURE(read)) < 0 && read.search(RISE(read)) < 0 && read.search(MARKS_SAID(read)) < 0) return [];
  const dated = without(placesOf(NOT_HOURS, read), read);
  const free = without(findTimes(dated), dated);
  const bare = without(placesOf(ENDS_OF_A_SCALE, free), free);
  const isDigit = (at) => /\p{Nd}/u.test(text[place(at, at + 1).start]);
  let last = null; // the end of the number before, when that was a mark
  return placesOf(NUMBER, bare)
    .filter(({ start, end }) => {
      const before = free.slice(0, start),
        after = free.slice(end),
        value = valueOf(free.slice(start, end));
      if (value === 100 || COUNTS_SOMETHING.test(after) || IS_NAMED.test(before)) return false;
      // "One" is an article more often than a figure: "from one hospital".
      if (value === 1 && !isDigit(start) && !ARE_POINTS.test(after)) return false;
      if (LIST_MARK.before.test(before) && LIST_MARK.after.test(after)) return false;
      const isGiven =
        ENDS_A_MARK.test(after) &&
        (before.search(GIVEN(before)) >= 0 || (last !== null && AS_WELL.test(free.slice(last, start))));
      if (isGiven) {
        last = end;
        return true;
      }
      const sentence = before.split(ENDS).at(-1) + " ~ " + after.split(ENDS)[0];
      const isMeasured = sentence.search(MEASURE(sentence)) >= 0;
      if (ARE_POINTS.test(after)) return isMeasured || sentence.search(RISE(sentence)) >= 0;
      const isSaid = isMeasured && SAID.test(before);
      if (isSaid) last = end;
      return isSaid;
    })
    .map(({ start, end }) => ({ ...place(start, end), value: valueOf(free.slice(start, end)) }));
}
