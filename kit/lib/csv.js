import { PlainError } from "./plain-error.js";

/**
 * Reads a CSV export: commas between values, quotes around values that need them, any line ending.
 * Returns { columns, rows }, where columns maps a heading to its position.
 */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = "";
  let quoted = false;
  // Spreadsheets often put an invisible byte order mark in front of the first heading.
  for (let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; i < text.length; i += 1) {
    const character = text[i];
    if (quoted) {
      if (character !== '"') value += character;
      else if (text[i + 1] === '"') { value += '"'; i += 1; } // two quotes stand for one
      else quoted = false;
    } else if (character === '"' && value === "") quoted = true;
    else if (character === ",") { row.push(value); value = ""; }
    else if (character === "\n" || character === "\r") {
      if (character === "\r" && text[i + 1] === "\n") i += 1;
      row.push(value);
      rows.push(row);
      row = [];
      value = "";
    } else value += character;
  }
  if (quoted) throw new PlainError("The CSV ends inside a quoted value. Export it again: it may have been cut short.");
  if (value !== "" || row.length > 0) rows.push([...row, value]);

  const filled = rows.filter((cells) => cells.length > 1 || cells[0] !== "");
  const headings = filled.shift() ?? [];
  if (headings.length === 0) throw new PlainError("The CSV is empty. It needs a first line with the column names.");
  const uneven = filled.findIndex((cells) => cells.length !== headings.length);
  if (uneven >= 0) {
    throw new PlainError(`Row ${uneven + 2} of the CSV has ${filled[uneven].length} values, but the first line names ${headings.length} columns. Export it again with commas between the values.`);
  }
  return { columns: new Map(headings.map((heading, i) => [heading.trim(), i])), rows: filled };
}
