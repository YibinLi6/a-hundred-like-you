// What a region is: a list of desks that agreed on one catalogue, one edition and each other's
// public keys. That agreement is the roster. region.json is the roster plus the hashes of
// everything the desks published under it.

import { compactJson, sha256, toHex } from "./bytes.js";
import { leavesOut } from "./catalogue.js";
import { checkFields, isId } from "./fields.js";
import { PlainError } from "./plain-error.js";
import { listed, shown } from "./text.js";

/** The version of the file format. Every file of the kit names it. */
export const FORMAT = "outcome-desk/1";

/** With two desks, each could work out the other's table by taking its own away from the total. */
export const FEWEST_DESKS = 3;

/** Reads one of the kit's JSON files. Whoever reads it then checks it with one of the functions below. */
export function parseFile(text, what) {
  let file;
  try {
    file = JSON.parse(text);
  } catch {
    throw new PlainError(`${what} is not valid JSON. It may be cut short, or not the file you meant.`);
  }
  if (file?.format === FORMAT) return file;
  const found = file?.format ? `has the format ${shown(file.format)}` : "names no format";
  throw new PlainError(`${what} ${found}, but this kit reads "${FORMAT}". Check that it is the right file.`);
}

/** Makes sure that a roster is sound, so that each desk can hide behind the others in it. */
export async function checkRoster(roster, what = "The roster") {
  await checkFields(roster, ["id", "name", "epoch", "catalogue", "noise"], what);
  const desks = listOf(roster, "desks", what);
  if (desks.length < FEWEST_DESKS) {
    throw new PlainError(
      `A region needs at least ${FEWEST_DESKS} desks, and this list has ${desks.length}. With two, each could work out the other's answers by taking its own away from the total.`,
    );
  }
  await checkEach(desks, (desk, i) =>
    checkFields(desk, ["code", "name", "agree", "sign"], `Desk ${i + 1} in ${what.replace(/^The /, "the ")}`),
  );
  checkDifferent(desks);
}

/**
 * Makes sure that every question is counted at enough desks. A desk that a question leaves out has nothing
 * but zeros in its hidden table, so for that question nobody can hide behind it.
 */
export function checkLeftOut({ desks }, { questions }) {
  const countingAt = new Map(
    questions.map((question) => [question, desks.filter(({ code }) => !leavesOut(question, code))]),
  );
  const named = (some) => listed(some.map(({ name, code }) => `${name} (${code})`));
  for (const [{ id }, counting] of countingAt) {
    if (counting.length === 0 || counting.length >= FEWEST_DESKS) continue;
    throw new PlainError(
      `The question "${id}" counts only ${counting.length} of ${desks.length} desks: ${named(counting)}. The total of one desk is its own table, and with two, each could work out the other's. Leave the others out as well, or drop the question, in "leaveOut" in the catalogue.`,
    );
  }
  // Two totals of the same answers differ only by the desks that one of them leaves out.
  const first = new Map();
  for (const [question, counting] of countingAt) {
    const answers = JSON.stringify([question.joint, question.after]),
      other = first.get(answers);
    if (!other) first.set(answers, question);
    const left = other ? desks.filter((desk) => counting.includes(desk) !== countingAt.get(other).includes(desk)) : [];
    if (left.length === 0) continue;
    throw new PlainError(
      `The questions "${other.id}" and "${question.id}" count the same answers, but not at the same desks. Whoever takes one total away from the other has what only one of them counts, the answers from ${named(left)}. Let "leaveOut" in the catalogue name the same desks for both, or drop one of the questions.`,
    );
  }
}

/** Makes sure that region.json is sound: a roster, and the hash of everything published under it. */
export async function checkRegionFile(region) {
  await checkRoster(region, "region.json");
  await checkEach(region.desks, (desk) => checkFields(desk, ["sha256"], `The entry of ${desk.name} in region.json`));
  await checkEach(extraFiles(region), ({ desk, file, hash }) =>
    checkFields({ file, sha256: hash }, ["file", "sha256"], `The entry of ${desk.name} in region.json`),
  );
  await checkEach(byQuestion(region, "bundles", "region.json"), ([id, hashes]) =>
    checkFields(hashes, ["bin", "json"], `The entry of "${id}" in region.json`),
  );
}

/**
 * Files that somebody else put into the desks' folders, such as what is usual in other hospitals. No
 * desk signs them, so the region's list names their hashes, under `extra` in the entry of the desk.
 *
 * :return: a list of { desk, file, hash }
 */
export const extraFiles = ({ desks }) =>
  desks.flatMap((desk) => Object.entries(desk.extra ?? {}).map(([file, hash]) => ({ desk, file, hash })));

