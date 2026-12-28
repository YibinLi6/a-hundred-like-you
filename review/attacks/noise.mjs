// How well the kit's noise hides one person, and what makes it hide less.
//
//   node review/attacks/noise.mjs
//
// Somebody knows the answers of everybody else in the region and wants to know whether one more person took
// part. That person would be in 20 tables, once in each. The best guess is simple: add up what is left in
// these 20 cells, and say yes if it is more than half of 20. The noise is made by the kit's own code. Next to
// what comes out stands what "bundle" says before a region goes online.
//
// If the person's desk also gives blurred figures of its own, the person is in 20 more numbers. What "publish"
// tells the desk about that stands next to what comes out, too.

import { ofHundred } from "../../kit/lib/answer.js";
import { guessesRight, noiseShare, ownNoise } from "../../kit/lib/noise.js";
import { sum } from "./region.mjs";

const DESKS = 12,
  TABLES = 20,
  PEOPLE = 4_000; // a table has a cell for each person that is guessed about
const edition = (name) => ({ epoch: name, roster: "0".repeat(64) });
const newSecret = () => crypto.getRandomValues(new Uint8Array(32));

/** The noise in one region's totals: for each of the 20 tables, what all desks have added to each cell. */
async function noiseOf(noise, name, desks = DESKS) {
  return Promise.all(
    Array.from({ length: TABLES }, async (_, table) => {
      const shares = await Promise.all(
        Array.from({ length: desks }, () => noiseShare(noise, DESKS, newSecret(), edition(name), `q${table}`, PEOPLE)),
      );
      return shares[0].map((_, person) => sum(shares.map((share) => share[person])));
    }),
  );
}

/**
 * The noise in the figures that desks give of their own: one number for each of the 20 questions and each person.
 * A figure has two draws in it, one for those whose answer counts and one for the others. So each desk stands for
 * two people here, one of each kind.
 */
async function noiseInOwn(noise) {
  const desks = Array.from({ length: PEOPLE / 2 }, newSecret);
  return Promise.all(
    Array.from({ length: TABLES }, async (_, table) =>
      (await Promise.all(desks.map((secret) => ownNoise(noise, secret, edition("a"), `q${table}`)))).flat(),
    ),
  );
}

/** How many of 100 guesses are right. Half of the people took part. */
function rightGuesses(rounds) {
  const tables = rounds.flat();
  let right = 0;
  for (let person = 0; person < PEOPLE; person += 1) {
    const tookPart = Math.floor(person / 2) % 2;
    const left = sum(tables.map((table) => table[person] + tookPart));
    right +=
      Number(left > tables.length / 2 || (left === tables.length / 2 && Math.random() < 0.5)) === tookPart ? 1 : 0;
  }
  return Math.round((100 * right) / PEOPLE);
}

console.log(
  "How many of 100 guesses are right, if a coin gets 50. Measured with 4,000 people, so it is off by one or two.\n",
);
console.log("noise   bundle says   one round   after a restart   and another one   one desk knows its own share");
for (const noise of [1, 2, 5, 10, 20]) {
  const rounds = [await noiseOf(noise, "a"), await noiseOf(noise, "b"), await noiseOf(noise, "c")];
  const fewer = await noiseOf(noise, "a", DESKS - 1);
  console.log(
    [
      noise,
      ofHundred(guessesRight(noise, TABLES)),
      rightGuesses(rounds.slice(0, 1)),
      rightGuesses(rounds.slice(0, 2)),
      rightGuesses(rounds),
      rightGuesses([fewer]),
    ]
      .map((number, i) => String(number).padStart([5, 14, 12, 18, 18, 31][i]))
      .join(""),
  );
}
console.log(
  "\nWith blurred figures of the person's own desk next to one round:\n\nnoise   publish says   what came out",
);
for (const noise of [1, 2, 5, 7, 10, 20]) {
  console.log(
    [
      noise,
      ofHundred(guessesRight(noise, 2 * TABLES)),
      rightGuesses([await noiseOf(noise, "a"), await noiseInOwn(noise)]),
    ]
      .map((number, i) => String(number).padStart([5, 15, 16][i]))
      .join(""),
  );
}
console.log(`
A restart means that a desk was missing on the closing day, and the others published the same answers again.
late-desk.mjs shows who has two totals of the same people then: the desk that was missing.`);
