// Runs the kit on real answers to a questionnaire that it was not made for: varicose veins. The ten
// hospitals with the most answers in the file play the desks.
//
//   node examples/veins/run.mjs [folder]     the folder for the results, or a new temporary one

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { play } from "../play.mjs";

const FILE = "fina-prom-eng-apr-10-mar-11-pre-post-ta12.csv"; // as NHS Digital published it

const [head, ...rows] = readFileSync(new URL(FILE, import.meta.url), "utf8")
  .trim()
  .split("\r\n");
const hospitals = [...Map.groupBy(rows, (row) => row.slice(0, row.indexOf(",")))];
const ten = hospitals.sort(([, a], [, b]) => b.length - a.length).slice(0, 10);

await play(
  {
    region: { id: "veins", name: "Ten hospitals, varicose veins" },
    desks: ten.map(([code, own]) => ({ code, name: `Hospital ${code}`, answers: [head, ...own, ""].join("\r\n") })),
    catalogue: fileURLToPath(new URL("catalogue.json", import.meta.url)),
    statement: "An example with public answers from 2010/11. The hospital has nothing to do with it.",
    ask: ["--question", "leisure", "--with", "now=4"],
  },
  process.argv[2],
);
