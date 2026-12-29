// The catalogue says which questions there are, which columns hold the answers, and which traits
// make two people alike. Every desk of a region uses the same one. README.md explains the format.

import { compactJson, sha256 } from "./bytes.js";
import { isId } from "./fields.js";
import { layoutOf } from "./layout.js";
import { PlainError } from "./plain-error.js";
import { shown } from "./text.js";

/** More cells than this and a table is mostly empty: too many traits for too few people. */
const MOST_CELLS = 20_000;

/** The catalogue's fingerprint. The roster names it, so a desk can't count with another catalogue by mistake. */
export const catalogueHash = (catalogue) => sha256(compactJson(catalogue));

/** Reads a catalogue and checks that desks can count with it. */
export function parseCatalogue(text) {
  let catalogue;
  try {
    catalogue = JSON.parse(text);
  } catch (error) {
    throw new PlainError(`The catalogue is not valid JSON: ${error.message}`);
  }
  if (!Array.isArray(catalogue?.questions) || catalogue.questions.length === 0) {
    throw new PlainError('The catalogue has no questions. It needs a list called "questions" with at least one in it.');
  }
  if (catalogue.rows !== undefined) checkRows(catalogue.rows ?? {});
  if (catalogue.noAnswer !== undefined && !areTexts(catalogue.noAnswer)) {
    throw new PlainError(
      `"noAnswer" in the catalogue has to be a list, with each entry in quotation marks, such as ["9", "not answered"].`,
    );
  }
  for (const [name, trait] of Object.entries(catalogue.traits ?? {})) checkTrait(name, trait);
  const seen = new Set();
  catalogue.questions.forEach((question, i) => {
    if (question === null) throw new PlainError(`Question ${i + 1} in the catalogue is empty.`);
    checkQuestion(catalogue, question);
    if (seen.has(question.id)) throw new PlainError(`Two questions are called "${question.id}". Give each its own id.`);
    seen.add(question.id);
  });
  const without = catalogue.questions.filter(({ joint }) => joint === undefined);
  if (without.length > 0 && without.length < catalogue.questions.length)
    throw new PlainError(
      `Some questions in the catalogue have a "joint", and "${without[0].id}" has none. It would count nobody. Give every question one, or none of them.`,
    );
  return catalogue;
}

export function questionOf(catalogue, id) {
  const question = catalogue.questions.find((entry) => entry.id === id);
  if (question) return question;
  const known = catalogue.questions.map((entry) => entry.id).join(", ");
  throw new PlainError(`The catalogue has no question "${id}". It has: ${known}.`);
}

/** Whether a trait is the same question asked before treatment, so that it needs no column of its own. */
export const isAnswerBefore = (trait) => !trait.column && !trait.countOf;

/** The values of a trait's column that belong in each bin. Without a map, the bins are the answers themselves. */
export const valuesOf = ({ bins, map }) => map ?? Object.fromEntries(bins.map((bin) => [bin, [bin]]));

/** Whether a question leaves this desk's answers out, because they are known to be unusable. */
export const leavesOut = (question, code) => (question.leaveOut ?? []).some((start) => code.startsWith(start));

/** A CSV holds nothing but text. A number without quotation marks would never be found in it. */
const areTexts = (list) => Array.isArray(list) && list.every((entry) => typeof entry === "string");
/** What stands in a list twice would be counted twice, or never. */
const areDifferent = (list) => areTexts(list) && new Set(list).size === list.length;
const isText = (value) => typeof value === "string" && value !== "";

/** Without "column", every row would be counted. So a slip in that word must not go by in silence. */
function checkRows({ column, keep, deskColumn }) {
  const wrong = (what) => new PlainError(`"rows" in the catalogue needs ${what}`);
  if (column !== undefined || keep !== undefined || deskColumn === undefined) {
    if (!isText(column)) throw wrong('"column" in quotation marks: the column that says which rows count.');
    if (!areTexts(keep) || keep.length === 0)
      throw wrong(`"keep": the list of values in "${column}" that count, each in quotation marks.`);
  }
  if (deskColumn !== undefined && !isText(deskColumn))
    throw wrong('"deskColumn" in quotation marks: the column with the desk\'s code.');
}

