// What the plain figures of our 256 desks say about a few people, or about one.
//
//   node review/attacks/own-figures.mjs
//
// Each desk says in the open how many people answered a question there, to the nearest five, and how many of
// 100 gave an answer that counts. The kit gives such a figure if at least 30 people answered. But close to 0
// or 100, only a few people are left on one side. Since we found that, the kit holds such a figure back. Ours
// are still there, because the records are public. research/results/hospital_limits.json holds the same figures
// as the desks' own.json files, apart from the few hospitals and questions that it leaves out.

import { readFileSync } from "node:fs";
import { FEWEST_PEOPLE, ofHundred } from "../../kit/lib/answer.js";

const FEW = 5; // NHS England blanks out age and sex where so many people or fewer share them
const read = (file) => JSON.parse(readFileSync(new URL(`../../${file}`, import.meta.url), "utf8"));
const { hospitals } = read("research/results/hospital_limits.json");
const questions = new Map(read("shared/catalogue/catalogue.json").questions.map((question) => [question.id, question]));

/** Every way in which so many people, to the nearest five, can give this figure: { can, others } in people. */
function waysTo(people, of100) {
  const ways = [];
  for (let all = Math.max(FEWEST_PEOPLE, people - 2); all <= people + 2; all += 1) {
    for (let can = 0; can <= all; can += 1) if (ofHundred(can / all) === of100) ways.push({ can, others: all - can });
  }
  return ways;
}

/** For each figure how few and how many people can be on its smaller side. */
const figures = Object.entries(hospitals).flatMap(([code, own]) =>
  Object.entries(own).map(([id, [people, of100]]) => {
    const side = of100 <= 50 ? "can" : "others",
      numbers = waysTo(people, of100).map((way) => way[side]);
    return { code, id, people, of100, side, least: Math.min(...numbers), most: Math.max(...numbers) };
  }),
);

const some = (what, chosen) =>
  console.log(
    `${String(chosen.length).padStart(6)} figures, at ${String(new Set(chosen.map(({ code }) => code)).size).padStart(3)} hospitals: ${what}`,
  );
some("all of them", figures);
some(
  `1 to ${FEW} people for certain on one side`,
  figures.filter(({ least, most }) => least >= 1 && most <= FEW),
);
some(
  "exactly one person on one side",
  figures.filter(({ least, most }) => least === 1 && most === 1),
);
some(
  "nobody on one side, so everybody there gave the same kind of answer",
  figures.filter(({ most }) => most === 0),
);

console.log("\nFor example, without the names of the hospitals:");
const examples = figures
  .filter(({ id, least, most }) => least === 1 && most === 1 && /readmitted|again|wound/.test(id))
  .slice(0, 3);
for (const { id, people, of100 } of examples)
  console.log(`  "${questions.get(id).name}": ${of100} of 100 of about ${people} people. That is one person.`);
