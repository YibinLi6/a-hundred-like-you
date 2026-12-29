// All the other numbers in a text. A page that counts knows where each of its figures comes
// from. A number in a model's words has no such place, unless it is an everyday one: a date, a
// number to call, "6 questions". guard.js lets those stand that the visitor or the page wrote.
//
// How long something takes is a claim as well: "You can drive after 6 weeks".

import { matchesOf } from "../agents/patterns.js";
import {
  A_FEW,
  A_HALF,
  A_OR_ONE,
  ABOUT,
  AFTER,
  AFTER_IN_HAN,
  AMOUNTS,
  EVERYDAY,
  LATER,
  LATER_IN_HAN,
  LENGTHS,
  MEASURES_IN_HAN,
  ONE_IN_POLISH,
  ORDINARY_BEFORE,
  THINGS,
  THINGS_IN_HAN,
  TIME_FIRST,
  TIMES,
  TIMES_IN_HAN,
  WITHIN,
} from "./languages.js";
import { ORDINALS } from "./number-words.js";
import {
  DIGITS,
  END,
  END_OF_DIGITS,
  HAN,
  HAN_NUMBER,
  inDigits,
  NUMBER,
  oneOf,
  RANGE,
  START,
  TO,
  valueOf,
  valuesOf,
  whenNeeded,
} from "./numbers.js";

// All of these are for a text in digits, which is in lower case.
const NEAR = `(?:${oneOf(ABOUT)}\\s+)?`;
const FEW = "few"; // stands for the number in "after a few weeks"
// These are the longest patterns of all. One is made only for a text that has a word of its unit.
const TIME = Object.keys(TIMES).map((unit) => ({
  unit,
  isNamed: new RegExp(
    `(?<![a-z])${oneOf([...TIMES[unit], ...(TIME_FIRST[unit] ?? []), ...(ONE_IN_POLISH[unit] ?? [])])}(?![a-z0-9])`.replaceAll(
      String.raw`\p{L}*`,
      String.raw`\S*`,
    ) + (TIMES_IN_HAN[unit] ? `|${TIMES_IN_HAN[unit]}` : ""),
    "u",
  ),
  find: whenNeeded(
    [
      `${START}(?<a>${RANGE}|${oneOf(A_OR_ONE)})(?:st|nd|rd|th|[.ºª])?(?:\\s+${oneOf(A_HALF)})?(?:\\s+de\\s+|[\\s-]*|['’])${oneOf(TIMES[unit])}${END}`,
      `(?<han>${HAN_NUMBER}(?:${TO}(?:${HAN})+)?)\\s*(?:${TIMES_IN_HAN[unit] ?? "(?!)"})`,
      ...(TIME_FIRST[unit] ? [`${START}${oneOf(TIME_FIRST[unit])}\\s+(?<last>${DIGITS})${END}`] : []),
      `${START}${oneOf(TIMES[unit])}\\s+(?<span>${DIGITS}${TO}${DIGITS})${END}`, // "weeks 6 to 12"
      `${START}(?<nth>${ORDINALS.map(({ written }) => written).join("|")})\\s+${oneOf(TIMES[unit])}${END}`,
      ...(ONE_IN_POLISH[unit] ? [`(?<=${START}(?:po|za|w ciągu)\\s+)${oneOf(ONE_IN_POLISH[unit])}${END}`] : []),
      `(?<few>${START}(?:${oneOf(AFTER)}\\s+${NEAR}${oneOf(A_FEW)}|${oneOf(WITHIN)})\\s+${oneOf(TIMES[unit])}${END}|${START}in\\s+${unit}s${END}(?!\\s*\\p{N})|${START}${oneOf(A_FEW)}\\s+${oneOf(TIMES[unit])}\\s+${oneOf(LATER)}${END}|[几幾数數]\\s*(?:${TIMES_IN_HAN[unit] ?? "(?!)"})${LATER_IN_HAN})`,
    ].join("|"),
  ),
}));
const NTH = ORDINALS.map(({ value, written }) => ({ value, is: new RegExp(`^(?:${written})$`, "u") }));
const valuesAt = ({ han, a, last, span, nth, few }) =>
  few
    ? [FEW]
    : nth
      ? NTH.filter(({ is }) => is.test(nth)).map(({ value }) => value)
      : valuesOf(han ?? a ?? last ?? span ?? "");
