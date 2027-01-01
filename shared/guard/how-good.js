// A number that says how good the outcome or the chance is: "Your chance of kneeling is about 8", "your score goes up
// by 9 points", "on a scale of 10 it will be a 9". Up to ten a number is everyday talk (numerals.js), and points are
// counted like cards and steps. Not where the number is the value of a chance, a score or a place on a scale.

import { matchesOf } from "../agents/patterns.js";
import {
  A_MARK,
  ABOUT,
  AFTER_A_MARK,
  AMOUNTS,
  CHANCES,
  EVERYDAY,
  FROM_TO,
  GIVING,
  GUESSING,
  LENGTHS,
  MARK_KIND,
  MEASURES_IN_HAN,
  ORDINARY_BEFORE,
  PEOPLE,
  POINTS,
  RISES,
  RISES_IN_HAN,
  SAID_AS,
  SAID_AS_IN_HAN,
  SCORES,
  SCORES_IN_HAN,
  STARS,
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
// A mark for the visitor, known by its form. "a 7" and "an 8" with no noun behind it:
const ARTICLE = whenNeeded(`(?<![\\p{L}\\p{N}]|\\p{N}\\s+)${oneOf(A_MARK)}\\s+(?:${oneOf(MARK_KIND)}\\s+)?$`);
const NO_NOUN = new RegExp(`^\\s*(?:$|[.!?;)。！？；，）]|[:,](?!\\p{N})|${oneOf(AFTER_A_MARK)}(?![\\p{L}]))`, "u");
// A number that is all its sentence says, with no more than words of guessing: "Probably 4." "Kneeling: 8."
const GUESSES = whenNeeded(
  `(?<!\\p{L})(?:${oneOf([...GUESSING, ...ABOUT])}|${oneOf(A_MARK)}(?:\\s+${oneOf(MARK_KIND)})?)(?![a-z])`,
);
const TOPIC = /^[^:：\p{N}]{1,40}[:：]/u;
const COUNTED_TOPIC = new RegExp(`${word([...THINGS, ...ORDINARY_BEFORE])}\\s*[:：]$`, "u"); // "Questions: 3"
// Other numbers may stand with it, each on its own: "2, maybe 3". "2-001" is the name of something.
const NOTHING_ELSE = /^(?:[\s,，、"'*_~¿¡]|(?<![\p{N}\p{L}][-.]?)\p{Nd}{1,2}(?![-.]?[\p{N}\p{L}]))*$/u;
const STARRED = new RegExp(`^[\\s-]*${oneOf(STARS)}(?!\\p{L})`, "u"); // "2 stars"
const POINTED = new RegExp(`^[\\s-]*${oneOf(POINTS)}(?=\\s*(?:$|[.!?;,]|(?:for|from|out of)(?!\\p{L})))`, "u");
const GIVES = new RegExp(word(GIVING), "u");

/** Whether a number from 2 to 10 is a mark by its form. */
function isMark(before, after, value) {
  if (!(value >= 2 && value <= 10) || /^\.\S*[\p{L}\p{N}]/u.test(after)) return false; // "02.md", "10.1136"
  if (STARRED.test(after) || (POINTED.test(after) && GIVES.test(before.split(ENDS).at(-1)))) return true;
  if (NO_NOUN.test(after) && before.search(ARTICLE(before)) >= 0) return true;
  const start = before.split(ENDS).at(-1),
    end = after.split(ENDS)[0],
    topic = start.match(TOPIC)?.[0] ?? "";
  if (COUNTED_TOPIC.test(topic)) return false;
  const said = start.slice(topic.length),
    rest = `${said} ${end}`.replace(GUESSES(`${said} ${end}`), "");
  if (!NOTHING_ELSE.test(rest)) return false;
  // "2) Bring them." and "1. Ask your surgeon." number a list. "How likely? 8." and "Kneeling: 8. Stairs: 6." do not.
  const isBare = !topic && !/\p{L}/u.test(said), // "**2. Kneeling**" numbers a heading
    asked = /[?？]\s*$/u.test(before);
  return !(/^\)/.test(after) && isBare) && !(isBare && !asked && /^\.\s+\p{L}/u.test(after));
}

// "From 0 to 10", "a scale of 10": the ends of a scale say nothing about anybody.
const ENDS_OF_A_SCALE =
  /(?<![\p{N}.,])(?:[01]\s*(?:to|a|à|bis|al|do|la|ile|[-–—到至])\s*(?:4|5|10|48|100)(?![\p{N}])|(?<=(?:scale|escala|échelle|skala|scala)\s+(?:of|de|von|di)\s+)(?:5|10|100)(?![\p{N}]))/gu;
const NOT_HOURS = new RegExp(EVERYDAY.filter((pattern) => pattern !== FROM_TO).join("|"), "gu");
const LIST_MARK = { before: /(?:^|\n)\s*$/u, after: /^[.)]\s/u };
// A sentence ends at these. A point between two digits is none.
const ENDS = /(?:[!?…。！？\n]|\.(?!\p{N}))/u;

const placesOf = (pattern, text) =>
  matchesOf(text, pattern).map(({ 0: found, index }) => ({ start: index, end: index + found.length }));

/** The numbers that say how good something is: [{ start, end, value }]. */
export function findHowGood(text) {
  const { text: read, place } = inDigits(text);
  if (read.search(NUMBER) < 0) return [];
  const dated = without(placesOf(NOT_HOURS, read), read);
  const free = without(findTimes(dated), dated);
  const bare = without(placesOf(ENDS_OF_A_SCALE, free), free);
  const isDigit = (at) => /\p{Nd}/u.test(text[place(at, at + 1).start]);
  return placesOf(NUMBER, bare)
    .filter(({ start, end }) => {
      const before = free.slice(0, start),
        after = free.slice(end),
        value = valueOf(free.slice(start, end));
      if (value === 100 || IS_NAMED.test(before)) return false;
      if (COUNTS_SOMETHING.test(after) && !STARRED.test(after) && !POINTED.test(after)) return false;
      // "One" is an article more often than a figure: "from one hospital".
      if (value === 1 && !isDigit(start) && !ARE_POINTS.test(after)) return false;
      if (LIST_MARK.before.test(before) && LIST_MARK.after.test(after)) return false;
      if (isMark(before, after, value)) return true;
      const sentence = before.split(ENDS).at(-1) + " ~ " + after.split(ENDS)[0];
      const isMeasured = sentence.search(MEASURE(sentence)) >= 0;
      if (ARE_POINTS.test(after)) return isMeasured || sentence.search(RISE(sentence)) >= 0;
      return isMeasured && SAID.test(before);
    })
    .map(({ start, end }) => ({ ...place(start, end), value: valueOf(free.slice(start, end)) }));
}

/** What makes its patterns, one for each. */
export const HOW_GOOD_IN_PIECES = [MEASURE, RISE, ARTICLE, GUESSES, () => NOT_HOURS].map(
  (find) => (text) => text.search(find(text)),
);
