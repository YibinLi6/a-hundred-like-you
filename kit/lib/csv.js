import { PlainError } from "./plain-error.js";
import { sumsIn } from "./sums.js";
import { howMany } from "./text.js";

/** What can stand between two values. If two of them fit alike, the first one is right: commas are in texts, too. */
const SEPARATORS = { "\t": "tabs", ";": "semicolons", ",": "commas" };
/** So many rows are enough to tell which one it is. */
const A_FEW = 50;
/** With more columns than this, naming them all in a message helps nobody. */
const MOST_TO_LIST = 20;

/**
 * Reads a CSV export: commas, semicolons or tabs between the values, quotes around values that need
 * them, any line ending.
 *
 * :return: { columns, repeated, rows, separator, sums }. `columns` maps a heading to its position,
 *   `repeated` is a set of the headings that more than one column has, and `separator` is "commas",
 *   "semicolons" or "tabs". `sums` are the lines that hold sums, each { row, word }. They are not in `rows`
 */
export function parseCsv(text) {
  const separator = separatorIn(text);
  const { rows, isCut } = split(text, separator);
  if (isCut) throw new PlainError("The CSV ends inside a quoted value. Export it again: it may have been cut short.");
  const first = rows.findIndex(isFilled);
  if (first < 0) throw new PlainError("The CSV is empty. It needs a first line with the column names.");
  const headings = rows[first].map((heading) => heading.trim());
  const uneven = rows.findIndex((cells, i) => i > first && isFilled(cells) && cells.length !== headings.length);
  if (uneven >= 0) {
    const between = SEPARATORS[separator];
    throw new PlainError(
      `Row ${uneven + 1} of the CSV has ${howMany(rows[uneven].length, "value")}, but the first line names ${headings.length} columns, with ${between} between them. Look at that row. A value with ${between} in it needs quotation marks around it.`,
    );
  }
  const below = rows
    .map((cells, i) => ({ cells, row: i + 1 }))
    .slice(first + 1)
    .filter(({ cells }) => isFilled(cells));
  const sums = sumsIn(below.map(({ cells }) => cells));
  return {
    columns: new Map(headings.map((heading, i) => [heading, i])),
    repeated: new Set(headings.filter((heading, i) => headings.indexOf(heading) !== i)),
    rows: below.filter((_, at) => sums.every((sum) => sum.at !== at)).map(({ cells }) => cells),
    separator: SEPARATORS[separator],
    sums: sums.map(({ at, word }) => ({ row: below[at].row, word })),
  };
}

/**
 * Where a column stands.
 *
 * :param sheet: what parseCsv returns, with a `name` for the messages. `headings` are the names to choose
 *   from, if they are not simply all of them
 * :param isOwn: the name comes from the file with the desk's own words, and not from the catalogue
 */
export function positionOf({ name, columns, repeated, headings = [...columns.keys()] }, column, isOwn = false) {
  const asks = isOwn ? "the file with your own words names it" : "the catalogue asks for it";
  if (repeated?.has(column)) {
    throw new PlainError(
      `${name} has more than one column "${column}", and ${asks}. Keep the right one, and give the others another name in the first line of the file.`,
    );
  }
  const at = columns.get(column);
  if (at !== undefined) return at;
  const known = headings.length > MOST_TO_LIST ? "" : ` The file has: ${headings.join(" | ")}.`;
  if (isOwn) throw new PlainError(`${name} has no column "${column}", but ${asks}.${known}`);
  throw new PlainError(
    `${name} has no column "${column}", and the catalogue asks for it. The catalogue is the same for all desks. So if your file has another name for this column, write that down in a file with your own words, and give it with --words. README.md shows how.${known}`,
  );
}

/** Every value in these columns once, with the number of times it is there. The most frequent comes first. */
export function valuesIn(sheet, columns) {
  const times = new Map();
  for (const at of columns.map((column) => positionOf(sheet, column))) {
    for (const row of sheet.rows) times.set(row[at], (times.get(row[at]) ?? 0) + 1);
  }
  return [...times].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count);
}

/**
 * The separator stands in the first line. But a heading can hold a comma as well, and then more than
 * one could be it. The right one cuts the rows below into just as many values.
 */
function separatorIn(text) {
  const tries = Object.keys(SEPARATORS).map((separator) => {
    const [headings = [], ...below] = split(text, separator, A_FEW).rows.filter(isFilled);
    return {
      separator,
      width: headings.length,
      fitting: below.filter((cells) => cells.length === headings.length).length,
    };
  });
  const [best] = tries.filter(({ width }) => width > 1).sort((a, b) => b.fitting - a.fitting || b.width - a.width);
  return best?.separator ?? ",";
}

/** Cuts a text into rows of values, at most `most` of them. `isCut` says that it ended inside quotes. */
function split(text, separator, most = Infinity) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;
  const endRow = () => {
    row.push(value);
    rows.push(row);
    row = [];
    value = "";
  };
  // Spreadsheets often put an invisible byte order mark in front of the first heading.
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length && rows.length < most; i += 1) {
    const character = text[i];
    if (quoted) {
      if (character !== '"') value += character;
      else if (text[i + 1] === '"') {
        value += '"';
        i += 1;
      } // two quotes stand for one
      else quoted = false;
    } else if (character === '"' && value === "") quoted = true;
    else if (character === separator) {
      row.push(value);
      value = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[i + 1] === "\n") i += 1;
      endRow();
    } else value += character;
  }
  if (value !== "" || row.length > 0) endRow();
  return { rows, isCut: quoted };
}

/** An empty line is not a row. Excel writes one as nothing but separators. */
const isFilled = (cells) => cells.some((cell) => cell.trim() !== "");
