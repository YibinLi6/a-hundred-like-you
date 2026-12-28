// Counting: from the rows of a CSV to a question's table. This happens at the desk, in private.

import { valuesOf } from "./catalogue.js";
import { positionOf, valuesIn } from "./csv.js";
import { MOST_IN_TOTAL } from "./hide.js";
import { layoutOf } from "./layout.js";
import { PlainError } from "./plain-error.js";
import { inEnglish } from "./text.js";

/** The most people one cell can hold. Half the range is kept free, so that noise can go below zero. */
const MOST_IN_CELL = 32_767;

/**
 * Keeps the rows the catalogue asks for, such as first-time operations only.
 *
 * :return: the sheet with these rows, and in `leftOut` what the others say instead, each { value, count }.
 *   One of them may be another spelling of what was asked for, so a desk has to hear of them
 */
export function rowsToCount(catalogue, sheet, code) {
  const { column, keep, deskColumn } = catalogue.rows ?? {};
  let { rows } = sheet,
    leftOut = [];
  if (column) {
    const at = positionOf(sheet, column);
    rows = rows.filter((row) => keep.includes(row[at]));
    leftOut = valuesIn(sheet, [column]).filter(({ value }) => !keep.includes(value));
  }
  // An export for several hospitals must not be counted by each of them.
  if (deskColumn && sheet.columns.has(deskColumn)) {
    const at = positionOf(sheet, deskColumn);
    const strangers = rows.filter((row) => row[at] !== code);
    if (strangers.length > 0) {
      throw new PlainError(
        `${strangers.length} rows of ${sheet.name} belong to other desks, such as "${strangers[0][at]}". A desk counts only its own answers: give ${code} a file with nothing else in it.`,
      );
    }
  }
  return { ...sheet, rows, leftOut };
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
  const most = mostIn(counts);
  if (most > MOST_IN_CELL)
    throw new PlainError(
      `${areAlike(most, question)} A table has room for ${inEnglish(MOST_IN_CELL)} such people. ${SPREAD}`,
    );
  return counts;
}

/**
 * Says why the total of a region may have no room for these counts, or null if it has room, however large
 * the other desks are. No desk knows the counts of the others. And a total past 65,535 starts again at 0
 * and looks like any small number. So each desk keeps to its share.
 *
 * :param roster: the region's list of desks
 */
export function noRoomFor(question, counts, roster) {
  const most = mostIn(counts),
    room = roomInTotal(roster),
    share = Math.floor(room / roster.desks.length);
  if (most <= share) return null;
  return `${areAlike(most, question)} The total of a region has room for ${inEnglish(room)} such people, so each of ${roster.desks.length} desks has room for ${inEnglish(share)}. A larger total can start again at 0 and look like a small number, and nobody would notice. ${SPREAD}`;
}

/** How many people one cell of a region's total can hold for sure. Noise may add some that are not there. */
export const roomInTotal = ({ noise }) => MOST_IN_TOTAL - 10 * noise;

const mostIn = (counts) => counts.reduce((most, count) => Math.max(most, count), 0);
const areAlike = (most, { id }) => `${inEnglish(most)} people here are alike in everything that "${id}" compares.`;
const SPREAD = "Compare people by one more trait, or count a shorter time.";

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
  const binOfValue = new Map(
    Object.entries(valuesOf(trait)).flatMap(([bin, values]) => values.map((value) => [value, bins.indexOf(bin)])),
  );
  const unanswered = bins.indexOf("?");
  return (row) => binOfValue.get(row[at]) ?? unanswered;
}