function checkTrait(name, trait) {
  const wrong = (what) => new PlainError(`Trait "${name}" in the catalogue ${what}`);
  if (trait === null) throw wrong("is empty.");
  const { bins, column, map, countOf, equals } = trait;
  if (!areDifferent(bins) || bins.length < 2)
    throw wrong(
      'needs a list called "bins" with at least two entries, each in quotation marks and none of them twice.',
    );
  if (countOf) {
    if (!areDifferent(countOf) || countOf.length === 0)
      throw wrong(
        'counts columns, so "countOf" has to be a list of their names, each in quotation marks and none of them twice.',
      );
    const last = bins.length - 1;
    // Everybody with more than the last number is counted there, so it has to say so.
    const fits = bins.every(
      (bin, i) => (i === last && bin === `${i}+`) || (bin === String(i) && (i < last || i >= countOf.length)),
    );
    if (!fits)
      throw wrong(
        `counts columns, so its bins must look like 0, 1 or 2+, in this order and without a gap. The last one needs the + if somebody can have more than that, and here it is up to ${countOf.length}.`,
      );
    if (typeof equals !== "string")
      throw wrong('counts columns, so it needs "equals": the value that means yes, in quotation marks.');
    return;
  }
  if (!bins.includes("?")) throw wrong('needs the bin "?" for people who did not answer.');
  if (column !== undefined && !isText(column))
    throw wrong('needs "column" in quotation marks: the column with the answer.');
  if (map === undefined ? column : typeof map !== "object" || map === null)
    throw wrong('needs a "map" from each bin to the values that belong in it.');
  for (const [bin, values] of Object.entries(map ?? {})) {
    if (!bins.includes(bin)) throw wrong(`maps values to "${bin}", which is not one of its bins.`);
    if (!areTexts(values)) throw wrong(`needs a list of values for "${bin}" in its "map", each in quotation marks.`);
  }
  const values = Object.values(map ?? {}).flat(),
    twice = values.find((value, i) => values.indexOf(value) !== i);
  if (twice !== undefined) throw wrong(`has ${shown(twice)} in its "map" twice. Each value belongs in one bin only.`);
}

function checkQuestion(catalogue, question) {
  const { id, levels, counted, best, traits, after, before, leaveOut } = question;
  if (!isId(id)) {
    throw new PlainError(
      `${shown(id)} can't be a question id, because it becomes a file name. Use at most 60 small letters, digits and hyphens.`,
    );
  }
  const wrong = (what) => new PlainError(`Question "${id}" in the catalogue ${what}`);
  if (!isText(after)) throw wrong('needs "after" in quotation marks: the column with the answers after treatment.');
  for (const field of ["name", "can", "before"]) {
    if (typeof (question[field] ?? "") !== "string") throw wrong(`needs "${field}" in quotation marks.`);
  }
  if (question.joint !== undefined && !isText(question.joint))
    throw wrong('needs "joint" in quotation marks, or none at all.');
  if (!areTexts(leaveOut ?? []))
    throw wrong('needs "leaveOut" to be a list of desks\' codes, each in quotation marks.');
  if (!areDifferent(levels) || levels.length < 2)
    throw wrong(
      'needs "levels": the list of possible answers, at least two, each in quotation marks and none of them twice.',
    );
  if (!areDifferent(counted) || counted.length === 0 || !counted.every((level) => levels.includes(level))) {
    throw wrong(
      'needs "counted": the levels behind the headline, each of them one of its levels and none of them twice.',
    );
  }
  checkOthers(question, wrong);
  if (best !== undefined && best !== null && best !== levels[0] && best !== levels.at(-1))
    throw wrong('needs "best" to be the first or the last of its levels, or no "best" at all.');
  if (!areDifferent(traits)) throw wrong('needs "traits": a list of their names, none of them twice. It may be empty.');
  for (const name of traits) {
    if (!Object.hasOwn(catalogue.traits ?? {}, name))
      throw wrong(`uses the trait "${name}", which is not described under "traits".`);
    if (isAnswerBefore(catalogue.traits[name]) && !before)
      throw wrong(
        `uses the trait "${name}", which reads the answer before treatment, so it needs "before": the column with that answer.`,
      );
  }
  const { size } = layoutOf(catalogue, question);
  if (size > MOST_CELLS) throw wrong(`would need a table of ${size} cells. Use fewer traits, or fewer bins.`);
}

/** The headline and the others together have to be everybody, each of them once. */
function checkOthers({ levels, counted, others }, wrong) {
  if (others === undefined || others === null) return;
  const isGroup = (group) =>
    areTexts(group?.levels) && group.levels.length > 0 && isText(group.text) && group.text.includes("{n}");
  if (!Array.isArray(others) || !others.every(isGroup)) {
    throw wrong(
      `needs "others" to be a list of groups. Each has "levels", which is a list, and a "text" with {n} in it, such as { "levels": ["no"], "text": "{n} could not." }.`,
    );
  }
  const named = [...counted, ...others.flatMap((group) => group.levels)];
  const odd = [...levels, ...named].find(
    (level) => !levels.includes(level) || named.filter((one) => one === level).length !== 1,
  );
  if (odd !== undefined)
    throw wrong(`needs every level once, either in "counted" or in the "levels" of "others". Look at ${shown(odd)}.`);
}
