import { readFile } from "node:fs/promises";
import { parseCsv } from "../kit/lib/csv.js";
import { inRoot, readJson, sha256 } from "./files.mjs";

/**
 * What tools/sources.json says, and which years that makes.
 *
 * :return: { files, publisher, licence, releasePage, years, from, to }, such as ["2022-23", "2023-24"],
 *   "April 2022" and "March 2024" for the last three
 */
export async function sources() {
  const list = await readJson(inRoot("tools", "sources.json"));
  const years = [...new Set(list.files.map(({ year }) => year))].sort();
  return { ...list, years, from: `April ${years[0].slice(0, 4)}`, to: `March 20${years.at(-1).slice(5)}` };
}

/** The files from NHS England as sheets for counting, with first-time operations only. */
export async function firstOperations(catalogue) {
  const { files } = await sources();
  return Promise.all(files.map(async ({ file, joint, year, sha256: expected }) => {
    const sheet = parseCsv(await readRecords(file, expected));
    const { column, keep } = catalogue.rows;
    const at = sheet.columns.get(column);
    return { ...sheet, name: file, joint, year, rows: sheet.rows.filter((row) => keep.includes(row[at])) };
  }));
}

/** One source file as text. It must be exactly the file that all our numbers were made from. */
export async function readRecords(file, expected) {
  const text = await readFile(inRoot("data", "raw", file), "utf8").catch(() => {
    throw new Error(`data/raw/${file} is not there. Run "npm run data" first.`);
  });
  if (sha256(text) !== expected) throw new Error(`data/raw/${file} is not the file we expect. Delete it and run "npm run data".`);
  return text;
}

/** Which desk a row belongs to. */
export const deskOf = (catalogue) => (row, sheet) => row[sheet.columns.get(catalogue.rows.deskColumn)];