const IS_AFTER = new RegExp(`${START}(?:${oneOf(AFTER)}\\s+${NEAR}|au\\s+bout\\s+d['’])$|${AFTER_IN_HAN}\\s*$`, "u");
const HAS_A_HALF = new RegExp(`(?:\\s${oneOf(A_HALF)}|[个個]半)`, "u"); // "bir buçuk yıl"
const AND_A_HALF = new RegExp(`^(?:\\s+${oneOf(A_HALF)}${END}|半)`, "u"); // "a year and a half"
const IS_LATER = new RegExp(`^\\s*(?:${oneOf(LATER)}${END}|${LATER_IN_HAN})`, "u");
const PLAIN = new RegExp(EVERYDAY.join("|"), "gu");
// ".9" is a number too. In "H05" and "COVID-19" the digits belong to a name.
const ANY = new RegExp(
  `(?<![\\p{L}\\p{N}][-.,:]|[.,]\\p{N}*)(?:(?<=^|[^\\p{L}\\p{N}])[.,]\\p{Nd}+|${START}${DIGITS})${END_OF_DIGITS}`,
  "gu",
);
// "❾" and "Ⅻ" are numbers nobody needs in a sentence. In "m²" it belongs to the letter.
const ODD = /(?<![\p{L}\p{N}])[\p{No}\p{Nl}]+/gu;
const followedBy = (units, inHan) =>
  new RegExp(
    `^(?:${TO}${NUMBER})?(?:\\s+(?:de|an?|of\\s+an?)\\s+|[\\s-]*)(?:°|${oneOf(units)}${END})|^\\s*(?:${inHan})`,
    "u",
  );
const [HAS_UNIT, IS_MEASURED] = [
  followedBy(THINGS, THINGS_IN_HAN),
  followedBy([...LENGTHS, ...AMOUNTS], MEASURES_IN_HAN),
];
const IS_NAMED = new RegExp(
  `${START}${oneOf(ORDINARY_BEFORE)}\\s+(?:${NUMBER}\\s+(?:of|de|von|di|z|din|/)\\s+)?$`,
  "u",
); // "page 12", "step 3 of 12"

const MINUTES = { minute: 1, hour: 60, night: 1440, day: 1440, week: 10080, fortnight: 20160 },
  MONTHS = { month: 1, year: 12, decade: 120 };
/** How long that is, to compare it with others: 48 hours are two days. "A few weeks" are as long as nothing else. */
export const lengthOf = (value, unit) =>
  value === FEW
    ? `a few ${unit}s`
    : unit in MONTHS
      ? `${value * MONTHS[unit]} months`
      : `${value * MINUTES[unit]} minutes`;

const SMALL = 10; // up to here a number is everyday talk: "one of the two"
const placesOf = (pattern, text) =>
  matchesOf(text, pattern).map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
    groups: match.groups ?? {},
    text: match[0],
  }));

/** The text with blanks in these places. */
export const without = (places, text) =>
  places.reduce((left, { start, end }) => left.slice(0, start) + " ".repeat(end - start) + left.slice(end), text);

// "One day" is no time. "1 day", "after a day" and "a day and a half" are. "For a minute" never says how long.
const timesIn = (read, text, place) =>
  TIME.filter(({ isNamed }) => isNamed.test(read))
    .flatMap(({ unit, find }) =>
      placesOf(find(read), read).map(({ start, end, groups }) => {
        const values = valuesAt(groups);
        const more = HAS_A_HALF.test(read.slice(start, end)) || AND_A_HALF.test(read.slice(end)) ? 0.5 : 0;
        return {
          start,
          end,
          unit,
          values: (values.length ? values : [1]).map((value) => (value === FEW ? value : value + more)),
        };
      }),
    )
    .filter(
      ({ start, end, unit, values }) =>
        values.some((value) => value !== 1) ||
        /\p{Nd}/u.test(text[place(start, start + 1).start]) ||
        (unit !== "minute" && (IS_AFTER.test(read.slice(0, start)) || IS_LATER.test(read.slice(end)))),
    );

