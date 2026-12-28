// Many exports have a row for each survey. Then a patient stands in the file twice, once from before the
// treatment and once from after it, and the kit would take the two rows for two people. So the rows of each
// patient have to become one first.

import { positionOf } from "./csv.js";
import { PlainError } from "./plain-error.js";
import { howMany, shown } from "./text.js";

/** So many times at most is a patient asked. A column with more different texts doesn't say which time it was. */
const MOST_TIMES = 8;
/** So many of 100 patients need more than one row, or the file has a row for each of them after all. */
const OFTEN = 20;
/** So many of 100 rows have to fit, because a few are always odd. */
const NEARLY_ALL = 98;
/** If more of 100 patients than this have two rows from the same time, the column doesn't stand for patients. */
const A_FEW = 5;
/** One time has to be there for so many of 100 patients. Hardly anybody is asked only at an odd one. */
const MOSTLY = 60;
/**
 * In a small file, two columns can look like this by chance. So the chance has to be smaller than 1 in 10 to
 * the power of this. If one of them speaks of times, as in "Pre-op", less will do.
 */
const NO_CHANCE = 9,
  HARDLY_A_CHANCE = 1.3;

const BEFORE =
  /(^|[^a-z])(pre|before|baseline|initial|admission|enrol\w*|intake|vorher|aufnahme|t0)([^a-z]|$)|pre-?op/i;
const AFTER =
  /(^|[^a-z])(post|after|follow|later|discharge|final|nachher|\d+[ _-]?(days?|weeks?|months?|years?|wks?|mos?|yrs?|tage?|wochen?|monate?|jahre?))([^a-z]|$)|post-?op|follow-?up/i;
const DAYS = { d: 1, t: 1, w: 7, m: 30, y: 365, j: 365 }; // t and j are German
const DATE_OR_FRACTION = /^\d{1,4}[-./]\d{1,2}[-./]\d{1,4}\b|^-?\d*[.,]\d+$/;

const isBlank = (text) => text === undefined || text.trim() === "";

/** A space behind a number makes no other patient, and one behind "Pre-op" no other time. So here they don't count. */
const cell = (row, at) => row[at].trim();

/**
 * Finds out whether a file has several rows for one patient: a column with a number that comes up again
 * and again, and another one that is different in each of these rows.
 *
 * :param sheet: what parseCsv returns
 * :return: null, or { patient, column, before, after, times, patients, several }. The first four are what
 *   onePerPatient takes. `before` and `after` are only the best guess. `times` lists all that stands in the
 *   column, and `several` of so many `patients` have more than one row
 */
export function visitsIn({ columns, rows }) {
  const named = [...columns].map(([name, at]) => ({ name, at, texts: timesOf(rows, at) }));
  const patients = named.filter(({ texts }) => standsForPatients(texts, rows.length));
  const visits = named
    .filter(({ texts }) => texts.size >= 2 && texts.size <= MOST_TIMES && !texts.has(""))
    .map((column) => ({
      ...column,
      speaks: [...column.texts.keys()].some((text) => BEFORE.test(text) || AFTER.test(text)),
    }));
  for (const { name: column, at: when, speaks } of visits.sort((one, other) => other.speaks - one.speaks)) {
    for (const { name: patient, at: who, texts } of patients) {
      if (who === when || !areDifferent(rows, who, when)) continue;
      const all = [...texts].filter(([text]) => text !== ""),
        several = all.filter(([, times]) => times > 1).length;
      const times = inOrder(rows, who, when),
        mostly = Math.max(...times.map((time) => time.rows)) * 100 >= all.length * MOSTLY;
      if (!mostly || several * unlikely(times, rows.length) < (speaks ? HARDLY_A_CHANCE : NO_CHANCE)) continue;
      return { patient, column, ...guess(times), times, patients: all.length, several };
    }
  }
  return null;
}

/** Every text in a column, with how many rows have it. */
function timesOf(rows, at) {
  const times = new Map();
  for (const row of rows) {
    const text = cell(row, at);
    times.set(text, (times.get(text) ?? 0) + 1);
  }
  return times;
}

function standsForPatients(texts, rows) {
  const all = [...texts].filter(([text]) => text !== ""),
    several = all.filter(([, times]) => times > 1).length;
  return (
    all.length * MOST_TIMES >= rows &&
    several * 100 >= all.length * OFTEN &&
    !all.some(([text]) => DATE_OR_FRACTION.test(text))
  );
}

/** Whether hardly any patient has two rows from the same time. */
function areDifferent(rows, who, when) {
  const seen = new Set(),
    most = (rows.length * (100 - NEARLY_ALL)) / 100;
  let again = 0;
  for (const row of rows) {
    const both = `${cell(row, who)}\n${cell(row, when)}`;
    if (seen.has(both) && (again += 1) > most) return false;
    seen.add(both);
  }
  return true;
}

/** What it adds to the power of ten, as in NO_CHANCE, that two rows differ here, if they had nothing to do with each other. */
const unlikely = (times, rows) => -Math.log10(1 - times.reduce((sum, time) => sum + (time.rows / rows) ** 2, 0));

/** The times in the order in which a patient's rows have them. */
function inOrder(rows, who, when) {
  const rowsSoFar = new Map(),
    places = new Map();
  for (const row of rows) {
    const [person, time] = [cell(row, who), cell(row, when)];
    const place = rowsSoFar.get(person) ?? 0,
      { sum, count } = places.get(time) ?? { sum: 0, count: 0 };
    rowsSoFar.set(person, place + 1);
    places.set(time, { sum: sum + place, count: count + 1 });
  }
  return [...places]
    .sort(([, one], [, other]) => one.sum / one.count - other.sum / other.count)
    .map(([text, { count }]) => ({ text, rows: count }));
}

