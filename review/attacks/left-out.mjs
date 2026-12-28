// One hospital's table out of the published totals alone, because the list of questions leaves others out.
//
//   node review/attacks/left-out.mjs
//   KIT=../before/kit node review/attacks/left-out.mjs     with the kit from before the repair, see region.mjs
//
// "leaveOut" in the catalogue names desks whose answers to a question are not counted. So the total of that
// question belongs to fewer hospitals than the list of desks shows. Two ways to use it, on ten hospitals that we play:
//   1. a question that leaves out all desks but one: its "total" is that hospital's own table
//   2. the same question twice, once without one hospital: the difference is that hospital's table
// The kit refuses both now. The third part needs nobody who does it on purpose. Our own catalogue leaves the
// hospitals of one owner out of six questions, and in the North East that owner has one hospital.

import { readFileSync } from "node:fs";
import { layoutOf, levelsOf } from "../../kit/lib/layout.js";
import { isSame, minus, Region, sum, tenHospitals, truth, veinCatalogue } from "./region.mjs";

const ten = tenHospitals(),
  victim = ten[3],
  others = ten.filter((hospital) => hospital !== victim);
const {
  questions: [leisure],
  ...rest
} = veinCatalogue();
const twice = (leaveOut) => ({
  ...rest,
  questions: [leisure, { ...leisure, id: "again", leaveOut: leaveOut.map(({ code }) => code) }],
});

for (const [what, catalogue, tableOf] of [
  ["1. A question leaves out nine of ten hospitals.", twice(others), (region) => region.addUp("only", "again")],
  [
    "2. The same question twice, once without one hospital.",
    twice([victim]),
    (region) => minus(region.addUp("only", "leisure"), region.addUp("only", "again")),
  ],
]) {
  const region = new Region(catalogue);
  console.log(what);
  try {
    await region.publish("only", ten);
  } catch (error) {
    console.log(
      `   The kit refuses. ${error.message
        .trim()
        .split("\n")
        .at(-1)
        .replace(/^.*? failed: /, "")}\n`,
    );
    continue;
  }
  const { said } = region.bundle("only"),
    found = tableOf(region);
  console.log(`   bundle: ${said.trim().split("\n")[0]}
   verify: ${region.verdict("site-only")}
   What is left is ${isSame(found, truth(region.catalogue, victim, "leisure")) ? "exactly" : "not"} the table of ${victim.code}: ${sum(found)} patients, ${found.filter((people) => people === 1).length} cells with one person.\n`);
}

// Our own regions. research/results/direct_counts.json holds what everybody gets who adds up the bundles.
const read = (file) => JSON.parse(readFileSync(new URL(`../../${file}`, import.meta.url), "utf8"));
const totals = read("research/results/direct_counts.json").questions,
  ours = read("shared/catalogue/catalogue.json");
const hospital = read("data/desks.json").find(({ code }) => code === "NVC0R"),
  own = read("research/results/hospital_limits.json").hospitals.NVC0R;
console.log(`3. ${hospital.name} (${hospital.code}) is the only hospital in the North East that some of our own questions leave out.
   The mean of the questions with it, minus the mean of those without it:`);
for (const joint of ["hip", "knee"]) {
  // Questions about the same people: all that ask how it was before.
  const questions = ours.questions.filter(
    (question) =>
      question.joint === joint && ["disability", "anxious"].every((trait) => question.traits.includes(trait)),
  );
  const [without, all] = [true, false].map((left) =>
    questions.filter(({ leaveOut = [] }) => leaveOut.some((start) => hospital.code.startsWith(start)) === left),
  );
  const people = (some, match) =>
    sum(
      some.map((question) => sum(levelsOf(layoutOf(ours, question), totals[question.id].regions["north-east"], match))),
    ) / some.length;
  const left = (match) => (people(all, match) - people(without, match)).toFixed(0);
  console.log(
    `   ${joint}: ${left({})} patients, ${left({ disability: "yes" })} with a disability, ${left({ anxious: "yes" })} anxious or depressed, ${left({ disability: "yes", anxious: "yes" })} both. Its own desk says it has about ${own[all[0].id][0]}.`,
  );
}
console.log(
  "   People leave out other answers in each question, and that blurs it. It says nothing about a single person.",
);
