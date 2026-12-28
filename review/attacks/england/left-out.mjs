// How near one gets to Tees Valley Hospital with our own totals alone, compared with its real records.
//
//   node review/attacks/england/left-out.mjs
//
// It is the only hospital in the North East that some of the questions about disability and anxiety leave out. So
// the questions with it minus those without it say something about its patients (see ../left-out.mjs).
// The kit refuses this for a question that is there twice. Here the questions differ, and that blurs it.

import { layoutOf, levelsOf } from "../../../kit/lib/layout.js";
import { catalogue, codesIn, leavesOut, SMALLEST, sum, total, truth } from "./built.mjs";

const code = "NVC0R",
  asked = catalogue.questions.filter(({ traits }) =>
    ["disability", "anxious"].every((trait) => traits.includes(trait)),
  );
if (codesIn(SMALLEST).some((one) => one !== code && asked.some((question) => leavesOut(question, one))))
  throw new Error("There is another one.");
const groups = [
  ["patients", {}],
  ["with a disability", { disability: "yes" }],
  ["anxious or low", { anxious: "yes" }],
  ["both", { disability: "yes", anxious: "yes" }],
];
for (const joint of ["hip", "knee"]) {
  const questions = asked.filter((question) => question.joint === joint);
  const people = (question, counts, match) => sum(levelsOf(layoutOf(catalogue, question), counts, match));
  const mean = (some, countsOf, match) =>
    sum(some.map((question) => people(question, countsOf(question), match))) / some.length;
  const included = questions.filter((question) => !leavesOut(question, code)),
    without = questions.filter((question) => leavesOut(question, code));
  const theirs = ({ id }) => total(SMALLEST, id);
  console.log(`${code}, ${joint}, ${included.length} questions with it and ${without.length} without it`);
  console.table(
    Object.fromEntries(
      groups.map(([name, match]) => [
        name,
        {
          "worked out": Math.round(mean(included, theirs, match) - mean(without, theirs, match)),
          really: Math.round(mean(included, (question) => truth(question, [code]), match)),
        },
      ]),
    ),
  );
}
