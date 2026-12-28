// What the plain figures in our desks' own.json say about a few people, or about one.
//
//   node review/attacks/england/own-figures.mjs
//
// The same as ../own-figures.mjs, but with the files that the desks publish. They hold one figure more:
// "before", how many of 100 were that well already before the operation. It leaves out whoever had not answered
// that, and nobody says how many these were. And here the public records say whether we are right.

import { FEWEST_PEOPLE, ofHundred } from "../../../kit/lib/answer.js";
import { binsOf, layoutOf, levelsOf } from "../../../kit/lib/layout.js";
import { catalogue, codesIn, inWords, json, regions, sum, truth } from "./built.mjs";

const FEW = 5; // NHS England blanks out age and sex where so many people or fewer share them
const cache = new Map();

/** How few and how many people can be on the smaller side of a figure about at least `fewest` and at most `people` + 2 people. */
function smallerSide(fewest, people, of100) {
  const key = `${fewest} ${people} ${of100}`;
  if (cache.has(key)) return cache.get(key);
  const numbers = [];
  for (let all = Math.max(FEWEST_PEOPLE, fewest); all <= people + 2; all += 1) {
    for (let can = 0; can <= all; can += 1)
      if (ofHundred(can / all) === of100) numbers.push(of100 <= 50 ? can : all - can);
  }
  const side = { least: Math.min(...numbers), most: Math.max(...numbers) };
  cache.set(key, side);
  return side;
}

const figures = [];
for (const region of regions) {
  for (const code of codesIn(region)) {
    const own = json("dist", "local", `desks-${region}`, code.toLowerCase(), "own.json").figures;
    for (const [id, { people, ...of100 }] of Object.entries(own))
      for (const [what, figure] of Object.entries(of100))
        figures.push({
          region,
          code,
          id,
          what,
          people,
          figure,
          ...smallerSide(what === "before" ? 0 : people - 2, people, figure),
        });
  }
}

for (const what of ["of100", "before"]) {
  const some = figures.filter((figure) => figure.what === what),
    say = (words, chosen) =>
      console.log(
        `${inWords(chosen.length).padStart(7)} figures at ${String(new Set(chosen.map(({ code }) => code)).size).padStart(3)} hospitals: ${words}`,
      );
  console.log(what === "of100" ? "How it was afterwards" : "\nHow it was before the operation");
  say("all of them", some);
  say(
    `1 to ${FEW} people for certain on one side`,
    some.filter(({ least, most }) => least >= 1 && most <= FEW),
  );
  say(
    "exactly one person on one side",
    some.filter(({ least, most }) => least === 1 && most === 1),
  );
  say(
    "nobody on one side",
    some.filter(({ most }) => most === 0),
  );
}

// Are they right? The public records of these hospitals say so.
const certain = figures.filter(({ least, most }) => least === 1 && most === 1);
const right = certain.filter(({ code, id, what, figure }) => {
  const question = catalogue.questions.find((entry) => entry.id === id),
    layout = layoutOf(catalogue, question),
    counts = truth(question, [code]);
  const now =
    what === "before"
      ? Object.fromEntries(binsOf(layout, counts, "now").map((people, i) => [catalogue.traits.now.bins[i], people]))
      : null;
  const levels = now ? layout.levels.map((level) => now[level]) : levelsOf(layout, counts),
    can = sum(layout.counted.map((level) => levels[level]));
  return (figure <= 50 ? can : sum(levels) - can) === 1;
});
console.log(
  `\n${right.length} of the ${certain.length} figures about exactly one person are about exactly one person in the public records.`,
);
