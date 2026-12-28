// What the exact totals of our own nine regions say about single people.
//
//   node review/attacks/one-person.mjs
//
// research/results/direct_counts.json holds the total of each region for each of our 40 questions. It is the
// same as what everybody gets who adds up the published bundles, so nothing here needs a key or a hospital.
//   1. how many cells hold one single person
//   2. what a neighbour finds out: somebody who has seen how a person managed before and after the operation,
//      and knows of a disability, looks up whether that person had said that they were anxious or depressed
//   3. whose sex would come back if real hospitals counted the people whom NHS England has blanked out

import { readFileSync } from "node:fs";
import { layoutOf } from "../../kit/lib/layout.js";
import { sum } from "./region.mjs";

const SMALLEST = "north-east";
const read = (file) => JSON.parse(readFileSync(new URL(`../../${file}`, import.meta.url), "utf8"));
const catalogue = read("shared/catalogue/catalogue.json"),
  totals = read("research/results/direct_counts.json").questions;
const regions = Object.keys(totals["knee-kneel"].regions);

/** The cells of a total, each { people, bins }, where `bins` holds the traits and the answer afterwards. */
function cellsOf(question, region) {
  const { traits, levels } = layoutOf(catalogue, question);
  const ways = [...traits, { name: "after", bins: levels }].reduce(
    (all, { name, bins }) => all.flatMap((way) => bins.map((bin) => ({ ...way, [name]: bin }))),
    [{}],
  );
  return ways
    .map((bins, cell) => ({ bins, people: totals[question.id].regions[region][cell] }))
    .filter(({ people }) => people > 0);
}

/** Groups of people who are alike in all but one trait, and what that trait says about each group: a map from its values to people. */
function without(trait, question, region) {
  const groups = Map.groupBy(cellsOf(question, region), ({ bins }) => JSON.stringify({ ...bins, [trait]: undefined }));
  return [...groups].map(([known, cells]) => ({
    known: JSON.parse(known),
    said: new Map(cells.map(({ bins, people }) => [bins[trait], people])),
  }));
}

const alone = (region) =>
  sum(catalogue.questions.map((question) => cellsOf(question, region).filter(({ people }) => people === 1).length));
console.log(
  `1. Cells with one single person: ${alone(SMALLEST)} in the North East, ${sum(regions.map(alone))} in all nine regions, in 40 questions.`,
);

const asked = catalogue.questions.filter(({ traits }) => traits.includes("anxious"));
const givenAway = (question, region) =>
  without("anxious", question, region).filter(({ said }) => said.size === 1 && !said.has("?"));
/** Nobody is counted twice: from each region and operation only the one question that gives away the most people. */
const atLeast = (some, value) =>
  sum(
    some.flatMap((region) =>
      ["knee", "hip"].map((joint) =>
        Math.max(
          ...asked
            .filter((question) => question.joint === joint)
            .map((question) => sum(givenAway(question, region).map(({ said }) => said.get(value) ?? 0))),
        ),
      ),
    ),
  );
console.log(`\n2. A neighbour who knows the other answers finds out for certain whether somebody had said that they were anxious or depressed:
  at least ${atLeast([SMALLEST], "yes")} people who had and ${atLeast([SMALLEST], "no")} who had not in the North East, ${atLeast(regions, "yes")} and ${atLeast(regions, "no")} in all regions.`);
for (const [id, region] of [
  ["hip-wash", "north-east"],
  ["hip-transport", "east-midlands"],
]) {
  const question = asked.find((entry) => entry.id === id);
  const [{ known, said }] = givenAway(question, region)
    .filter((group) => group.said.has("yes"))
    .sort((one, other) => other.said.get("yes") - one.said.get("yes"));
  console.log(`  ${region}, "${question.name}": ${said.get("yes")} people were at "${question.answers[known.now]}" before, had a disability (${known.disability}) and were at "${question.answers[known.after]}" afterwards.
    All ${said.get("yes")} had said that they were anxious or depressed. The rule "nobody, or at least six people" finds nothing wrong with this.`);
}

const kneel = catalogue.questions.find(({ id }) => id === "knee-kneel");
const blanked = regions.flatMap((region) => cellsOf(kneel, region).filter(({ bins }) => bins.sex === "?"));
console.log(`\n3. In the question about kneeling, NHS England has blanked out the sex of ${sum(blanked.map(({ people }) => people)).toLocaleString("en-GB")} people.
  ${blanked.filter(({ people }) => people === 1).length} of them are the only blanked one with their answers in their region. If the hospitals counted everybody's real sex,
  the total minus the public records would say what it is. That is this one question, and only those who are quite alone.`);
