// What the columns of a table hold, and what a desk can do with them. A desk counts answers that many
// people share. So a column with a few different values can be used as it is, a column of numbers can
// be cut into groups, and a column of names, dates or postcodes can't be used at all.

const MOST_ANSWERS = 12; // more different values than this and it is no longer a choice between answers
const MOST_NUMBERS = 200; // more different numbers than this and it is a case number or a date
const GROUPS = 3;
const BEYOND = 100; // how far the first and the last group go on past the numbers in the file
const WIDEST = 400; // between whole numbers that are further apart, gaps stay

const NUMBER = /^-?\d+([.,]\d+)?$/, WHOLE = /^(0|[1-9]\d*)$/;
const valueOf = (text) => Number(text.replace(",", "."));
/** What people write when there is no answer. Everything else counts as one. */
const NO_ANSWER = /^(\?|-+|n\/?a|#n\/a|null|nan|missing|unknown|not answered|not known)?$/i;

/**
 * Describes every column of a table.
 *
 * :return: a list of { name, kind, values, people, blank, noAnswer }. `values` are the different answers
 *   with the number of people who gave them: numbers from low to high, words from common to rare.
 *   `blank` people gave no answer, `noAnswer` lists the words that stand for that. `groups` cuts
 *   numbers into groups of people. `kind` is
 *   "answers"   a few different values, each of them an answer
 *   "numbers"   many different numbers, such as a score or an age
 *   "many"      too many different values to count
 *   "single"    the same value in every row, or none at all
 */
export function columnsOf({ headings, rows }) {
  return headings.map((name, i) => {
    const times = new Map();
    for (const row of rows) times.set(row[i], (times.get(row[i]) ?? 0) + 1);
    const noAnswer = [...times.keys()].filter((text) => NO_ANSWER.test(text));
    for (const text of noAnswer) times.delete(text);
    const values = [...times].map(([text, people]) => ({ text, people }));
    const people = values.reduce((sum, value) => sum + value.people, 0);
    const areNumbers = values.length > 0 && values.every(({ text }) => NUMBER.test(text));
    values.sort(orderOf(values, areNumbers));
    const kind = kindOf(values, areNumbers);
    return { name, kind, areNumbers, values, people, blank: rows.length - people, noAnswer: noAnswer.filter(Boolean), groups: kind === "numbers" ? groupsOf(values, people) : null };
  });
}

function orderOf(values, areNumbers) {
  if (areNumbers) return (a, b) => valueOf(a.text) - valueOf(b.text);
  // "1 - none", "2 - mild": whoever numbered the answers has put them in order.
  if (values.every(({ text }) => /^\d/.test(text))) return (a, b) => a.text.localeCompare(b.text, "en", { numeric: true });
  return (a, b) => b.people - a.people || a.text.localeCompare(b.text, "en");
}

function kindOf(values, areNumbers) {
  if (values.length < 2) return "single";
  if (values.length <= MOST_ANSWERS) return "answers";
  return areNumbers && values.length <= MOST_NUMBERS ? "numbers" : "many";
}

/** Why a column can't be used, in one sentence, or null if it can. */
export function problemWith({ name, kind, values }) {
  if (kind === "single") {
    return values.length === 0
      ? `"${name}" is empty, so there is nothing to count.`
      : `Everyone has the same value in "${name}", so it sets nobody apart.`;
  }
  if (kind !== "many") return null;
  return `"${name}" has ${values.length.toLocaleString("en-GB")} different values. A desk counts answers that many people share, so put these into a few groups first, or choose another column.`;
}

const range = (first, last) => Array.from({ length: last - first + 1 }, (_, i) => String(first + i));

/** Whole numbers, from low to high, that are close enough together to fill the gaps between them. */
export const areWhole = (texts) => texts.every((text) => WHOLE.test(text)) && Number(texts.at(-1)) - Number(texts[0]) <= WIDEST;

/**
 * Another clinic may well have a number that nobody has here, such as 17 between 16 and 18, and a desk
 * does not count what the catalogue leaves out. So whole numbers get no gaps.
 */
export const wholeNumbers = (texts) => (areWhole(texts) ? range(Number(texts[0]), Number(texts.at(-1))) : texts);

/**
 * Cuts a column of numbers into three groups of about the same size, or into two if most people have the
 * same number.
 *
 * :return: a list of { name, texts }, such as { name: "60 to 71", texts: ["60", "61", ...] }. Whole numbers
 *   are all in there, for other clinics: "72 or more" goes on past the highest one in this file.
 */
function groupsOf(values, people) {
  const groups = [];
  let texts = [], here = 0, left = people; // the group being filled, how many are in it, and how many are in no finished one
  values.forEach(({ text, people: more }, i) => {
    texts.push(text);
    here += more;
    const toFill = GROUPS - groups.length, toCome = values.length - 1 - i;
    const isFull = toFill > 1 && (here >= left / toFill || toCome === 1); // the last number is for the group after this one
    if (toCome > 0 && !isFull) return;
    groups.push(texts);
    [texts, here, left] = [[], 0, left - here];
  });
  const last = groups.length - 1, end = (group) => Number(group.at(-1));
  const filled = !areWhole(values.map(({ text }) => text)) ? groups : groups.map((group, i) => range(
    i === 0 ? Math.max(0, Number(group[0]) - BEYOND) : end(groups[i - 1]) + 1,
    end(group) + (i === last ? BEYOND : 0),
  ));
  return filled.map((group, i) => {
    const [from, to] = [group[0], group.at(-1)];
    if (i === 0) return { name: `${to} or less`, texts: group };
    if (i === last) return { name: `${from} or more`, texts: group };
    return { name: from === to ? from : `${from} to ${to}`, texts: group };
  });
}

/** Do both columns hold answers to the same question? A score has too many answers for that. It is cut into groups. */
export function isSameQuestion(after, before) {
  if (after.kind !== "answers" || before?.kind !== "answers") return false;
  return before.values.some(({ text }) => after.values.some((value) => value.text === text));
}

/**
 * What people can say afterwards, as in `values` of a column. If they were asked the same before, that
 * includes what they only said then: nobody says it afterwards here, but somebody at another clinic may.
 */
export function answersAfter({ after, before }) {
  if (!isSameQuestion(after, before)) return after.values;
  const known = new Set(after.values.map(({ text }) => text));
  const values = [...after.values, ...before.values.filter(({ text }) => !known.has(text)).map(({ text }) => ({ text, people: 0 }))];
  return values.sort(orderOf(values, after.areNumbers && before.areNumbers));
}

const AFTER = /\b(after|post|follow|later|afterwards|discharge|final|q2|t1|nachher)\b|follow-?up|_post|post_/i;
const BEFORE = /\b(before|pre|baseline|first|admission|initial|q1|t0|vorher)\b|pre-?op|_pre|pre_/i;

/** Which two columns are probably the same question, asked before and after. The visitor can change it. */
export function guess(columns) {
  const usable = columns.filter(({ kind }) => kind === "answers" || kind === "numbers");
  const after = usable.find(({ name, kind }) => AFTER.test(name) && kind === "answers") ?? usable.find(({ name }) => AFTER.test(name));
  if (!after) return { after: null, before: null };
  const known = new Set(after.values.map(({ text }) => text));
  const alike = usable.filter((column) => column !== after && BEFORE.test(column.name))
    .map((column) => ({ column, shared: column.values.filter(({ text }) => known.has(text)).length / column.values.length }))
    .sort((a, b) => b.shared - a.shared)[0];
  return { after, before: alike && alike.shared >= 0.5 ? alike.column : null };
}
