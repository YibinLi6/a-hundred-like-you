// What the columns of a table hold, and what a desk can do with them. A desk counts answers that many
// people share. So a column with a few different values can be used as it is, a column of numbers can
// be cut into groups, and a column of names, dates or postcodes can't be used at all.

const MOST_ANSWERS = 12; // more different values than this and it is no longer a choice between answers
const MOST_NUMBERS = 200; // more different numbers than this and it is a case number or a date
const GROUPS = 3;

const NUMBER = /^-?\d+([.,]\d+)?$/;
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

/**
 * Cuts a column of numbers into three groups of about the same size, at numbers that are in it.
 *
 * :return: a list of { name, texts }, such as { name: "60 to 71", texts: ["60", "61", ...] }
 */
function groupsOf(values, people) {
  const groups = [];
  let texts = [], passed = 0;
  values.forEach(({ text, people: here }, i) => {
    texts.push(text);
    passed += here;
    const isLast = i === values.length - 1;
    if (!isLast && (passed < (people * (groups.length + 1)) / GROUPS || groups.length === GROUPS - 1)) return;
    groups.push(texts);
    texts = [];
  });
  return groups.map((group, i) => {
    const [first, last] = [group[0], group.at(-1)];
    if (i === 0) return { name: `${last} or less`, texts: group };
    if (i === groups.length - 1) return { name: `${first} or more`, texts: group };
    return { name: first === last ? first : `${first} to ${last}`, texts: group };
  });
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
