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
  if (!Array.isArray(catalogue.questions) || catalogue.questions.length === 0) {
    throw new PlainError("The catalogue has no questions. It needs a list called \"questions\" with at least one in it.");
  }
  const { rows, noAnswer = [] } = catalogue;
  if (rows?.column && !areTexts(rows.keep)) {
    throw new PlainError(`"rows" in the catalogue needs "keep": the list of values in "${rows.column}" that count, each in quotation marks.`);
  }
  if (!areTexts(noAnswer)) {
    throw new PlainError(`"noAnswer" in the catalogue has to be a list, with each entry in quotation marks, such as ["9", "not answered"].`);
  }
  for (const [name, trait] of Object.entries(catalogue.traits ?? {})) checkTrait(name, trait);
  const seen = new Set();
  for (const question of catalogue.questions) {
    checkQuestion(catalogue, question);
    if (seen.has(question.id)) throw new PlainError(`Two questions are called "${question.id}". Give each its own id.`);
    seen.add(question.id);
  }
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

function checkTrait(name, trait) {
  const wrong = (what) => new PlainError(`Trait "${name}" in the catalogue ${what}`);
  if (!areTexts(trait.bins) || trait.bins.length < 2) throw wrong("needs a list called \"bins\" with at least two entries, each in quotation marks.");
  if (trait.countOf) {
    if (!areTexts(trait.countOf)) throw wrong("counts columns, so \"countOf\" has to be a list of their names, each in quotation marks.");
    if (!trait.bins.every((bin) => /^\d+\+?$/.test(bin))) throw wrong("counts columns, so its bins must look like 0, 1 or 2+.");
    if (typeof trait.equals !== "string") throw wrong("counts columns, so it needs \"equals\": the value that means yes, in quotation marks.");
    return;
  }
  if (!trait.bins.includes("?")) throw wrong("needs the bin \"?\" for people who did not answer.");
  if (trait.column && !trait.map) throw wrong("needs a \"map\" from each bin to the values that belong in it.");
  for (const [bin, values] of Object.entries(trait.map ?? {})) {
    if (!trait.bins.includes(bin)) throw wrong(`maps values to "${bin}", which is not one of its bins.`);
    if (!areTexts(values)) throw wrong(`needs a list of values for "${bin}" in its "map", each in quotation marks.`);
  }
}

function checkQuestion(catalogue, question) {
  const { id, levels, counted, traits, after, before } = question;
  if (!isId(id)) {
    throw new PlainError(`${shown(id)} can't be a question id, because it becomes a file name. Use at most 60 small letters, digits and hyphens.`);
  }
  const wrong = (what) => new PlainError(`Question "${id}" in the catalogue ${what}`);
  if (!after) throw wrong("needs \"after\": the column with the answers after treatment.");
  if (!areTexts(levels) || levels.length < 2) throw wrong("needs \"levels\": the list of possible answers, at least two, each in quotation marks.");
  if (!Array.isArray(counted) || counted.length === 0 || !counted.every((level) => levels.includes(level))) {
    throw wrong("needs \"counted\": the levels behind the headline, each of them one of its levels.");
  }
  if (!Array.isArray(traits)) throw wrong("needs \"traits\": a list, which may be empty.");
  for (const name of traits) {
    const trait = catalogue.traits?.[name];
    if (!trait) throw wrong(`uses the trait "${name}", which is not described under "traits".`);
    if (isAnswerBefore(trait) && !before) throw wrong(`uses the trait "${name}", which reads the answer before treatment, so it needs "before": the column with that answer.`);
  }
  const { size } = layoutOf(catalogue, question);
  if (size > MOST_CELLS) throw wrong(`would need a table of ${size} cells. Use fewer traits, or fewer bins.`);
}
