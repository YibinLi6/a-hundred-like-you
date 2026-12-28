// A single patient's answers, from two versions of the same year.
//
//   node review/attacks/one-patient.mjs
//
// A patient asks a hospital to take them out, or the hospital finds one mistake. If the region then
// publishes the year again, the old total minus the new one is exactly this patient. The kit itself used to
// advise a new edition here. And a hospital that goes back to an old copy of its private file can publish
// twice under one list. Then not even a total is needed: its two hidden tables are enough.

import { cpSync, writeFileSync } from "node:fs";
import { toCounts } from "../../kit/lib/hide.js";
import { listNumber } from "../../kit/lib/region.js";
import { csvOf, minus, Region, tenHospitals } from "./region.mjs";

const ten = tenHospitals(),
  [hospital, ...others] = ten;
const gone = 17; // any row will do
const without = { ...hospital, lines: hospital.lines.filter((_, row) => row !== gone) };
const region = new Region(),
  columns = hospital.head.split(","),
  record = hospital.lines[gone].split(",");
const said = (column) => record[columns.indexOf(column)];

const show = (differenceOf) => {
  for (const { id, before, after } of region.catalogue.questions) {
    const cells = differenceOf(id).flatMap((people, cell) =>
      people === 0 ? [] : [`${people} person with ${JSON.stringify(region.cell(id, cell))}`],
    );
    console.log(
      `  ${id}: ${cells.join(", ")}   (the record says ${said(before)}, ${said("Q1_ANXIETY")}, ${said(after)})`,
    );
  }
};

await region.publish("first", ten);
const list = await listNumber(region.json("first", "roster.json")),
  at = `first/${hospital.code}`;
const publish = () =>
  region.run(
    "publish",
    "--private",
    `${at}/desk.private.json`,
    "--roster",
    "first/roster.json",
    "--catalogue",
    "catalogue.json",
    "--answers",
    `${at}/answers.csv`,
    "--site",
    "site-first",
    "--list",
    list,
    "--accept-odd",
    "--accept-unknown",
  );
writeFileSync(region.at(at, "answers.csv"), csvOf(without));
console.log(
  `1. ${hospital.code} takes one patient out and runs "publish" again. The kit refuses:\n  "${
    publish()
      .said.trim()
      .split("\n")
      .at(-1)
      .match(/Publishing twice.*$/)[0]
  }"\n`,
);

await region.publish("second", [without, ...others]);
console.log(
  "2. The region publishes the year again all the same. Everybody who has both totals takes one from the other:",
);
show((id) => minus(region.addUp("first", id), region.addUp("second", id)));

cpSync(region.at("site-first"), region.at("kept"), { recursive: true }); // somebody kept the files
writeFileSync(
  region.at(at, "desk.private.json"),
  JSON.stringify({ ...region.json(at, "desk.private.json"), published: {} }),
); // as in a backup from the day before
console.log(
  `\n3. ${hospital.code} goes back to a backup of its private file from the day before. Now "publish" ${publish().status === 0 ? "goes through" : "still refuses"}. One hospital's hidden table minus the other:`,
);
show((id) =>
  toCounts(
    Uint16Array.from(
      minus([...region.table("kept", hospital.code, id)], [...region.table("site-first", hospital.code, id)]),
    ),
  ),
);
