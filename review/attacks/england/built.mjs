// What the attacks in this folder have in common: our real desks, as "npm run data" and "npm run build" make
// them. An attacker has the hidden tables in dist/local. The records in data/raw are public, so here everybody
// can check whether an attack got it right. With answers that are not public, only the hospitals could.

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fromTableFile } from "../../../kit/lib/bytes.js";
import { valuesOf } from "../../../kit/lib/catalogue.js";
import { positionOf } from "../../../kit/lib/csv.js";
import { addUp, toCounts } from "../../../kit/lib/hide.js";
import { layoutOf } from "../../../kit/lib/layout.js";
import { tally } from "../../../kit/lib/tally.js";
import { firstOperations } from "../../../tools/records.mjs";

export const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
export const at = (...parts) => path.join(ROOT, ...parts);
export const json = (...parts) => JSON.parse(readFileSync(at(...parts), "utf8"));

if (!existsSync(at("dist", "local", "desks-north-east")) || !existsSync(at("data", "raw"))) {
  console.error('This attack needs our real desks. Run "npm run data" and "npm run build" first.');
  process.exit(1);
}

export const catalogue = json("shared", "catalogue", "catalogue.json");
export const desks = json("data", "desks.json");
export const regions = [...new Set(desks.map(({ region }) => region))];
export const SMALLEST = "north-east";
export const leavesOut = ({ leaveOut = [] }, code) => leaveOut.some((start) => code.startsWith(start));

/** One desk's hidden table, as anybody can download it. */
export const hidden = (region, code, id) =>
  fromTableFile(readFileSync(at("dist", "local", `desks-${region}`, code.toLowerCase(), "tables", `${id}.bin`)));

/** A region's total for a question, added up from the hidden tables of its desks. */
export const total = (region, id) =>
  toCounts(
    addUp(json("dist", "local", `desks-${region}`, "region.json").desks.map(({ code }) => hidden(region, code, id))),
  );

const sheets = await firstOperations(catalogue);

/** The public records of one operation: a list of sheets, only with the rows of these hospitals. */
export const recordsOf = (joint, codes, years) =>
  sheets
    .filter((sheet) => sheet.joint === joint && (!years || years.includes(sheet.year)))
    .map((sheet) => {
      const code = sheet.columns.get(catalogue.rows.deskColumn);
      return { ...sheet, rows: sheet.rows.filter((row) => codes.includes(row[code])) };
    });
export const years = [...new Set(sheets.map(({ year }) => year))].sort();
export const codesIn = (region) => desks.filter((desk) => desk.region === region).map(({ code }) => code);

/** What a direct count of the public records gives for these hospitals. */
export const truth = (question, codes, some) => [
  ...tally(
    catalogue,
    question,
    recordsOf(
      question.joint,
      codes.filter((code) => !leavesOut(question, code)),
      some,
    ),
  ),
];

/** What the cells of a question's table stand for, in their order: a list such as { now: "4", anxious: "yes", after: "1" }. */
export function cellsOf(question) {
  const { traits, levels } = layoutOf(catalogue, question);
  return [...traits, { name: "after", bins: levels }].reduce(
    (all, { name, bins }) => all.flatMap((way) => bins.map((bin) => ({ ...way, [name]: bin }))),
    [{}],
  );
}

/** A function that reads one trait from a record. The question says which column holds how it was before the operation. */
export function reader(name, question, sheet) {
  const trait = catalogue.traits[name];
  if (trait.countOf) {
    const places = trait.countOf.map((column) => positionOf(sheet, column));
    return (row) =>
      trait.bins[Math.min(trait.bins.length - 1, places.filter((place) => row[place] === trait.equals).length)];
  }
  const place = positionOf(sheet, trait.column ?? question.before),
    binOf = new Map(Object.entries(valuesOf(trait)).flatMap(([bin, values]) => values.map((value) => [value, bin])));
  return (row) => binOf.get(row[place]) ?? "?";
}

export const sum = (numbers) => numbers.reduce((all, number) => all + number, 0);
export const minus = (one, other) => one.map((number, i) => number - other[i]);
export const ones = (counts) => counts.filter((people) => people === 1).length;
export const inWords = (number) => number.toLocaleString("en-GB");