/** "Pre-op" is before. If a patient was asked several times after that, the last time counts. */
function guess(times) {
  const texts = times.map(({ text }) => text),
    before = texts.find((text) => BEFORE.test(text)) ?? texts.find((text) => !AFTER.test(text)) ?? texts[0];
  const later = texts.filter((text) => text !== before),
    longest = Math.max(...later.map(daysIn));
  return { before, after: longest > 0 ? later.find((text) => daysIn(text) === longest) : later.at(-1) };
}

/** How long "3 months" or "1_year" is, in days, or 0 for a text without a time. */
function daysIn(text) {
  const [, count, unit] = text.match(/(\d+)[\s_-]*(d|w|m|y|j|tag)/i) ?? [];
  return count ? Number(count) * DAYS[unit[0].toLowerCase()] : 0;
}

/**
 * Makes one row out of each patient's rows.
 *
 * :param visits: { patient, column, before, after }: the column with the patient's number, the one that says
 *   which time it was, and the two texts in it that are meant. Rows from other times are not read
 * :return: the sheet with one row for each patient. A column "Stairs" is there three times: as "Stairs, before"
 *   and "Stairs, after", and as "Stairs" with the first of the two that is not empty. That is for what stays
 *   the same, such as a date of birth, and may stand in one of the rows only. `headings` lists what is worth
 *   choosing: "Stairs" itself is in it only if hardly any patient has two different values there. `together`
 *   says what became of the rows: { patients, both, other, twice, nobody }
 */
export function onePerPatient(sheet, { patient, column, before, after }) {
  const who = positionOf(sheet, patient, true),
    when = positionOf(sheet, column, true);
  const found = new Map(),
    twice = new Set(),
    named = [...sheet.columns];
  const times = new Map([
    [before.trim(), "before"],
    [after.trim(), "after"],
  ]);
  let other = 0,
    nobody = 0;
  for (const row of sheet.rows) {
    const person = cell(row, who),
      time = times.get(cell(row, when));
    if (!time) {
      other += 1;
      continue;
    }
    if (person === "") {
      nobody += 1;
      continue;
    }
    const both = found.get(person) ?? {};
    if (both[time]) twice.add(person);
    found.set(person, { ...both, [time]: row });
  }
  for (const time of [before, after]) {
    if (!sheet.rows.some((row) => cell(row, when) === time.trim()))
      throw new PlainError(
        `${sheet.name} has no row with ${shown(time)} in "${column}". There is only ${[...timesOf(sheet.rows, when).keys()].slice(0, MOST_TIMES).map(shown).join(", ")}.`,
      );
  }
  if (twice.size * 100 > found.size * A_FEW) {
    throw new PlainError(
      `${sheet.name}: ${howMany(twice.size, "patient")} of ${found.size} have more than one row from the same time, such as ${shown([...twice][0])}. Does "${patient}" hold the patient's number? If somebody was treated twice, make a column that has another number for each treatment.`,
    );
  }
  for (const each of twice) found.delete(each);
  // Two columns may share a name, so a row can be wider than there are names.
  const people = [...found.values()],
    width = sheet.rows[0].length;
  const cellsOf = (row) => row ?? Array(width).fill("");
  const rows = people.map((both) => {
    const [then, now] = [both.before, both.after].map(cellsOf);
    return [...then.map((cell, at) => (isBlank(cell) ? now[at] : cell)), ...then, ...now];
  });
  const columns = new Map(named),
    repeated = new Set(sheet.repeated);
  ["before", "after"].forEach((time, i) =>
    named.forEach(([heading, at]) => {
      const name = `${heading}, ${time}`;
      if (columns.has(name)) return;
      columns.set(name, (i + 1) * width + at);
      if (sheet.repeated?.has(heading)) repeated.add(name);
    }),
  );
  const pairs = people.filter((both) => both.before && both.after);
  const isSame = (at) =>
    pairs.filter((both) => !isBlank(both.before[at]) && !isBlank(both.after[at]) && both.before[at] !== both.after[at])
      .length *
      100 <=
    pairs.length * (100 - NEARLY_ALL);
  const worth = named.flatMap(([heading, at]) =>
    at === when ? [] : isSame(at) ? [heading] : [`${heading}, before`, `${heading}, after`],
  );
  return {
    ...sheet,
    columns,
    repeated,
    rows,
    headings: worth,
    together: { patients: people.length, both: pairs.length, other, twice: twice.size, nobody },
  };
}

/** What became of the rows, in sentences for a person. `together` is what onePerPatient says about them. */
export const aboutTogether = ({ patients, both, other, twice, nobody }) => [
  `${both} of ${patients} patients have a row from before and one from after. They are put together.`,
  ...(other > 0 ? [`${howMany(other, "row")} from other times ${other === 1 ? "is" : "are"} left out.`] : []),
  ...(twice > 0
    ? [
        `${howMany(twice, "patient")} ${twice === 1 ? "has" : "have"} more than one row from the same time. Nobody can tell which is right, so ${twice === 1 ? "this one is" : "they are"} left out.`,
      ]
    : []),
  ...(nobody > 0
    ? [`${howMany(nobody, "row")} without a patient's number ${nobody === 1 ? "is" : "are"} left out.`]
    : []),
];
