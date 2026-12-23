import { readFile } from "node:fs/promises";
import { parseCsv } from "../kit/lib/csv.js";
import { inRoot, readJson, sha256 } from "./files.mjs";

/** The four files from NHS England as sheets for counting, with first-time operations only. */
export async function firstOperations(catalogue) {
  const { files } = await readJson(inRoot("tools", "sources.json"));
  return Promise.all(files.map(async ({ file, joint, year, sha256: expected }) => {
    const text = await readRecords(file, expected);
    const { columns, rows } = parseCsv(text);
    const { column, keep } = catalogue.rows;
    const at = columns.get(column);
    return { name: file, joint, year, columns, rows: rows.filter((row) => keep.includes(row[at])) };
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
