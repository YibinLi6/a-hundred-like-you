// "I am 85 and want to kneel again." Whoever writes that gives their age, and no reason to say that a new knee lasts 85
// years or bends to 85 degrees. So a number of the visitor's comes back only as what it was to them. An age comes back as
// an age. Any other number needs a word beside it that they had beside it, too: "My Oxford score is 15" makes "your
// score of 15" theirs, and not "15 stitches". An average is nobody's own number.

import { clauses, contentWords, fold, hasWord } from "../agents/quotes.js";
import { AGES, AVERAGES, HOW_OLD, I_AM, MEASURED, THEIR_DATES } from "./languages.js";
import { allNumbers, findTimes, lengthOf } from "./numerals.js";

const TO_THE_START = /[^.!?…。！？\n]*$/u;
const TO_THE_END = /^[^.!?…。！？\n]*/u;
const [YOUNGEST, OLDEST] = [16, 115];

/** The sentence around a place in a text, and the place in it. */
export function sentenceAt(text, { start, end }) {
  const before = TO_THE_START.exec(text.slice(0, start))[0];
  return {
    sentence: before + text.slice(start, end) + TO_THE_END.exec(text.slice(end))[0],
    start: before.length,
    end: before.length + end - start,
  };
}

const beside = ({ before = [], after = [] }) => {
  const ends = before.length ? new RegExp(`(?<!\\p{L})(?:${before.join("|")})$`, "u") : /(?!)/,
    starts = after.length ? new RegExp(`^(?:${after.join("|")})(?!\\p{Script=Latin})`, "u") : /(?!)/;
  return (text, { start, end }) =>
    ends.test(fold(text.slice(0, start)).text) || starts.test(fold(text.slice(end)).text);
};
/** Whether a time tells when something was or will be for them: "3 weeks ago". */
export const isTheirDate = beside(THEIR_DATES);
const [isWithAge, isWithYears, isOfMine, isMeasured] = [
  HOW_OLD,
  { before: HOW_OLD.beforeYears },
  { before: I_AM },
  { after: MEASURED },
].map(beside);
const [NAMES_AN_AGE, IS_AN_AVERAGE] = [AGES, AVERAGES].map(
  (words) => new RegExp(`(?<!\\p{Script=Latin})(?:${words.join("|")})(?!\\p{Script=Latin})`, "u"),
);
const IS_AGE_ITSELF = /岁|歲|yaş/;
// "Your husband, 78, wants to climb stairs."
const standsAlone = (text, { start, end }) =>
  /[,(（，]\s*$/u.test(text.slice(0, start)) && /^\s*[,)），]/u.test(text.slice(end));

const saysAverage = (text, place) => {
  const { sentence, start } = sentenceAt(text, place);
  return IS_AN_AVERAGE.test(fold(sentence.slice(0, start)).text);
};

/** Whether a figure is an age where it stands: "at 85", "85 years old", and neither "85 days" nor "at 85 degrees". */
export const isAge = (text, item) =>
  (item.unit === "year" || !(item.unit || item.isEveryday)) &&
  !isMeasured(text, item) &&
  (IS_AGE_ITSELF.test(text.slice(item.start, item.end)) ||
    isWithAge(text, item) ||
    standsAlone(text, item) ||
    (item.unit === "year" && isWithYears(text, item)) ||
    NAMES_AN_AGE.test(fold(sentenceAt(text, item).sentence).text));

// The words that say what a number is: the last one before it and the first one after it, in the same clause. A number in a
// time has its unit there. Chinese puts no spaces, so there it is two signs before and one after.
function wordsBeside(text, { start, end }) {
  const clause = clauses(text).find((one) => one.start <= start && start < one.end) ?? { start: 0, end: text.length };
  const [before, after] = [text.slice(clause.start, start), text.slice(end, Math.max(end, clause.end))];
  const inHan = [/\p{Script=Han}{2}$/u.exec(before)?.[0], /^\p{Script=Han}/u.exec(after)?.[0]];
  return [contentWords(before).at(-1), contentWords(after)[0], ...inHan].filter(Boolean);
}

/**
 * The numbers in what the visitor wrote.
 *
 * :return: { number(item, text), time(item, text), wrote(item) }. The first two say whether one in another text, as
 *     findNumbers() and findTimes() return it, is one of theirs and means the same there. The last one asks only for the
 *     same number, whatever it means
 */
export function theirNumbers(typed) {
  const times = findTimes(typed).map((time) => ({
    ...time,
    isAge: time.unit === "year" && !isTheirDate(typed, time) && (isAge(typed, time) || isOfMine(typed, time)),
  }));
  const lengths = new Set(
    times.flatMap(({ isAge, unit, values }) => (isAge ? [] : values.map((value) => lengthOf(value, unit)))),
  );
  const mentions = allNumbers(typed).map(({ value, ...place }) => {
    const item = times.find(({ start, end }) => start <= place.start && place.start < end) ?? place;
    const isInRange = value >= YOUNGEST && value <= OLDEST;
    return {
      value,
      mayBeAge: item.isAge ?? (isInRange && !item.unit && !isMeasured(typed, item)),
      words: wordsBeside(typed, item),
      isAverage: saysAverage(typed, item),
    };
  });
  const number = (item, text) => {
    const [isAnAge, isAverage, words] = [isAge, saysAverage, wordsBeside].map((read) => read(text, item));
    const isSame = (one) =>
      (!isAverage || one.isAverage) && ((isAnAge && one.mayBeAge) || one.words.some((word) => hasWord(words, word)));
    return (item.values ?? [item.value]).every((value) => mentions.some((one) => one.value === value && isSame(one)));
  };
  return {
    wrote: ({ value, values = [value] }) => values.every((one) => mentions.some((theirs) => theirs.value === one)),
    number,
    time: (item, text) =>
      item.values.every((value) => lengths.has(lengthOf(value, item.unit))) ||
      (item.unit === "year" && number(item, text)),
  };
}
