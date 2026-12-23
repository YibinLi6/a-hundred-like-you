// From what the visitor chose to a catalogue: the file that tells every desk what to count and how.

import { parseCatalogue, PlainError } from "../kit.js";

const MOST_CELLS = 20_000; // the kit's own limit, checked here to say it in the page's words

/**
 * Makes a catalogue with one question.
 *
 * :param after: the column with the answers after treatment, as columnsOf describes it
 * :param before: the column with the same question before treatment, or null
 * :param counted: the answers that count, a list of values of `after`
 * :param others: up to two more columns that make two people alike
 */
export function catalogueFrom({ after, before, counted, others }) {
  const isSame = before && before.kind === "answers" && shares(before, after);
  const levels = isSame ? union(textsOf(after), textsOf(before)) : textsOf(after);
  const traits = {};
  if (isSame) traits.now = { bins: [...levels, "?"] };
  else if (before) traits.now = traitFrom(before);
  for (const column of others) traits[freeName(slug(column.name) || "trait", traits)] = traitFrom(column);

  const question = {
    id: slug(after.name) || "question",
    name: after.name,
    ...(isSame ? { before: before.name } : {}),
    after: after.name,
    levels,
    counted: levels.filter((level) => counted.includes(level)),
    traits: Object.keys(traits),
  };
  const cells = Object.values(traits).reduce((product, { bins }) => product * bins.length, levels.length);
  if (cells > MOST_CELLS) {
    throw new PlainError(`That would make a table of ${cells.toLocaleString("en-GB")} squares, and the kit stops at ${MOST_CELLS.toLocaleString("en-GB")}. Compare people by fewer things, or by columns with fewer different answers.`);
  }
  const noAnswer = [...new Set([after, before, ...others].flatMap((column) => column?.noAnswer ?? []))];
  // The kit has the last word on whether desks can count with it.
  return parseCatalogue(JSON.stringify({ noAnswer, traits, questions: [question] }));
}

function traitFrom(column) {
  const groups = column.groups
    ? column.groups.map(({ name, texts }) => [name, wholeNumbers(texts)])
    : column.values.map(({ text }) => [text, [text]]);
  return { bins: [...groups.map(([name]) => name), "?"], column: column.name, map: Object.fromEntries(groups) };
}

const textsOf = (column) => {
  const texts = column.values.map(({ text }) => text);
  return column.areNumbers ? wholeNumbers(texts) : texts;
};

/**
 * Another clinic may well have a score that nobody has here, such as 17 between 16 and 18. A desk
 * does not count what the catalogue leaves out, so whole numbers are listed without gaps.
 */
function wholeNumbers(texts) {
  if (!texts.every((text) => /^(0|[1-9]\d*)$/.test(text))) return texts;
  const [first, last] = [Number(texts[0]), Number(texts.at(-1))];
  return last - first > 400 ? texts : Array.from({ length: last - first + 1 }, (_, i) => String(first + i));
}

const shares = (one, other) => one.values.some(({ text }) => other.values.some((value) => value.text === text));
const union = (first, second) => [...new Set([...first, ...second])];

/** "Gehen, spät" > "gehen-spat": question ids become file names. */
const slug = (name) => name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40).replace(/-$/, "");

function freeName(name, taken) {
  if (!Object.hasOwn(taken, name)) return name;
  let number = 2;
  while (Object.hasOwn(taken, `${name}-${number}`)) number += 1;
  return `${name}-${number}`;
}