/** How long things take or how old they are: [{ start, end, unit, values, isEveryday }]. Hours and minutes are everyday talk, unless a card is named for them. */
export function findTimes(text) {
  const { text: read, place } = inDigits(text);
  return timesIn(without(placesOf(PLAIN, read), read), text, place)
    .map((time) => ({ ...time, ...place(time.start, time.end), isEveryday: ["minute", "hour"].includes(time.unit) }))
    .sort((one, other) => one.start - other.start);
}

/** What makes the patterns for the units that answers mostly have, one for each. */
export const TIMES_IN_PIECES = TIME.filter(({ unit }) => ["day", "week", "month"].includes(unit)).map(
  ({ find }) =>
    (text) =>
      text.search(find(text)),
);

const numbersIn = (text) => placesOf(ANY, text).map((found) => valueOf(found.text));

/** The values of all numbers in a text. */
export const valuesIn = (text) => new Set(numbersIn(inDigits(text).text));

/**
 * Whether a translation has the numbers of the text it was made from: what is written in digits here is
 * there as often, in digits or in words, and no other digits are. A small model left out "3 months", and so
 * told people to write to the driving licence office right after the operation. "One" is often an article.
 */
export function hasTheSameNumbers(translation, text) {
  const [ours, theirs] = [numbersIn(text), numbersIn(translation)],
    [all, known] = [numbersIn(inDigits(translation).text), valuesIn(text)];
  const inHan = (translation.match(/[一二三四五六七八九十两兩]+/gu) ?? []).map(valueOf);
  const often = (list, value) => list.filter((one) => one === value).length;
  return (
    ours.every(
      (value) => value === 1 || Math.max(often(all, value), often([...theirs, ...inHan], value)) >= often(ours, value),
    ) && theirs.every((value) => known.has(value))
  );
}

/** Every number in a text, those in a time as well: [{ start, end, value }]. */
export function allNumbers(text) {
  const { text: read, place } = inDigits(text);
  return placesOf(ANY, read).map((found) => ({ ...place(found.start, found.end), value: valueOf(found.text) }));
}

/** Numbers that are no time: [{ start, end, value, isEveryday }]. Those of everyday talk are here only if a card that is named for them has to have them. */
export function findNumbers(text) {
  const { text: read, place } = inDigits(text);
  const dated = without(placesOf(PLAIN, read), read);
  const free = without(timesIn(dated, text, place), dated);
  const hasUnit = ({ end }) => HAS_UNIT.test(free.slice(end));
  const odd = placesOf(ODD, free)
    .filter((found) => !hasUnit(found))
    .map(({ start, end }) => ({ ...place(start, end), value: null }));
  // A hundred is the group all figures here are out of. "A thousand thanks" is no count.
  const isCount = (value, { start, end }) =>
    value !== 100 &&
    (value > SMALL || !Number.isInteger(value)) &&
    !/^(?:an?\s+)?(?:thousand|million|mil|mille|mila|tausend|millón|milhão|milione|milion|milyon)s?$/i.test(
      text.slice(start, end),
    );
  return placesOf(ANY, free)
    .flatMap((found) => {
      const value = valueOf(found.text),
        at = place(found.start, found.end);
      const isEveryday = hasUnit(found) || IS_NAMED.test(free.slice(0, found.start)) || !isCount(value, at);
      return !isEveryday || (value > 1 && IS_MEASURED.test(free.slice(found.end)))
        ? [{ ...at, value, isEveryday }]
        : [];
    })
    .concat(odd);
}
