// An answer that we pretend is not in the public file, worked out for single records from the totals of our regions.
//
//   node review/attacks/england/hidden-column.mjs             whether somebody was anxious or low
//   node review/attacks/england/hidden-column.mjs disability
//
// NHS England's file holds a record for each patient, without a name. We pretend that one column is not in it,
// and that the desks counted it all the same, as a real hospital could. The attacker has the file without that
// column, and the published tables. Each person is in the totals of up to a dozen questions, every time in
// another group. Whoever is found out in one of them can be taken out of all the others.
//   1. all nine regions, by somebody who has no more than that
//   2. the smallest region, by hospitals in it that work together and take their own tables away from the total
//   3. the smallest region, after editions with overlapping years. Whoever has the years 1 to 3 and the years 1
//      and 2 has year 3 alone. No such editions exist, so the totals of single years are counted from the records

import { positionOf } from "../../../kit/lib/csv.js";
import { findOut } from "../solve.mjs";
import {
  catalogue,
  cellsOf,
  codesIn,
  inWords,
  leavesOut,
  minus,
  reader,
  recordsOf,
  regions,
  SMALLEST,
  sum,
  total,
  truth,
  years,
} from "./built.mjs";

const SECRET = process.argv[2] ?? "anxious",
  values = catalogue.traits[SECRET].bins;
if (!values.includes("yes")) throw new Error(`"${SECRET}" is not a trait with a yes and a no.`);

/**
 * Finds out what it can about the patients of these hospitals.
 *
 * :param totals: a list of { some, countsOf }, the years that a total is about and a function from a question to its counts
 */
function attack(joint, codes, totals) {
  const sheets = recordsOf(joint, codes),
    people = sheets.flatMap((sheet) => sheet.rows.map((row) => ({ row, sheet })));
  const questions = catalogue.questions.filter(
      (question) => question.joint === joint && question.traits.includes(SECRET),
    ),
    groups = [];
  for (const question of questions) {
    const known = question.traits.filter((name) => name !== SECRET),
      read = new Map(
        sheets.map((sheet) => [
          sheet,
          {
            code: sheet.columns.get(catalogue.rows.deskColumn),
            after: positionOf(sheet, question.after),
            traits: known.map((name) => reader(name, question, sheet)),
          },
        ]),
      );
    for (const { some, countsOf } of totals) {
      const members = Map.groupBy(people.keys(), (person) => {
        const { row, sheet } = people[person],
          { code, after, traits } = read.get(sheet);
        return !some.includes(sheet.year) || leavesOut(question, row[code]) || !question.levels.includes(row[after])
          ? "nowhere"
          : [...traits.map((trait) => trait(row)), row[after]].join(" ");
      });
      members.delete("nowhere");
      const counts = new Map(),
        all = countsOf(question);
      cellsOf(question).forEach((bins, cell) => {
        const key = [...known.map((name) => bins[name]), bins.after].join(" ");
        if (!counts.has(key))
          counts.set(
            key,
            values.map(() => 0),
          );
        counts.get(key)[values.indexOf(bins[SECRET])] = all[cell];
      });
      groups.push(...[...members].map(([key, some]) => ({ members: some, counts: counts.get(key) })));
    }
  }
  const found = findOut(people.length, values, groups);

  // Only now is the real column opened.
  const sure = [...found.keys()].filter((person) => found[person] !== null),
    really = (person) => reader(SECRET, questions[0], people[person].sheet)(people[person].row);
  const said = (value) => sure.filter((person) => values[found[person]] === value).length;
  return {
    people: people.length,
    sure: sure.length,
    wrong: sure.filter((person) => values[found[person]] !== really(person)).length,
    yes: said("yes"),
    no: said("no"),
  };
}

/** Hip and knee together. */
function both(run) {
  const [hip, knee] = ["hip", "knee"].map(run);
  return Object.fromEntries(Object.keys(hip).map((name) => [name, hip[name] + knee[name]]));
}

console.log(
  `The hidden column is "${SECRET}". For how many records do the totals say for certain what is in it?\n\n1. Nothing but the published tables and the public file`,
);
const rows = regions.map((region) => ({
  region,
  ...both((joint) => attack(joint, codesIn(region), [{ some: years, countsOf: ({ id }) => total(region, id) }])),
}));
console.table(rows);
const all = (name) => inWords(sum(rows.map((row) => row[name])));
console.log(
  `${all("sure")} of ${all("people")} records are certain, ${all("yes")} with a yes and ${all("no")} with a no. ${all("wrong")} are wrong.`,
);

console.log("\n2. Hospitals in the North East that work together, the largest first");
const size = (code) =>
  sum(["hip", "knee"].map((joint) => sum(recordsOf(joint, [code]).map((sheet) => sheet.rows.length))));
const codes = codesIn(SMALLEST).sort((one, other) => size(other) - size(one));
console.table(
  [0, 1, 3, 6, 9, 10, 11].map((friends) => {
    const theirs = codes.slice(0, friends),
      others = codes.slice(friends);
    const countsOf = (question) =>
      friends ? minus(total(SMALLEST, question.id), truth(question, theirs)) : total(SMALLEST, question.id);
    return { friends, others: others.length, ...both((joint) => attack(joint, others, [{ some: years, countsOf }])) };
  }),
);

console.log("\n3. The North East, when each year can be told apart");
console.table(
  [
    ["one total for three years", [years]],
    ["one total for each year", years.map((year) => [year])],
  ].map(([totals, parts]) => ({
    totals,
    ...both((joint) =>
      attack(
        joint,
        codes,
        parts.map((some) => ({ some, countsOf: (question) => truth(question, codes, some) })),
      ),
    ),
  })),
);
