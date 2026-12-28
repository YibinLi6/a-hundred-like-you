// From what the visitor chose to a catalogue: the file that tells every desk what to count and how.

import { parseCatalogue, PlainError } from "../kit.js";
import { answersAfter, isNoAnswer, isSameQuestion, wholeNumbers } from "./columns.js";

const MOST_CELLS = 20_000; // the kit's own limit, checked here to say it in the page's words

/**
 * Makes a catalogue with one question.
 *
 * :param after: the column with the answers after treatment, as columnsOf describes it
 * :param before: the column with the same question before treatment, or null
 * :param counted: the answers that count, some of those that answersAfter gives
 * :param others: up to two more columns that make two people alike
 * :param order: the answers from best to worst, as answersAfter takes them
 */
export function catalogueFrom({ after, before, counted, others, order }) {
  const isSame = isSameQuestion(after, before),
    answers = answersAfter({ after, before, order }).map(({ text }) => text),
    levels = wholeNumbers(answers);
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
    counted: levels.filter(counts(answers, counted)),
    traits: Object.keys(traits),
  };
  const cells = Object.values(traits).reduce((product, { bins }) => product * bins.length, levels.length);
  if (cells > MOST_CELLS) {
    throw new PlainError(
      `That would make a table of ${cells.toLocaleString("en-GB")} squares, and the kit stops at ${MOST_CELLS.toLocaleString("en-GB")}. Compare people by fewer things, or by columns with fewer different answers.`,
    );
  }
  // A 9 that means no answer in one column may be a number like the others in the next. So that goes into the
  // visitor's own words, and only what nobody could take for an answer goes in here.
  const noAnswer = [...new Set([after, before, ...others].flatMap((column) => column?.noAnswer ?? []))].filter(
    isNoAnswer,
  );
  // The kit has the last word on whether desks can count with it.
  return parseCatalogue(JSON.stringify({ noAnswer, traits, questions: [question] }));
}

/** A number that nobody has here lies between two that somebody has. It counts if both of them do. */
const counts = (answers, counted) => (level, i, levels) => {
  if (answers.includes(level)) return counted.includes(level);
  const isAnswer = (one) => answers.includes(one);
  return counted.includes(levels.slice(0, i).findLast(isAnswer)) && counted.includes(levels.slice(i).find(isAnswer));
};

function traitFrom({ name: column, groups, values }) {
  const bins = groups?.map(({ name, texts }) => [name, texts]) ?? values.map(({ text }) => [text, [text]]);
  return { bins: [...bins.map(([name]) => name), "?"], column, map: Object.fromEntries(bins) };
}

/** "Gehen, spät" > "gehen-spat": question ids become file names. */
const slug = (name) =>
  name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40)
    .replace(/-$/, "");

function freeName(name, taken) {
  if (!Object.hasOwn(taken, name)) return name;
  let number = 2;
  while (Object.hasOwn(taken, `${name}-${number}`)) number += 1;
  return `${name}-${number}`;
}
