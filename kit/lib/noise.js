// Optional noise, for data that is not public.
//
// Hiding protects each desk, but the region's totals are exact, and an exact total can point at one
// person. With noise, each desk also counts a few people too many or too few in every cell: the
// difference of two draws from a Poisson distribution. Such draws add up. The desks' small shares
// together give the region total exactly the noise that was agreed, and no single desk has to be
// trusted to add all of it.

import { numbersFrom } from "./hide.js";

/**
 * Large rates are drawn in parts. The walk up from zero starts with a chance of e to the power of
 * minus the rate. If that were less than the smallest step that 48 random bits can tell, the lowest
 * counts would never come up. With a rate of 10, it is ten billion such steps.
 */
const LARGEST_PART = 10;

/**
 * One desk's share of the noise for one table.
 *
 * It is drawn from a secret in the desk's private file, so publishing the same edition again gives
 * the same noise. With fresh noise each time, anyone could collect the files and average it away.
 * The question, the edition's name and the hash of the whole roster are mixed in, so that no two
 * different tables ever carry the same noise: their difference would be free of it.
 *
 * :param noise: the standard deviation the region total shall have in each cell, in people
 * :param desks: how many desks share the work
 * :param edition: { epoch, roster }, as editionOf returns it
 */
export function noiseShare(noise, desks, secret, edition, question, cells) {
  return drawn("noise", noise ** 2 / desks, secret, edition, question, cells);
}

/**
 * The noise in one of a desk's own figures: a draw for the people who gave an answer that counts, and one for all
 * others. Nobody else adds any to these, so each has all of the noise that was agreed, and not a share of it. It is
 * drawn apart from the noise in the tables. Otherwise the desk's part in there could be worked out from its figures.
 */
export const ownNoise = (noise, secret, edition, question) => drawn("own", noise ** 2, secret, edition, question, 2);

/** Whole numbers with this variance, and 0 on average. `use` keeps those of a table and of a figure apart. */
async function drawn(use, variance, secret, { epoch, roster }, question, cells) {
  const rate = variance / 2;
  const parts = Math.max(1, Math.ceil(rate / LARGEST_PART));
  const numbers = await numbersFrom(secret, epoch, ["outcome-desk/1", use, roster, question], cells * parts * 6);
  let next = 0;
  const draw = () => {
    let sum = 0;
    for (let part = 0; part < parts; part += 1) {
      const [high, middle, low] = numbers.subarray(next, next + 3); // together 48 random bits
      next += 3;
      sum += poisson(rate / parts, (high + (middle + low / 65_536) / 65_536) / 65_536);
    }
    return sum;
  };
  return Array.from({ length: cells }, () => draw() - draw());
}

/**
 * How often somebody guesses right whether one person took part, if they know the answers of everybody
 * else: from .5, which is no better than tossing a coin, to 1. The person is in so many tables, in one
 * cell of each. The best guess adds up what is left over in these cells, and says yes if that is more
 * than half of the tables. So it is right as often as a normal draw stays below the distance in between.
 */
export function guessesRight(noise, tables) {
  if (noise === 0) return 1;
  const end = Math.min(Math.sqrt(tables) / (2 * noise), 8),
    strips = 1000,
    width = end / strips; // beyond 8 there is nothing to add
  let share = 0.5;
  for (let i = 0; i < strips; i += 1)
    share += (Math.exp(-(((i + 0.5) * width) ** 2) / 2) * width) / Math.sqrt(2 * Math.PI);
  return Math.min(share, 1);
}

/** Turns a random number between 0 and 1 into a Poisson draw, by walking up the possible counts. */
function poisson(rate, random) {
  let count = 0;
  let chance = Math.exp(-rate);
  let passed = chance;
  while (random >= passed && passed + chance !== passed) {
    count += 1;
    chance *= rate / count;
    passed += chance;
  }
  return count;
}