/** Makes sure that desk.json is sound: what a desk says about itself, and the hash of each of its tables. */
export async function checkStatement(statement) {
  await checkFields(
    statement,
    ["code", "name", "statement", "region", "epoch", "catalogue", "roster", "noise", "agree", "sign", "own"],
    "desk.json",
  );
  await checkEach(byQuestion(statement, "tables", "desk.json"), ([id, sha]) =>
    checkFields({ sha256: sha }, ["sha256"], `The entry of "${id}" in desk.json`),
  );
}

/** Makes sure that epoch.json is sound: a site's list of regions, with the hash of each region.json. */
export async function checkEpoch(epoch) {
  const regions = listOf(epoch, "regions", "epoch.json");
  if (regions.length === 0) throw new PlainError("epoch.json names no region, so there is nothing to read.");
  await checkEach(regions, (region, i) => checkFields(region, ["origin", "sha256"], `Region ${i + 1} in epoch.json`));
}

/**
 * A desk hides behind the numbers it shares with the others. If one of them were in the list twice,
 * there would be fewer to hide behind than it seems. And a desk that somebody made up must not pass
 * for a real clinic by taking its name, in whatever way that is written. A letter from another alphabet
 * that looks the same gets past this. But then people see the name twice in the list.
 */
function checkDifferent(desks) {
  const seen = new Map();
  for (const { code, name, agree, sign } of desks) {
    for (const [what, mark] of [
      ["code", folderOf(code)],
      ["name", name.normalize("NFKC").toLowerCase()],
      ["keys", agree],
      ["keys", sign],
    ]) {
      const same = seen.get(`${what} ${mark}`);
      if (same) throw new PlainError(`${name} (${code}) and ${same} have the same ${what}. Every desk needs its own.`);
      seen.set(`${what} ${mark}`, `${name} (${code})`);
    }
  }
}

/** Checks all entries at once, and speaks of the first one that is wrong. */
async function checkEach(entries, check) {
  const checks = await Promise.allSettled(entries.map(check));
  const failed = checks.find(({ status }) => status === "rejected");
  if (failed) throw failed.reason;
}

function listOf(file, field, what) {
  if (Array.isArray(file[field])) return file[field];
  throw new PlainError(`${what} has no list of "${field}". Do not use this file. Ask for a new one.`);
}

/** What a file says about each question, as pairs of the question's id and that. */
function byQuestion(file, field, what) {
  const entries = Object.entries(file[field] ?? {});
  if (entries.length > 0 && entries.every(([id]) => isId(id))) return entries;
  throw new PlainError(
    `${what} has no proper list of "${field}", with one entry for each question. Do not use this file. Ask for a new one.`,
  );
}

/**
 * Makes the list for a new edition.
 *
 * :param label: what people call the edition, such as 2027-spring
 * :param catalogue: the catalogue's hash
 * :param desks: what the desk.public.json of each desk holds
 */
export async function makeRoster({ id, name, label, catalogue, noise = 0, desks }) {
  const roster = rosterOf({
    id,
    name,
    // The random part makes sure that no two editions have the same name, whatever people call them.
    epoch: `${label}.${toHex(crypto.getRandomValues(new Uint8Array(16)))}`,
    catalogue,
    noise,
    desks: [...desks].sort((a, b) => (a.code < b.code ? -1 : 1)),
  });
  await checkRoster(roster);
  return roster;
}

/** The roster inside a region.json, or a roster as it is: what every desk agreed to. */
export function rosterOf({ id, name, epoch, catalogue, noise, desks }) {
  const listed = desks.map(({ code, name: deskName, agree, sign }) => ({ code, name: deskName, agree, sign }));
  return { format: FORMAT, id, name, epoch, catalogue, noise, desks: listed };
}

/** Each desk signs this hash, so nobody can add, drop or swap a desk afterwards. */
export const rosterHash = (roster) => sha256(compactJson(rosterOf(roster)));

/** Whether a desk signed its statement for just this list, and as this desk in it. `roster` is the hash of the list. */
export function isSignedFor(statement, { id, epoch, catalogue, noise }, { code, name, agree, sign }, roster) {
  const agreed = { code, name, region: id, epoch, catalogue, roster, noise, agree, sign };
  return Object.keys(agreed).every((field) => statement[field] === agreed[field]);
}

/**
 * What all random numbers of an edition are made from, next to the keys: its name, and the hash of
 * the whole roster. With another desk, another key, other questions or other noise, all are new.
 */
export const editionOf = async (roster) => ({ epoch: roster.epoch, roster: await rosterHash(roster) });

/**
 * The roster's hash in a form that people can read to each other. It has to be this long. Whoever
 * makes the list could otherwise try until two different lists have the same number.
 */
export const listNumber = async (roster) => (await rosterHash(roster)).slice(0, 40).match(/.{4}/g).join(" ");

/** The folder of a desk inside its region's site. */
export const folderOf = (code) => code.toLowerCase();
