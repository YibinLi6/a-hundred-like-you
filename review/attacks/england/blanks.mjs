// How many of NHS England's blanks would come back, tried with a sex that we make up.
//
//   node review/attacks/england/blanks.mjs
//
// NHS England blanks out a patient's age and sex where few people of a hospital share both. Our desks count
// these people as "not known". But we say that a hospital could count everybody, because its table is hidden.
// Then the region's total minus the public records leaves the blanked ones alone: how many women and men there
// are among those with the same answers. Where they are all one or the other, the blank is filled in.
//
// We don't know their real sex, so we give each of them one by chance, in the proportions of the region, and
// add them to the published total as their hospitals would. That is the only thing that is made up here.

import { positionOf } from "../../../kit/lib/csv.js";
import { findOut } from "../solve.mjs";
import { catalogue, cellsOf, codesIn, inWords, leavesOut, reader, recordsOf, regions, sum, total } from "./built.mjs";

const TIMES = 20,
  BLANK = "*",
  values = ["woman", "man"],
  { sex } = catalogue.traits;
const questions = catalogue.questions.filter(({ traits }) => traits.includes("sex"));

const rows = [],
  everybody = { blanked: 0, found: 0, atLeast: 0 };
for (const region of regions) {
  const row = { region, blanked: 0, found: 0, atLeast: 0 };
  for (const joint of ["hip", "knee"]) {
    const people = recordsOf(joint, codesIn(region)).flatMap((sheet) => {
      const at = positionOf(sheet, sex.column),
        code = sheet.columns.get(catalogue.rows.deskColumn);
      return sheet.rows
        .filter((record) => record[at] === BLANK)
        .map((record) => ({ record, sheet, code: record[code] }));
    });
    const asked = questions.filter((question) => question.joint === joint),
      groups = [];
    let women = 0,
      both = 0;
    for (const question of asked) {
      const others = question.traits.filter((name) => name !== "sex");
      const members = Map.groupBy(people.keys(), (person) => {
        const { record, sheet, code } = people[person],
          after = record[positionOf(sheet, question.after)];
        if (leavesOut(question, code) || !question.levels.includes(after)) return "nowhere";
        return [...others.map((name) => reader(name, question, sheet)(record)), after].join(" ");
      });
      members.delete("nowhere");
      // The published total has to agree with what the attacker counts in the public file, or this is not a fair attack.
      const all = total(region, question.id),
        unknown = new Map();
      cellsOf(question).forEach((bins, cell) => {
        if (bins.sex === "?") unknown.set([...others.map((name) => bins[name]), bins.after].join(" "), all[cell]);
        else {
          both += all[cell];
          if (bins.sex === "woman") women += all[cell];
        }
      });
      for (const [key, some] of members) {
        if (unknown.get(key) < some.length) throw new Error("The public file has more blanks than the total.");
        groups.push(some);
      }
    }
    row.blanked += people.length;
    row.atLeast += new Set(groups.filter((members) => members.length === 1).flat()).size;
    for (let time = 0; time < TIMES; time += 1) {
      const really = people.map(() => (Math.random() < women / both ? 0 : 1));
      const found = findOut(
        people.length,
        values,
        groups.map((members) => ({
          members,
          counts: values.map((_, value) => members.filter((person) => really[person] === value).length),
        })),
      );
      found.forEach((value, person) => {
        if (value !== null && value !== really[person]) throw new Error("A mistake.");
      });
      row.found += found.filter((value) => value !== null).length / TIMES;
    }
  }
  rows.push({ ...row, found: Math.round(row.found) });
  for (const name of Object.keys(everybody)) everybody[name] += row[name];
}
console.table(rows);
console.log(`${inWords(everybody.blanked)} people have their sex blanked out. ${inWords(everybody.atLeast)} are the only blanked one with their answers in one of the ${questions.length} questions that ask for it.
With a sex drawn by chance, ${TIMES} times: on average ${inWords(Math.round(everybody.found))} of them are found out for certain, and nobody wrongly.`);
