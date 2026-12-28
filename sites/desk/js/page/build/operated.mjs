// How many new hips and knees there were at each hospital, by NHS England's own count. Only some of
// these people are in the records. research/participation.py reads the same files.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseCsv, positionOf } from "../../../../../kit/lib/csv.js";
import { sources } from "../../../../../tools/records.mjs";

/** First and repeat operations on both joints. For small numbers, the columns with the first ones alone are blanked out. */
const COUNT = "All Procedures - Total HES Procedures";

/** :return: a map from a hospital's code to its number of operations in all our years */
export async function countOperated(root) {
  const operated = new Map(),
    { years } = await sources();
  for (const year of years) {
    const name = `participation-${year}.csv`,
      sheet = { name, ...parseCsv(await readFile(path.join(root, "research", "data", name), "utf8")) };
    const [code, count] = ["Organisation Code", COUNT].map((column) => positionOf(sheet, column));
    for (const row of sheet.rows) operated.set(row[code], (operated.get(row[code]) ?? 0) + Number(row[count]));
  }
  return operated;
}
