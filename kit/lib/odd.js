// Answers that can't be right. Behind random numbers nobody could ever notice that best and worst are
// swapped in a desk's file, or that a column is nearly always blank. So a desk looks before it hides.
//
// What to look for comes from the records of NHS England, where columns of a few hospitals have just
// these faults.

import { isAnswerBefore } from "./catalogue.js";
import { positionOf, valuesIn } from "./csv.js";
import { noAnswerIn } from "./unknown.js";

/** With fewer people than this in a file, sound answers can look the same by chance. */
const FEWEST = { swapped: 20, blank: 30, same: 50 };
/** A column is as good as blank if more than two of three people have no answer in it. */
const MOST_BLANK = 2 / 3;
/** In standard deviations: further away from zero than chance gets in 19 of 20 cases, on one side. */
const CLEARLY = 1.645;

/**
 * Looks for them in one file, in the answers after treatment and in those before it.
 *
 * :param questions: the questions that this file has answers to
 * :param sheet: the rows to count, as rowsToCount returns them
 * :return: one entry for each column that looks wrong:
 *   { is: "swapped", column, others, better, worse } if people with good answers in the `others` have
 *   bad ones here. `better` is the half that does better there: { there, here }, their average in the
 *   others and in this column, from 0 for the worst answer to 100 for the best. `worse` is the other half
 *   { is: "blank", column, people, blank, instead } if `blank` of the people have no answer. Most of
 *   them have `instead`
 *   { is: "same", column, people, answer } if all people gave the same one
 */
export function oddColumns(catalogue, questions, sheet) {
  const before = questions.filter(({ traits }) => traits.some((name) => isAnswerBefore(catalogue.traits[name])));
  return [
    ["before", before],
    ["after", questions],
  ].flatMap(([when, asked]) => [
    ...once(asked.flatMap((question) => blankOrSame(question[when], question.levels, noAnswerIn(catalogue), sheet))),
    ...swapped(once(asked.flatMap((question) => goodness(question, question[when], sheet)))),
  ]);
}

/** Two questions can count the same column in two ways, such as "little or no pain" and "no pain at all". */
const once = (entries) =>
  entries.filter(({ column }, i) => entries.findIndex((other) => other.column === column) === i);

function blankOrSame(column, levels, none, sheet) {
  const people = sheet.rows.length,
    values = valuesIn(sheet, [column]);
  const answers = values.filter(({ value }) => levels.includes(value)),
    blanks = values.filter(({ value }) => none.has(value) && !levels.includes(value));
  const [answered, blank] = [answers, blanks].map((those) => total(those.map(({ count }) => count)));
  if (people >= FEWEST.blank && blank > people * MOST_BLANK)
    return [{ is: "blank", column, people, blank, instead: blanks[0].value }];
  // To yes or no, everybody may well say the same.
  if (answered >= FEWEST.same && answers.length === 1 && levels.length > 2)
    return [{ is: "same", column, people: answered, answer: answers[0].value }];
  return [];
}

/**
 * How good everybody's answer in a column is: from 0 to 1, or null for none. The end of the scale that
 * the headline counts is the good one, unless the catalogue names the `best` answer. Without a good end,
 * or with only two answers, there is nothing to compare.
 */
function goodness({ levels, counted, best }, column, sheet) {
  const last = levels.length - 1,
    good = average([best ?? counted].flat().map((level) => levels.indexOf(level)));
  if (last < 2 || good === last / 2) return [];
  const worth = new Map(levels.map((level, i) => [level, good > last / 2 ? i / last : 1 - i / last])),
    at = positionOf(sheet, column);
  return [{ column, answers: sheet.rows.map((row) => worth.get(row[at]) ?? null) }];
}

/**
 * Whoever does well in one thing mostly does well in the others, too. A column that says the opposite is
 * the odd one out. That needs others that agree with each other: questions that have nothing to do with
 * each other contradict each other all the time. With only two, nobody can say which one is wrong.
 */
function swapped(columns) {
  const found = [];
  for (let left = columns; left.length > 1;) {
    const worst = compareEach(left).reduce((one, other) => (other.z < one.z ? other : one));
    const others = left.filter(({ column }) => column !== worst.column);
    const doAgree = others.length === 1 || average(compareEach(others).map(({ z }) => z)) >= CLEARLY;
    if (worst.z > -CLEARLY || !doAgree) break;
    const inOrder = worst.pairs.sort(([one], [other]) => one - other),
      half = Math.floor(inOrder.length / 2);
    const [worse, better] = [inOrder.slice(0, half), inOrder.slice(half)].map((pairs) => {
      const [there, here] = [0, 1].map((side) => Math.round(100 * average(pairs.map((pair) => pair[side]))));
      return { there, here };
    });
    found.push({ is: "swapped", column: worst.column, others: others.map(({ column }) => column), better, worse });
    left = others; // the next look goes without it, because it disturbs the comparison of all others
  }
  return found;
}

/**
 * For each column, how everybody's answer in it goes with the average of their answers in the others.
 *
 * :return: { column, pairs, z } for each. A pair is that average and the answer. `z` is far above zero if
 *   they rise together, and far below if one falls as the other rises
 */
function compareEach(columns) {
  const all = columns[0].answers.map((_, person) =>
    columns.map(({ answers }) => answers[person]).filter((answer) => answer !== null),
  );
  const sums = all.map(total);
  return columns.map(({ column, answers }) => {
    const pairs = answers.flatMap((here, person) =>
      here === null || all[person].length < 2 ? [] : [[(sums[person] - here) / (all[person].length - 1), here]],
    );
    return {
      column,
      pairs,
      z: pairs.length < FEWEST.swapped ? 0 : Math.atanh(correlation(pairs)) * Math.sqrt(pairs.length - 3),
    };
  });
}

/** Pearson's correlation, from -1 to 1. If one side is always the same, it is 0. */
function correlation(pairs) {
  const [one, other] = [0, 1].map((side) => {
    const values = pairs.map((pair) => pair[side]),
      middle = average(values);
    return values.map((value) => value - middle);
  });
  const product = (left, right) => total(left.map((value, i) => value * right[i]));
  const spread = Math.sqrt(product(one, one) * product(other, other));
  return spread > 0 ? Math.max(-1, Math.min(1, product(one, other) / spread)) : 0;
}

const total = (numbers) => numbers.reduce((sum, number) => sum + number, 0);
const average = (numbers) => total(numbers) / numbers.length;
