// Hiding a table behind random numbers that cancel out.
//
// Every two desks of a region share a secret. From it both make the same long run of random
// numbers. One adds them to its table, the other takes them away. A table then looks random, and
// stays random when some of the region's tables are added up. Once all of them are in, each run has
// been added once and taken away once, and the exact total is left.
//
// The arithmetic wraps around at 65,536, like a clock at twelve. That is what makes a hidden cell
// equally likely to hold any number, whatever the count behind it.

import { fromTableFile, toBytes } from "./bytes.js";
import { sharedSecret } from "./keys.js";

/**
 * The secrets a desk shares with each other desk of its region.
 *
 * :param me: { code, private }, the desk's code and its private agreement key
 * :param desks: every desk of the region as { code, agree }, this one included
 * :return: a list of { code, secret }, one for each other desk
 */
export async function secretsWith(me, desks) {
  const others = desks.filter((desk) => desk.code !== me.code);
  return Promise.all(others.map(async ({ code, agree }) => ({ code, secret: await sharedSecret(me.private, agree) })));
}

/**
 * Hides one desk's table.
 *
 * :param counts: the table, one number for each cell
 * :param code: the code of the desk whose table it is
 * :param secrets: what secretsWith returned for this desk
 * :param edition: { epoch, roster }, as editionOf returns it
 * :param question: the question's id
 */
export async function hide(counts, code, secrets, edition, question) {
  const hidden = Uint16Array.from(counts); // numbers in here wrap around at 65,536 by themselves
  const runs = await Promise.all(
    secrets.map((other) => sharedNumbers(other.secret, code, other.code, edition, question, counts.length)),
  );
  runs.forEach((numbers, i) => {
    const sign = code < secrets[i].code ? 1 : -1; // of two desks, the one that sorts first adds
    for (let cell = 0; cell < hidden.length; cell += 1) hidden[cell] += sign * numbers[cell];
  });
  return hidden;
}

/** Adds up hidden tables. With every desk of a region in, the random numbers are gone. */
export function addUp(tables) {
  const sum = new Uint16Array(tables[0].length);
  for (const table of tables) {
    for (let cell = 0; cell < sum.length; cell += 1) sum[cell] += table[cell];
  }
  return sum;
}

/** The most people a region's total can hold in one cell. */
export const MOST_IN_TOTAL = 49_151;

/**
 * Reads the sum as counts. Noise can push a cell just below zero, which wraps around to just below
 * 65,536, so the top quarter of the range is read as negative.
 */
export const toCounts = (sum) => Array.from(sum, (number) => (number > MOST_IN_TOTAL ? number - 65_536 : number));

/**
 * Whether these can be counts at all. If the random numbers did not cancel, about a quarter of the
 * cells is far below zero.
 *
 * :param noise: the noise that was agreed. It can push a cell a little below zero
 */
export const canBeCounts = (counts, noise) => Math.min(...counts) >= (noise === 0 ? 0 : -10 * noise - 10);

/**
 * The random numbers two desks share for one question of one edition.
 *
 * The question, the edition's name and the hash of the whole roster are mixed in, so no run is ever
 * used twice for different data. That matters: whoever holds two tables hidden by the same run can
 * subtract them, the random numbers vanish, and what changed at that one desk is in plain sight.
 */
async function sharedNumbers(secret, codeA, codeB, { epoch, roster }, question, cells) {
  const [first, second] = [codeA, codeB].sort();
  return numbersFrom(secret, epoch, ["outcome-desk/1", "hide", roster, question, first, second], cells);
}

/** Stretches a secret into as many random numbers from 0 to 65,535 as needed: HKDF, then AES. */
export async function numbersFrom(secret, salt, context, count) {
  const source = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveKey"]);
  const key = await crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: toBytes(salt), info: toBytes(context.join("|")) },
    source,
    { name: "AES-CTR", length: 256 },
    false,
    ["encrypt"],
  );
  // Each key makes a single run, so its counter can safely start at zero.
  const counter = { name: "AES-CTR", counter: new Uint8Array(16), length: 64 };
  return fromTableFile(new Uint8Array(await crypto.subtle.encrypt(counter, key, new Uint8Array(count * 2))));
}
