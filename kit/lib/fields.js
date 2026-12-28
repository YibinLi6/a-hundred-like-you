// What each field of the kit's files has to hold, whatever file it is in.
//
// The files come from other people. A value of another kind than expected could switch off a
// protection without a word: a noise of "5" with an invisible sign behind it looks like noise to
// people and is none to a computer. So every file is checked before anything in it is used.

import { isPublicKey } from "./keys.js";
import { PlainError } from "./plain-error.js";
import { isClean, isName, LONGEST_NAME, shown } from "./text.js";

/** More noise than this leaves nothing to read. It is more likely a slip at the keyboard. */
export const MOST_NOISE = 100;

const fits = (pattern) => (value) => typeof value === "string" && pattern.test(value);

/** Whether this can be the id of a region or a question, or the label of an edition. */
export const isId = fits(/^[a-z0-9][a-z0-9-]{0,59}$/);
/** Whether this can be a desk's code. It becomes a folder, right next to the one called "bundles". */
export const isCode = fits(/^(?!bundles$)[a-z0-9][a-z0-9-]{0,39}$/i);
export const isNoise = (value) => Number.isFinite(value) && value >= 0 && value <= MOST_NOISE;

const ID = [isId, "at most 60 small letters, digits and hyphens"];
const KEY = [isPublicKey, 'a public key, just as "keys" makes it'];
const HASH = [fits(/^[0-9a-f]{64}$/), "a hash of 64 hex digits"];

const RULES = {
  id: ID,
  region: ID,
  name: [isName, `a name of at most ${LONGEST_NAME} signs, with none that nobody can see`],
  epoch: [fits(/^[a-z0-9][a-z0-9-]{0,59}\.[0-9a-f]{32}$/), 'the name of an edition, just as "roster" makes it'],
  noise: [isNoise, `a number from 0 to ${MOST_NOISE}`],
  code: [isCode, 'at most 40 letters from A to Z, digits and hyphens, and not "bundles"'],
  statement: [isClean, "a text with no signs that nobody can see"],
  origin: [isAddress, "a web address"],
  agree: KEY,
  sign: KEY,
  catalogue: HASH,
  roster: HASH,
  own: HASH,
  file: [
    fits(/^[a-z0-9][a-z0-9-]{0,59}\.[a-z0-9]{1,8}$/),
    'the name of a file in the desk\'s folder, such as "usual.json"',
  ],
  sha256: HASH,
  bin: HASH,
  json: HASH,
};

/** Says in words what is wrong with these fields of a file, or null if nothing is. */
export async function problemIn(file, fields) {
  const fit = await Promise.all(fields.map((field) => RULES[field][0](file?.[field])));
  const wrong = fields[fit.indexOf(false)];
  if (wrong === undefined) return null;
  const value = file?.[wrong];
  return `${value === undefined ? `has no "${wrong}"` : `says "${wrong}": ${shown(value)}`}. That has to be ${RULES[wrong][1]}`;
}

/**
 * Makes sure that these fields of a file hold what they should.
 *
 * :param what: the name of the file, for the message
 */
export async function checkFields(file, fields, what) {
  const problem = await problemIn(file, fields);
  if (problem) throw new PlainError(`${what} ${problem}. Do not use this file. Ask for a new one.`);
}

function isAddress(value) {
  try {
    return isClean(value) && /^https?:$/.test(new URL(value).protocol);
  } catch {
    return false;
  }
}
