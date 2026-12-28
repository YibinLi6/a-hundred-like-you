// A desk's own words. All desks of a region share one catalogue, so nobody can change it to fit one
// hospital's file. Instead, a desk says which of its own columns and answers are meant.

import { withAges } from "./ages.js";
import { valuesOf } from "./catalogue.js";
import { positionOf } from "./csv.js";
import { PlainError } from "./plain-error.js";
import { shown } from "./text.js";
import { onePerPatient } from "./visits.js";

/**
 * Every column that a catalogue reads, and the answers it knows there.
 *
 * :return: a Map from the name of the column to { answers, none, hasOthers, isOptional }. `answers` is a
 *   list, or null for a column whose values are not answers. `none` lists what the catalogue itself counts
 *   as no answer there. With `hasOthers`, a value that is in neither list is no slip: these people are not
 *   asked for, or have not got what is counted. A desk's file may lack an optional column
 */
export function columnsIn({ rows = {}, traits = {}, noAnswer = [], questions }) {
  const columns = new Map();
  const add = (name, answers, { none = [], hasOthers = false } = {}) => {
    const known = columns.get(name) ?? { answers: [], none: ["", "?", ...noAnswer], hasOthers };
    const both = (list, more) => [...new Set([...list, ...more])];
    columns.set(name, {
      answers: both(known.answers, answers),
      none: both(known.none, none),
      hasOthers: known.hasOthers && hasOthers,
      isOptional: false,
    });
  };
  for (const { after, before, levels, traits: names } of questions) {
    add(after, levels);
    for (const { column, countOf, equals, ...trait } of names.map((name) => traits[name])) {
      const { "?": none, ...groups } = countOf ? {} : valuesOf(trait);
      if (countOf) countOf.forEach((each) => add(each, [equals], { hasOthers: true }));
      else add(column ?? before, Object.values(groups).flat(), { none });
    }
  }
  if (rows.column) add(rows.column, rows.keep, { hasOthers: true });
  if (rows.deskColumn && !columns.has(rows.deskColumn))
    columns.set(rows.deskColumn, { answers: null, none: [], hasOthers: true, isOptional: true });
  return columns;
}

/**
 * Reads the file with a desk's own words:
 *
 *   { "columns": { "Stairs, after": "Treppe nachher" },
 *     "answers": { "Stairs, after": { "kein Problem": "no trouble", "9": "" } } }
 *
 * On the left are the catalogue's columns, and below "answers" the desk's own answers. An empty text
 * stands for no answer. Two more parts are for files that need more than other names:
 *
 *   "visits": { "patient": "MRN", "column": "Survey", "before": "Pre-op", "after": "1 year" }
 *   "ages": { "Age": { "born": "Date of birth", "on": "Date of surgery" } }
 *
 * The first is for a file with several rows for one patient, as visits.js explains, and the second one makes
 * a column out of two dates, as ages.js does. Both come before the names, so "columns" can name what they make.
 */
export function parseWords(text, catalogue) {
  let words;
  try {
    words = JSON.parse(text);
  } catch (error) {
    throw new PlainError(`The file with your own words is not valid JSON: ${error.message}`);
  }
  const wrong = (what) => new PlainError(`The file with your own words ${what}`);
  const isList = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
  const areTexts = (value) => isList(value) && Object.values(value).every((entry) => typeof entry === "string");
  const { columns = {}, answers = {}, visits = null, ages = {} } = isList(words) ? words : {};
  if (!isList(words) || !areTexts(columns) || !isList(answers) || !Object.values(answers).every(areTexts)) {
    throw wrong(
      'needs "columns", "answers" or both, with every name and every answer in quotation marks. README.md has an example.',
    );
  }
  const has = (value, names) =>
    areTexts(value) && names.every((name) => value[name]) && Object.keys(value).length === names.length;
  if (visits && !has(visits, ["patient", "column", "before", "after"]))
    throw wrong(
      'needs four things under "visits": "patient", "column", "before" and "after". README.md has an example.',
    );
  if (visits?.before === visits?.after && visits) throw wrong(`says ${shown(visits.before)} for before and for after.`);
  if (!isList(ages) || !Object.values(ages).every((age) => has(age, ["born", "on"])))
    throw wrong('needs two columns with dates for each entry under "ages": "born" and "on". README.md has an example.');
  const known = columnsIn(catalogue);
  for (const name of [...Object.keys(columns), ...Object.keys(answers)]) {
    if (!known.has(name))
      throw wrong(
        `names the column ${shown(name)}, which is not in the catalogue. On the left stand the catalogue's own names: ${[...known.keys()].map(shown).join(", ")}.`,
      );
  }
  const own = Object.values(columns),
    twice = own.find((name, i) => own.indexOf(name) !== i);
  if (twice !== undefined)
    throw wrong(`gives your column ${shown(twice)} two names. Each column can stand for one only.`);
  for (const [name, meant] of Object.entries(answers)) {
    const { answers: list } = known.get(name);
    const odd = Object.values(meant).find((answer) => answer !== "" && list && !list.includes(answer));
    if (odd !== undefined)
      throw wrong(
        `says ${shown(odd)} for the column ${shown(name)}, but the catalogue has only ${list.map(shown).join(", ")}. The catalogue's answer stands on the right.`,
      );
  }
  return { columns, answers, visits, ages };
}

/**
 * A file's rows in the words of the catalogue.
 *
 * :param sheet: what parseCsv returns, with a `name` for the messages. If it holds one `joint` of several,
 *   it may lack columns that another file has
 * :return: the same with other names for the columns and other answers. `renamed` says how many of each,
 *   `together` what became of the rows if a patient had several, and `made` which ages were made from what
 */
export function inTheirWords(whole, { columns, answers, visits = null, ages = {} }) {
  const hasAll = (sheet, names) => !whole.joint || names.every((name) => sheet.columns.has(name));
  const people = visits && hasAll(whole, [visits.patient, visits.column]) ? onePerPatient(whole, visits) : whole;
  const made = Object.fromEntries(Object.entries(ages).filter(([, { born, on }]) => hasAll(people, [born, on])));
  const sheet = withAges(people, made);
  const places = new Map(sheet.columns),
    repeated = new Set(sheet.repeated);
  const isHere = (name) => !sheet.joint || places.has(name);
  const named = Object.entries(columns).filter(([, own]) => isHere(own));
  for (const [name, own] of named) {
    places.set(name, positionOf(sheet, own, true));
    repeated.delete(name);
  }
  const meant = Object.entries(answers)
    .filter(([name]) => isHere(name))
    .map(([name, list]) => [positionOf({ ...sheet, columns: places, repeated }, name), new Map(Object.entries(list))]);
  const rows =
    meant.length === 0
      ? sheet.rows
      : sheet.rows.map((row) => {
          const other = [...row];
          for (const [at, words] of meant) other[at] = words.get(row[at]) ?? row[at];
          return other;
        });
  return {
    ...sheet,
    columns: places,
    repeated,
    rows,
    made,
    renamed: { columns: named.length, answers: meant.reduce((sum, [, words]) => sum + words.size, 0) },
  };
}
