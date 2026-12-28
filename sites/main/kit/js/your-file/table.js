// From the text of a file to a table with one name for each column. The kit reads a clean CSV and
// stops at everything else, which is right for a tool that counts patients. Here somebody only wants
// to try it, so the page puts right what can safely be put right, and says so each time.

import { columnsIn, inTheirWords, PlainError, sumsIn } from "../kit.js";

const SEPARATORS = { ";": "Semicolons", "\t": "Tabs", "|": "Upright strokes", ",": "Commas" };
const number = (value) => value.toLocaleString("en-GB");

/**
 * Reads a table.
 *
 * :return: { headings, rows, notes, spaced }. `rows` are lists of values without spaces around them. `spaced`
 *   is a list of { heading, raw, text } for those that had some, because the kit's command takes a file as it is
 */
export function tableOf(text) {
  const notes = [];
  const body = text.replace(/^\uFEFF/, "");
  // Excel writes the separator into the first line of some files.
  const told = body.match(/^"?sep=(.)"?[;,\t]*(\r\n|\n|\r)/i);
  const separator = told?.[1] ?? separatorOf(body);
  if (!separator)
    throw new PlainError(
      "We found only one column. A desk needs at least two: something people said, and what sets them apart.",
    );
  const lines = split(told ? body.slice(told[0].length) : body, separator);
  if (separator !== ",")
    notes.push(`${SEPARATORS[separator] ?? `Signs like ${separator}`} stand between the values, not commas.`);

  const filled = lines.filter(({ cells }) => cells.some((cell) => cell.trim() !== ""));
  const width = usual(filled.map(({ cells }) => cells.length));
  // Exports often begin with a title and a date. The table begins with the first line that is mostly full.
  const top = Math.max(
    0,
    filled.findIndex(({ cells }) => cells.filter((cell) => cell.trim() !== "").length > width / 2),
  );
  if (top > 0) notes.push(`The table starts at line ${filled[top].line}. What stands above it is left out.`);

  const [head, ...below] = filled.slice(top);
  if (below.length === 0) throw new PlainError("The file has column names, but no rows below them.");
  const sums = sumsIn(below.map(({ cells }) => cells)),
    people = below.filter((_, at) => sums.every((sum) => sum.at !== at));
  if (people.length === 0) throw new PlainError("The file has column names, but no rows below them.");
  const wide = widthOf(head.cells, people);
  const headings = namesOf(head.cells.slice(0, wide), notes);
  const { rows, spaced } = evenRows(people, wide, notes);
  refuseMissingNames(headings, rows);
  for (const { at, word } of sums)
    notes.push(
      `Line ${below[at].line} begins with "${word}" and has only numbers behind it. It holds sums and is no person, so it is left out.`,
    );

  const empty = lines.length - filled.length;
  if (empty > 0) notes.push(empty === 1 ? "One empty line is left out." : `${number(empty)} empty lines are left out.`);
  return { headings, rows, notes, spaced: spaced.map(({ at, ...value }) => ({ heading: headings[at], ...value })) };
}

/** The sign that cuts the first lines most evenly. A tie goes to the rarer sign: commas are also in numbers. */
function separatorOf(text) {
  const start = text.slice(0, 100_000);
  let best = null,
    most = 0;
  for (const separator of Object.keys(SEPARATORS)) {
    const widths = split(start, separator, 60)
      .map(({ cells }) => cells.length)
      .filter((width, i, all) => width > 1 || all.length > 1);
    const width = usual(widths.filter((width) => width > 1));
    const share = widths.filter((each) => each === width).length / widths.length;
    if (width > 1 && share > most) [best, most] = [separator, share];
  }
  return best;
}

/** Cuts text into lines of values. Quotes may hold separators, line breaks and doubled quotes. */
function split(text, separator, enough = Infinity) {
  const lines = [];
  let cells = [],
    value = "",
    quoted = false,
    line = 1,
    start = 1,
    opened = 1;
  const endLine = () => {
    lines.push({ line: start, cells: [...cells, value] });
    cells = [];
    value = "";
  };
  for (let i = 0; i < text.length && lines.length < enough; i += 1) {
    const sign = text[i];
    if (sign === "\n" || (sign === "\r" && text[i + 1] !== "\n")) line += 1;
    if (quoted) {
      if (sign !== '"') value += sign;
      else if (text[i + 1] === '"') {
        value += '"';
        i += 1;
      } else quoted = false;
    } else if (sign === '"' && value.trim() === "") {
      quoted = true;
      value = "";
      opened = line;
    } else if (sign === separator) {
      cells.push(value);
      value = "";
    } else if (sign === "\n") {
      endLine();
      start = line;
    } else if (sign === "\r") {
      if (text[i + 1] !== "\n") {
        endLine();
        start = line;
      }
    } else value += sign;
  }
  if (quoted && enough === Infinity) {
    throw new PlainError(
      `A quotation mark opens in line ${opened} and never closes, so everything after it reads as one answer. Please mend that line.`,
    );
  }
  if (value !== "" || cells.length > 0) endLine();
  return lines;
}

