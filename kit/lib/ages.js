// Exports often have a date of birth and no age. A table can't hold dates, because hardly two people share
// one. So the kit makes a column with the age out of two dates, such as the birth and the operation.

import { positionOf } from "./csv.js";
import { PlainError } from "./plain-error.js";
import { shown } from "./text.js";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const OLDEST = 125;
const YEAR_FIRST = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/,
  IN_ONE = /^((?:18|19|20)\d{2})(\d{2})(\d{2})$/;
const DAY_FIRST = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?!\d)/,
  EITHER = /^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?!\d)/;
const WITH_NAME = /^(\d{1,2})[- ]([a-z]{3})[a-z]*[- ](\d{4})(?!\d)/i;

/**
 * Reads the dates of a file. 4/7/2024 is in April for some and in July for others, so the whole file has to
 * tell: it is the way in which every one of its dates exists.
 *
 * :param texts: every date of the file that is written with strokes, or more
 * :return: a function from a text to { year, month, day }, or to null for what is no date. `isClear` is false
 *   if both ways fit, and then it reads the month first
 */
export function dateReader(texts) {
  const parts = texts.map((text) => text.trim().match(EITHER)).filter(Boolean);
  const [dayFirst, monthFirst] = [1, 2].map((at) => parts.every((part) => Number(part[3 - at]) <= 12));
  const read = (text) => {
    const clean = text.trim(),
      found = clean.match(YEAR_FIRST) ?? clean.match(IN_ONE);
    if (found) return dateOf(found[1], found[2], found[3]);
    const [, day, month, year] = clean.match(DAY_FIRST) ?? [];
    if (year) return dateOf(year, month, day);
    const [, first, second, last] = clean.match(EITHER) ?? [];
    if (last) return monthFirst ? dateOf(last, first, second) : dateOf(last, second, first);
    const [, on, name, inYear] = clean.match(WITH_NAME) ?? [];
    return inYear ? dateOf(inYear, MONTHS.indexOf(name.toLowerCase()) + 1, on) : null;
  };
  return Object.assign(read, { isClear: parts.length === 0 || dayFirst !== monthFirst });
}

function dateOf(...texts) {
  const [year, month, day] = texts.map(Number),
    date = new Date(Date.UTC(year, month - 1, day));
  return month >= 1 && month <= 12 && date.getUTCDate() === day ? { year, month, day } : null;
}

/** Whole years between two dates, or "" if one is missing or nobody could be that old. */
export function yearsBetween(born, on) {
  if (!born || !on) return "";
  const years = on.year - born.year - (on.month < born.month || (on.month === born.month && on.day < born.day) ? 1 : 0);
  return years >= 0 && years <= OLDEST ? String(years) : "";
}

/**
 * Adds columns with ages to a sheet.
 *
 * :param ages: { "Age": { born: "DOB", on: "Surgery Date" } }: the new column, and the two that it is made from
 */
export function withAges(sheet, ages) {
  return Object.entries(ages).reduce((so, [name, { born, on }]) => {
    if (so.columns.has(name))
      throw new PlainError(
        `${so.name} has a column ${shown(name)} already, so no other one can be made under that name.`,
      );
    const [from, to] = [born, on].map((column) => positionOf(so, column, true));
    const read = dateReader(so.rows.flatMap((row) => [row[from], row[to]]));
    if (!read.isClear)
      throw new PlainError(
        `${so.name}: is ${so.rows[0][to]} written with the month or with the day first? None of its dates tells. Save them as in 2024-07-31.`,
      );
    const rows = so.rows.map((row) => [...row, yearsBetween(read(row[from]), read(row[to]))]);
    if (rows.length > 0 && rows.every((row) => row.at(-1) === ""))
      throw new PlainError(
        `${so.name}: no age comes out of ${shown(born)} and ${shown(on)}. Do both hold dates, with all four digits of the year, and is the first one the date of birth?`,
      );
    return {
      ...so,
      rows,
      columns: new Map([...so.columns, [name, rows[0]?.length - 1]]),
      headings: [...(so.headings ?? so.columns.keys()), name],
    };
  }, sheet);
}
