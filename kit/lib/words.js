// A desk's own words. All desks of a region share one catalogue, so nobody can change it to fit one
// hospital's file. Instead, a desk says which of its own columns and answers are meant.

import { valuesOf } from "./catalogue.js";
import { positionOf } from "./csv.js";
import { PlainError } from "./plain-error.js";
import { shown } from "./text.js";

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
    columns.set(name, { answers: both(known.answers, answers), none: both(known.none, none), hasOthers: known.hasOthers && hasOthers, isOptional: false });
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
  if (rows.deskColumn && !columns.has(rows.deskColumn)) columns.set(rows.deskColumn, { answers: null, none: [], hasOthers: true, isOptional: true });
  return columns;
}

/**
 * Reads the file with a desk's own words:
 *
 *   { "columns": { "Stairs, after": "Treppe nachher" },
 *     "answers": { "Stairs, after": { "kein Problem": "no trouble", "9": "" } } }
 *
 * On the left are the catalogue's columns, and below "answers" the desk's own answers. An empty text
 * stands for no answer.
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
  const { columns = {}, answers = {} } = isList(words) ? words : {};
  if (!isList(words) || !areTexts(columns) || !isList(answers) || !Object.values(answers).every(areTexts)) {
    throw wrong('needs "columns", "answers" or both, with every name and every answer in quotation marks. README.md has an example.');
  }
  const known = columnsIn(catalogue);
  for (const name of [...Object.keys(columns), ...Object.keys(answers)]) {
    if (!known.has(name)) throw wrong(`names the column ${shown(name)}, which is not in the catalogue. On the left stand the catalogue's own names: ${[...known.keys()].map(shown).join(", ")}.`);
  }
  const own = Object.values(columns), twice = own.find((name, i) => own.indexOf(name) !== i);
  if (twice !== undefined) throw wrong(`gives your column ${shown(twice)} two names. Each column can stand for one only.`);
  for (const [name, meant] of Object.entries(answers)) {
    const { answers: list } = known.get(name);
    const odd = Object.values(meant).find((answer) => answer !== "" && list && !list.includes(answer));
    if (odd !== undefined) throw wrong(`says ${shown(odd)} for the column ${shown(name)}, but the catalogue has only ${list.map(shown).join(", ")}. The catalogue's answer stands on the right.`);
  }
  return { columns, answers };
}

/**
 * A file's rows in the words of the catalogue.
 *
 * :param sheet: what parseCsv returns, with a `name` for the messages. If it holds one `joint` of several,
 *   it may lack columns that another file has
 * :return: the same with other names for the columns and other answers. `renamed` says how many of each
 */
export function inTheirWords(sheet, { columns, answers }) {
  const places = new Map(sheet.columns), repeated = new Set(sheet.repeated);
  const isHere = (name) => !sheet.joint || places.has(name);
  const named = Object.entries(columns).filter(([, own]) => isHere(own));
  for (const [name, own] of named) {
    places.set(name, positionOf(sheet, own));
    repeated.delete(name);
  }
  const meant = Object.entries(answers).filter(([name]) => isHere(name)).map(([name, list]) => [positionOf({ ...sheet, columns: places, repeated }, name), new Map(Object.entries(list))]);
  const rows = meant.length === 0 ? sheet.rows : sheet.rows.map((row) => {
    const other = [...row];
    for (const [at, words] of meant) other[at] = words.get(row[at]) ?? row[at];
    return other;
  });
  return { ...sheet, columns: places, repeated, rows, renamed: { columns: named.length, answers: meant.reduce((sum, [, words]) => sum + words.size, 0) } };
}
