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
export async function noiseShare(noise, desks, secret, { epoch, roster }, question, cells) {
  const rate = noise ** 2 / 2 / desks;
  const parts = Math.max(1, Math.ceil(rate / LARGEST_PART));
  const numbers = await numbersFrom(secret, epoch, ["outcome-desk/1", "noise", roster, question], cells * parts * 6);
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
