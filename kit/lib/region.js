// What a region is: a list of desks that agreed on one catalogue, one edition and each other's
// public keys. That agreement is the roster. region.json is the roster plus the hashes of
// everything the desks published under it.

import { compactJson, sha256 } from "./bytes.js";
import { PlainError } from "./plain-error.js";

/** The version of the file format. Every file of the kit names it. */
export const FORMAT = "outcome-desk/1";

/** With two desks, each could work out the other's table by taking its own away from the total. */
export const FEWEST_DESKS = 3;

/** Reads one of the kit's JSON files and makes sure that it is one. */
export function parseFile(text, what) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    throw new PlainError(`${what} is not valid JSON. It may be cut short, or not the file you meant.`);
  }
  if (file?.format === FORMAT) return file;
  const found = file?.format ? `has the format "${file.format}"` : "names no format";
  throw new PlainError(`${what} ${found}, but this kit reads "${FORMAT}". Check that it is the right file.`);
}

/**
 * Makes sure that these desks can hide each other. A desk hides behind the numbers it shares with
 * the others, so a list with too few of them, or with one desk in it twice, leaves tables readable.
 */
export function checkDesks(desks) {
  if (desks.length < FEWEST_DESKS) {
    throw new PlainError(`A region needs at least ${FEWEST_DESKS} desks, and this list has ${desks.length}. With two, each could work out the other's answers by taking its own away from the total.`);
  }
  const seen = new Map();
  for (const { code, name, agree, sign } of desks) {
    for (const mark of [folderOf(code), agree, sign]) {
      if (seen.has(mark)) throw new PlainError(`${name} and ${seen.get(mark)} have the same ${mark === folderOf(code) ? "code" : "keys"}. Every desk needs its own.`);
      seen.set(mark, name);
    }
  }
}

/** The roster inside a region.json, or a roster as it is: the fields every desk agreed to. */
export function rosterOf({ id, name, epoch, catalogue, noise, desks }) {
  const listed = desks.map(({ code, name: deskName, agree, sign }) => ({ code, name: deskName, agree, sign }));
  return { format: FORMAT, id, name, epoch, catalogue, noise, desks: listed };
}

/** Each desk signs this hash, so nobody can add, drop or swap a desk afterwards. */
export const rosterHash = (roster) => sha256(compactJson(rosterOf(roster)));

/**
 * The roster's hash in a form that people can read to each other. It has to be this long. Whoever
 * makes the list could otherwise try until two different lists have the same number.
 */
export const listNumber = async (roster) => (await rosterHash(roster)).slice(0, 40).match(/.{4}/g).join(" ");

/** The folder of a desk inside its region's site. */
export const folderOf = (code) => code.toLowerCase();
