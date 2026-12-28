// What a desk keeps to itself, worked out from what all the others say.
//
//   node review/attacks/england/silent-desk.mjs
//
// A desk gives no plain figure for a question that fewer than 30 people answered there. But the region's total is
// exact, and all other desks do give figures. If only one desk of a region is silent on a question, the total minus
// the figures of the others is about that desk. Their rounding blurs it: people to the nearest five, and shares to
// the nearest one of 100. Here the public records say how near this gets.

import { layoutOf, levelsOf } from "../../../kit/lib/layout.js";
import { catalogue, codesIn, inWords, json, leavesOut, regions, sum, total, truth } from "./built.mjs";

const rows = [];
for (const region of regions) {
  const figures = new Map(
    codesIn(region).map((code) => [
      code,
      json("dist", "local", `desks-${region}`, code.toLowerCase(), "own.json").figures,
    ]),
  );
  for (const question of catalogue.questions) {
    const asked = codesIn(region).filter((code) => !leavesOut(question, code)),
      silent = asked.filter((code) => !figures.get(code)[question.id]);
    if (silent.length !== 1) continue;
    const layout = layoutOf(catalogue, question),
      good = (levels) => sum(layout.counted.map((level) => levels[level]));
    const all = levelsOf(layout, total(region, question.id)),
      others = asked.filter((code) => code !== silent[0]).map((code) => figures.get(code)[question.id]),
      really = levelsOf(layout, truth(question, silent));
    rows.push({
      region,
      code: silent[0],
      id: question.id,
      others: others.length,
      people: sum(all) - sum(others.map(({ people }) => people)),
      "really people": sum(really),
      good: good(all) - sum(others.map(({ people, of100 }) => (people * of100) / 100)),
      "really good": good(really),
    });
  }
}
const off = (name) =>
  Math.sqrt(sum(rows.map((row) => (row[name] - row[`really ${name}`]) ** 2)) / rows.length).toFixed(1);
console.log(`${inWords(rows.length)} times, only one desk of a region is silent on a question, ${new Set(rows.map(({ code }) => code)).size} desks in all.
Its number of patients comes out with an error of about ${off("people")} people, the number with a good result with one of about ${off("good")}.
These desks have ${Math.min(...rows.map((row) => row["really people"]))} to ${Math.max(...rows.map((row) => row["really people"]))} patients in a question. One question alone says little.`);

// A desk is silent on many questions about the same patients. The mean of them is nearer.
const desks = [...Map.groupBy(rows, ({ code, id }) => `${code} ${id.split("-")[0]}`)].filter(
  ([, some]) => some.length >= 5,
);
const mean = (some, name) => sum(some.map((row) => row[name])) / some.length;
console.table(
  desks.map(([desk, some]) => ({
    desk,
    questions: some.length,
    "patients, worked out": mean(some, "people").toFixed(0),
    really: mean(some, "really people").toFixed(0),
  })),
);
