// Counting: from the rows of a CSV to a question's table. This happens at the desk, in private.

import { layoutOf } from "./layout.js";
import { PlainError } from "./plain-error.js";

/** The most people one cell can hold. Half the range is kept free, so that noise can go below zero. */
const MOST_IN_CELL = 32_767;
/** With more columns than this, naming them all in a message helps nobody. */
const MOST_TO_LIST = 20;

/** Keeps the rows the catalogue asks for, such as first-time operations only. */
export function rowsToCount(catalogue, sheet, code) {
  const { column, keep, deskColumn } = catalogue.rows ?? {};
  let { rows } = sheet;
  if (column) {
    const at = positionOf(sheet, column);
    rows = rows.filter((row) => keep.includes(row[at]));
  }
  // An export for several hospitals must not be counted by each of them.
  if (deskColumn && sheet.columns.has(deskColumn)) {
    const at = sheet.columns.get(deskColumn);
    const strangers = rows.filter((row) => row[at] !== code);
    if (strangers.length > 0) {
      throw new PlainError(`${strangers.length} rows of ${sheet.name} belong to other desks, such as "${strangers[0][at]}". A desk counts only its own answers: give ${code} a file with nothing else in it.`);
    }
  }
  return { ...sheet, rows };
}

/** One question's table: how many people fall in each cell. People who did not answer are not in it. */
export function tally(catalogue, question, sheets) {
  const layout = layoutOf(catalogue, question);
  const counts = new Uint32Array(layout.size);
  for (const sheet of sheets) {
    const after = positionOf(sheet, question.after);
    const levels = new Map(question.levels.map((level, i) => [level, i]));
    const binOf = question.traits.map((name) => binReader(catalogue.traits[name], question, sheet));
    for (const row of sheet.rows) {
      const level = levels.get(row[after]);
      if (level === undefined) continue;
      const group = binOf.reduce((sum, read, i) => sum * layout.traits[i].bins.length + read(row), 0);
      counts[group * levels.size + level] += 1;
    }
  }
  if (counts.some((count) => count > MOST_IN_CELL)) {
    throw new PlainError(`Question "${question.id}" has more than ${MOST_IN_CELL} people in one cell, which is more than the format can hold.`);
  }
  return counts;
}

/** A function that says in which bin a row belongs. */
function binReader(trait, question, sheet) {
  const { bins } = trait;
  if (trait.countOf) {
    const places = trait.countOf.map((column) => positionOf(sheet, column));
    const most = bins.length - 1;
    return (row) => {
      const count = places.filter((at) => row[at] === trait.equals).length;
      const bin = bins.indexOf(String(count));
      return bin >= 0 ? bin : most; // the last bin is open-ended, such as "2+"
    };
  }
  // A trait without a column of its own is the same question, asked before treatment.
  const at = positionOf(sheet, trait.column ?? question.before);
  const map = trait.map ?? Object.fromEntries(bins.map((bin) => [bin, [bin]]));
  const binOfValue = new Map(Object.entries(map).flatMap(([bin, values]) => values.map((value) => [value, bins.indexOf(bin)])));
  const unanswered = bins.indexOf("?");
  return (row) => binOfValue.get(row[at]) ?? unanswered;
}

function positionOf(sheet, column) {
  const at = sheet.columns.get(column);
  if (at !== undefined) return at;
  const names = [...sheet.columns.keys()];
  const known = names.length > MOST_TO_LIST ? "" : ` The file has: ${names.join(" | ")}.`;
  throw new PlainError(`${sheet.name} has no column "${column}". Check the spelling in the catalogue against the first line of the file.${known}`);
}
