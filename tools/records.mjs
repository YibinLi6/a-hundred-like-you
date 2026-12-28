import { readFile } from "node:fs/promises";
import { parseCsv, positionOf } from "../kit/lib/csv.js";
import { inRoot, readJson, sha256 } from "./files.mjs";

/**
 * What tools/sources.json says, and which years that makes.
 *
 * :return: { files, publisher, licence, releasePage, published, years, from, to }, such as
 *   ["2022-23", "2023-24"], "April 2022" and "March 2024" for the last three. `published` is the day
 *   on which the newest of the files came out
 */
export async function sources() {
  const list = await readJson(inRoot("tools", "sources.json"));
  const years = [...new Set(list.files.map(({ year }) => year))].sort();
  return { ...list, years, from: `April ${years[0].slice(0, 4)}`, to: `March 20${years.at(-1).slice(5)}` };
}

/** The files from NHS England as sheets for counting, with first-time operations only. */
export async function firstOperations(catalogue) {
  const { files } = await sources();
  return Promise.all(
    files.map(async ({ file, joint, year, sha256: expected }) => {
      const sheet = parseCsv(await readRecords(file, expected));
      const { column, keep } = catalogue.rows;
      const at = sheet.columns.get(column);
      return { ...sheet, name: file, joint, year, rows: sheet.rows.filter((row) => keep.includes(row[at])) };
    }),
  );
}

/** One source file as text. It must be exactly the file that all our numbers were made from. */
export async function readRecords(file, expected) {
  const text = await readFile(inRoot("data", "raw", file), "utf8").catch(() => {
    throw new Error(`data/raw/${file} is not there. Run "npm run data" first.`);
  });
  if (sha256(text) !== expected)
    throw new Error(`data/raw/${file} is not the file we expect. Delete it and run "npm run data".`);
  return text;
}

/** What stands in a column of these files that NHS England has blanked out. */
const BLANK = "*";

/**
 * Whether NHS England has blanked out a person's age and sex. In each of its files it does so where
 * five or fewer people of one hospital share both of them, and for a few more, so that nobody can
 * work these out from the rest. Its footnotes to the files call this disclosure control.
 */
const isBlanked = (row, sheet) => ["Age Band", "Gender"].every((column) => row[positionOf(sheet, column)] === BLANK);

/** How old somebody was, to the ten years that the records give: 60 for "60 to 69". Null where it is blanked out. */
export function ageOf(row, sheet) {
  const band = row[positionOf(sheet, "Age Band")];
  return band === BLANK ? null : Number.parseInt(band, 10);
}

/** Which desk a row belongs to. */
export const deskOf = (catalogue) => (row, sheet) => row[sheet.columns.get(catalogue.rows.deskColumn)];

/** For each desk how many people were operated on there, and how many of them are blanked out: code > { people, blanked }. */
export function peopleAt(catalogue, sheets) {
  const codeOf = deskOf(catalogue);
  const desks = new Map();
  for (const sheet of sheets) {
    for (const row of sheet.rows) {
      const { people, blanked } = desks.get(codeOf(row, sheet)) ?? { people: 0, blanked: 0 };
      desks.set(codeOf(row, sheet), { people: people + 1, blanked: blanked + isBlanked(row, sheet) });
    }
  }
  return desks;
}