/** The number that comes up most often. */
function usual(numbers) {
  const times = new Map();
  for (const each of numbers) times.set(each, (times.get(each) ?? 0) + 1);
  return [...times].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? 0;
}

const isBlank = (cell) => cell === undefined || cell.trim() === "";
const withoutSpaces = (cell) => cell.replace(/\s+/g, " ").trim();

/** Columns at the right end without a name and without a single value do not exist. */
function widthOf(head, below) {
  let wide = head.length;
  while (wide > 1 && isBlank(head[wide - 1]) && below.every(({ cells }) => isBlank(cells[wide - 1]))) wide -= 1;
  return wide;
}

function namesOf(cells, notes) {
  const seen = new Map();
  return cells.map((cell, i) => {
    const name = withoutSpaces(cell);
    if (name === "") {
      notes.push(`Column ${i + 1} has no name. We call it "Column ${i + 1}".`);
      return `Column ${i + 1}`;
    }
    const times = (seen.get(name) ?? 0) + 1;
    seen.set(name, times);
    if (times === 1) return name;
    notes.push(`More than one column is called "${name}". We call column ${i + 1} "${name} (${times})".`);
    return `${name} (${times})`;
  });
}

function evenRows(lines, wide, notes) {
  const uneven = [],
    rows = [],
    spaced = new Map();
  for (const { line, cells } of lines) {
    if (cells.length < wide || cells.slice(wide).some((cell) => cell.trim() !== "")) uneven.push(line);
    else
      rows.push(
        cells.slice(0, wide).map((raw, at) => {
          const text = withoutSpaces(raw);
          if (text !== raw) spaced.set(`${at} ${raw}`, { at, raw, text });
          return text;
        }),
      );
  }
  if (uneven.length > lines.length / 5) {
    throw new PlainError(
      `Too many rows don't fit the column names: ${number(uneven.length)} of ${number(lines.length)} have too many or too few values. The first is line ${uneven[0]}. Often an answer holds a separator itself. Such an answer needs quotation marks around it.`,
    );
  }
  if (uneven.length === 1) notes.push(`Line ${uneven[0]} has too many or too few values, so it is left out.`);
  if (uneven.length > 1)
    notes.push(
      `${number(uneven.length)} rows have too many or too few values, so they are left out. The first is line ${uneven[0]}.`,
    );
  return { rows, spaced: [...spaced.values()] };
}

/** If the "names" are answers that come up again below them, the file has no line with names. */
function refuseMissingNames(headings, rows) {
  const again = headings.filter((name, i) => rows.slice(0, 500).filter((row) => row[i] === name).length > 1);
  if (again.length > 1 && again.length >= headings.length / 3) {
    throw new PlainError(
      `The first line holds answers, not names: "${again[0]}" comes up again further down. Add a first line with a name for each column.`,
    );
  }
}

/** The table under the names that the kit goes by. */
export const sheetOf = ({ headings, rows }) => ({
  name: "your file",
  columns: new Map(headings.map((heading, i) => [heading, i])),
  rows,
});

/**
 * What a desk needs of the visitor's file, and no more: the columns that the catalogue reads, in its own
 * words. Names and dates of birth stay behind. Every program for a desk can read this CSV.
 */
export function answersFor(catalogue, table, words) {
  const { columns, rows } = inTheirWords(sheetOf(table), words),
    headings = [...columnsIn(catalogue).keys()].filter((name) => columns.has(name));
  const places = headings.map((name) => columns.get(name));
  return toCsv({ headings, rows: rows.map((row) => places.map((at) => row[at])) });
}

/**
 * The visitor's words for the kit's command. It reads the file as it is, so it also has to hear that
 * "no trouble " with a space behind it is "no trouble", which rows belong together, and what an age is made from.
 */
export function wordsForTheFile(catalogue, { spaced, visits, ages = {} }, { columns, answers }) {
  const all = [...columnsIn(catalogue).keys()].map((name) => {
    const own = spaced
      .filter(({ heading }) => heading === (columns[name] ?? name))
      .map(({ raw, text }) => [raw, answers[name]?.[text] ?? text]);
    return [name, { ...answers[name], ...Object.fromEntries(own) }];
  });
  const read = new Set(all.map(([name]) => columns[name] ?? name)),
    needed = Object.entries(ages).filter(([name]) => read.has(name));
  return {
    ...(visits && { visits }),
    ...(needed.length > 0 && { ages: Object.fromEntries(needed) }),
    columns,
    answers: Object.fromEntries(all.filter(([, meant]) => Object.keys(meant).length > 0)),
  };
}

const quoted = (value) => (/[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);
export const toCsv = ({ headings, rows }) =>
  [headings, ...rows].map((row) => `${row.map(quoted).join(",")}\r\n`).join("");
