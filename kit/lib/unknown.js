// Answers that are not in the catalogue. A desk counts them as no answer, which is right for a slip
// here and there. But if a file spells a whole answer in another way, everybody who gave it is left
// out. So a desk has to hear of them before it publishes.

import { valuesOf } from "./catalogue.js";
import { positionOf } from "./csv.js";

/** More unknown answers than this, of 100 in one column, are no slips any more. */
const MOST_UNKNOWN = 5;

/**
 * Looks for them in one file.
 *
 * :param questions: the questions that this file has answers to
 * :param sheet: the rows to count, as rowsToCount returns them
 * :return: one entry for each column that has any: { column, unknown, people, example, known, isTooMany }.
 *   Of the `people` with an answer, `unknown` gave one that is not among the `known` ones, most
 *   often the `example`.
 */
export function unknownAnswers(catalogue, questions, sheet) {
  return [...answersTo(catalogue, questions)].flatMap(([column, { known, none }]) => {
    const answers = valuesIn(sheet, [column]).filter(({ value }) => known.has(value) || !none.has(value));
    const others = answers.filter(({ value }) => !known.has(value));
    if (others.length === 0) return [];
    const unknown = total(others), people = total(answers);
    return [{ column, unknown, people, example: others[0].value, known: [...known], isTooMany: unknown * 100 > people * MOST_UNKNOWN }];
  });
}

/**
 * Looks for traits that count how many columns say yes, when not a single row does. The file may just
 * have another word for it, and then everybody would count as having none. That is worse than a
 * missing answer: it is a wrong one.
 *
 * :return: one entry for each such trait: { name, columns, equals, said }, where `said` lists what the
 *   columns hold instead
 */
export function missingYes(catalogue, questions, sheet) {
  const names = new Set(questions.flatMap(({ traits }) => traits).filter((name) => catalogue.traits[name].countOf));
  const none = noAnswerIn(catalogue);
  return [...names].flatMap((name) => {
    const { countOf, equals } = catalogue.traits[name];
    const said = valuesIn(sheet, countOf).map(({ value }) => value).filter((value) => !none.has(value));
    return said.length === 0 || said.includes(equals) ? [] : [{ name, columns: countOf.length, equals, said }];
  });
}

/** For each column that these questions read: the answers the catalogue knows, and what stands for none. */
function answersTo(catalogue, questions) {
  const columns = new Map();
  const add = (column, answers, none = []) => {
    const before = columns.get(column) ?? { known: [], none: noAnswerIn(catalogue) };
    columns.set(column, { known: new Set([...before.known, ...answers]), none: new Set([...before.none, ...none]) });
  };
  for (const { after, before, levels, traits } of questions) {
    add(after, levels);
    for (const trait of traits.map((name) => catalogue.traits[name]).filter(({ countOf }) => !countOf)) {
      const { "?": none, ...groups } = valuesOf(trait);
      add(trait.column ?? before, Object.values(groups).flat(), none);
    }
  }
  return columns;
}

/** What stands for a missing answer in every column. */
const noAnswerIn = ({ noAnswer = [] }) => new Set(["", "?", ...noAnswer]);

/** Every value in these columns once, with the number of times it is there. The most frequent comes first. */
function valuesIn(sheet, columns) {
  const times = new Map();
  for (const at of columns.map((column) => positionOf(sheet, column))) {
    for (const row of sheet.rows) times.set(row[at], (times.get(row[at]) ?? 0) + 1);
  }
  return [...times].map(([value, count]) => ({ value, count })).sort((a, b) => b.count - a.count);
}

const total = (values) => values.reduce((sum, { count }) => sum + count, 0);
