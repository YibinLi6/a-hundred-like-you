// What only the visitor can know about a file. One answer may be another one with a slip of the pen, and a
// 9 may stand for "not answered". Either would make a wrong figure, and nothing would look wrong. So the
// page finds what looks like that, and asks.

import { slipsIn } from "../kit.js";
import { isNoAnswer, NUMBER, valueOf } from "./columns.js";

/** Numbers that often stand for no answer: 9, 99, 88, 77, 97, or a -1. */
const CODE = /^(9+|8+|7+|9[678]|-1|-(9+|8+|7+))$/;
/** So many of 100 people have to have a number in the column, so that it is one of numbers. */
const MOSTLY = 80;
/** A number that only so many people have is odd if it lies far away from at least so many others: an age of 169. */
const FEW = 2,
  ENOUGH = 10;

const total = (values) => values.reduce((sum, { people }) => sum + people, 0);

/**
 * The questions to ask about a column.
 *
 * :param column: as columnsOf describes it
 * :param partner: the column with the same question at another time, or null. What is spelled right there
 *   may be misspelled here
 * :return: a list of { text, people, meant }: what stands in the file, and what it probably means. An empty
 *   text means that nobody answered
 */
export function doubtsIn({ said }, partner = null) {
  if (!said) return []; // names, dates or case numbers
  const answers = said.filter(({ text }) => !isNoAnswer(text)),
    isHere = new Set(answers.map(({ text }) => text));
  const all = new Map(answers.map(({ text, people }) => [text, people]));
  for (const { text, people } of partner?.said ?? [])
    if (!isNoAnswer(text)) all.set(text, (all.get(text) ?? 0) + people);
  const codes = codesIn(answers),
    slips = slipsIn([...all].map(([text, people]) => ({ text, people }))).filter(({ text }) => isHere.has(text));
  const peopleOf = (text) => answers.find((answer) => answer.text === text).people;
  return [...codes, ...slips.map(({ text, meant }) => ({ text, people: peopleOf(text), meant }))];
}

function codesIn(answers) {
  const numbers = answers
    .filter(({ text }) => NUMBER.test(text))
    .sort((one, other) => valueOf(one.text) - valueOf(other.text));
  if (numbers.length < 3 || total(numbers) * 100 < total(answers) * MOSTLY) return [];
  const below = numbers.filter(({ text }) => valueOf(text) < 0),
    found = below.length <= FEW && below.every(({ text }) => CODE.test(text)) ? below : [];
  const scale = numbers.filter((number) => !below.includes(number));
  // 8 and 9 can both be such numbers. So they go together, from the first one that lies apart.
  const from = scale.findIndex(
    (_, i) => scale.slice(i).every(({ text }) => CODE.test(text)) && isApart(scale, i, 1 / 3),
  );
  if (from >= 0) found.push(...scale.slice(from));
  else if (scale.length > ENOUGH && scale.at(-1).people <= FEW && isApart(scale, scale.length - 1, 1 / 2))
    found.push(scale.at(-1));
  return found.map(({ text, people }) => ({ text, people, meant: "" }));
}

/** Whether the numbers from this place on lie apart from those before it, by more than a part of their range. */
function isApart(scale, from, part) {
  if (from < 2) return false;
  const [first, last, next] = [scale[0], scale[from - 1], scale[from]].map(({ text }) => valueOf(text));
  return next - last >= 2 && next - last > (last - first) * part;
}
