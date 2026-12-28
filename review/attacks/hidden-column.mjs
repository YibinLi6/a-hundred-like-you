// What only the hospitals know, attached to public records again.
//
//   node review/attacks/hidden-column.mjs
//
// NHS England publishes every record without names, and blanks out what could give people away. We say that
// hospitals can count what is not in that file, or was blanked out in it. But everybody can put the exact
// total next to the public records of the same people. Here the public file is the one in
// kit/examples/veins, and we pretend that one of its columns is not in it: whether somebody was anxious or
// depressed before the operation. Ten hospitals count it in their hidden tables. Then the column is worked
// out again from the totals, and compared with what the file really says.

import { parseCsv, positionOf } from "../../kit/lib/csv.js";
import { csvOf, Region, tenHospitals, veinCatalogue } from "./region.mjs";
import { findOut } from "./solve.mjs";

const SECRET = "anxious";
const catalogue = veinCatalogue(),
  ten = tenHospitals();
const region = new Region(catalogue);
await region.publish("only", ten);
const packed = region.bundle("only");
if (packed.status !== 0) throw new Error(packed.said);

// The public file without that column. Everything the attacker uses is in here or in the packed region.
const sheets = ten.map((hospital) => ({ name: hospital.code, ...parseCsv(csvOf(hospital)) }));
const people = sheets.flatMap((sheet) => sheet.rows.map((row) => (column) => row[positionOf(sheet, column)]));
const secretColumn = catalogue.traits[SECRET].column;
const publicValue = (person, column) => {
  if (column === secretColumn) throw new Error("That would be cheating.");
  return people[person](column);
};

const values = catalogue.traits[SECRET].bins,
  bins = catalogue.traits.now.bins;
const groups = [];
for (const question of catalogue.questions) {
  const total = region.addUp("only", question.id);
  const byGroup = Map.groupBy(people.keys(), (person) => {
    const now = bins.includes(publicValue(person, question.before)) ? publicValue(person, question.before) : "?";
    return `${now} ${publicValue(person, question.after)}`;
  });
  for (let cell = 0; cell < total.length; cell += 1) {
    const { now, after, [SECRET]: value } = region.cell(question.id, cell);
    const group = byGroup.get(`${now} ${after}`);
    if (group) (group.counts ??= values.map(() => 0))[values.indexOf(value)] = total[cell];
  }
  groups.push(
    ...[...byGroup.values()].filter(({ counts }) => counts).map((members) => ({ members, counts: members.counts })),
  );
}
const found = findOut(people.length, values, groups);

// Only now is the real column opened.
const { map } = catalogue.traits[SECRET];
const really = people.map((read) => values.find((value) => map[value]?.includes(read(secretColumn))) ?? "?");
const known = found.flatMap((value, person) => (value === null ? [] : [{ value: values[value], person }]));
const wrong = known.filter(({ value, person }) => really[person] !== value).length;
const yes = known.filter(({ value }) => value === "yes").length;
console.log(`${people.length} public records of ten hospitals, three totals with ${groups.length} groups of people in them.
For ${known.length} records the hidden answer is certain. ${known.length - wrong} of these are right, ${wrong} wrong.
${yes} of them had said that they were anxious or depressed.`);
