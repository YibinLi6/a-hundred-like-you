// The forty tables of one of our own desks, without any key.
//
//   node review/attacks/england/late-desk.mjs         our desk for The Newcastle upon Tyne Hospitals (RTD)
//   node review/attacks/england/late-desk.mjs RXP     or another desk of the North East
//
// The first round is what the twelve desks of the North East have in dist/local. Then one of them is said to be
// late, and the eleven others start again without it, with new keys and a new list. That second round is made
// here with the build's own code, in a temporary folder. First total minus second total is the missing table.

import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fromTableFile } from "../../../kit/lib/bytes.js";
import { addUp, toCounts } from "../../../kit/lib/hide.js";
import { buildRegion } from "../../../tools/build-desks.mjs";
import { sources } from "../../../tools/records.mjs";
import { at, catalogue, codesIn, desks, inWords, minus, ones, SMALLEST, sum, total, truth } from "./built.mjs";

const late = process.argv[2] ?? "RTD",
  { name: lateName } = desks.find(({ code }) => code === late);
const home = mkdtempSync(path.join(tmpdir(), "attack-"));
process.once("exit", () => rmSync(home, { recursive: true, force: true }));

// Each hospital has its own answers, as in tools/build-desks.mjs.
const { files } = await sources(),
  answers = new Map(codesIn(SMALLEST).map((code) => [code, []]));
for (const { file, joint, year } of files) {
  const [head, ...lines] = readFileSync(at("data", "raw", file), "utf8")
      .split(/\r?\n/)
      .filter(Boolean),
    place = head.split(",").indexOf(catalogue.rows.deskColumn);
  for (const [code, own] of Map.groupBy(lines, (line) => line.split(",")[place]))
    answers.get(code)?.push({ joint, name: `${joint}-${year}.csv`, text: [head, ...own, ""].join("\n") });
}
const others = desks.filter(({ code, region }) => region === SMALLEST && code !== late);
const site = path.join(home, "second-round");
await buildRegion({
  region: { id: SMALLEST, name: "North East" },
  edition: "proms-2022-25",
  kit: "now",
  catalogueFile: at("shared", "catalogue", "catalogue.json"),
  agreement: path.join(home, "list"),
  site,
  desks: others.map(({ code, name }) => ({
    code,
    name,
    home: path.join(home, "hospitals", code),
    answers: answers.get(code),
  })),
});

let right = 0,
  cells = 0,
  alone = 0,
  people = 0;
for (const question of catalogue.questions) {
  const second = toCounts(
    addUp(
      others.map(({ code }) =>
        fromTableFile(readFileSync(path.join(site, code.toLowerCase(), "tables", `${question.id}.bin`))),
      ),
    ),
  );
  const missing = minus(total(SMALLEST, question.id), second),
    really = truth(question, [late]);
  right += missing.filter((number, cell) => number === really[cell]).length;
  cells += missing.length;
  alone += ones(missing);
  people = Math.max(people, sum(missing));
}
console.log(`${lateName} (${late}): the first total minus the second one gives all its ${catalogue.questions.length} tables.
${inWords(right)} of ${inWords(cells)} counts are exactly what a count of its records gives. ${inWords(alone)} of them are one single person. The largest table has ${people} people.`);
