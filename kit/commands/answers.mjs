// Reads a desk's answers, and says what is odd about them. A slip in the file or in the catalogue
// can leave people out. Once something is published, putting it right takes a new edition of the
// whole region.

import path from "node:path";
import { leavesOut } from "../lib/catalogue.js";
import { parseCsv } from "../lib/csv.js";
import { PlainError } from "../lib/plain-error.js";
import { rowsToCount } from "../lib/tally.js";
import { shown } from "../lib/text.js";
import { missingYes, unknownAnswers } from "../lib/unknown.js";
import { readText } from "./files.mjs";

/** With more values than this, a message names only the first few. */
const MOST_TO_LIST = 12;

/**
 * Reads the files that were given with --answers.
 *
 * :return: a sheet for each file. It holds the rows to count, how many were `read`, and what is odd
 *   about them: `unknown` and `noYes`, as lib/unknown.js finds it
 */
export async function readAnswers(answers, catalogue, code) {
  const joints = [...new Set(catalogue.questions.map(({ joint }) => joint).filter(Boolean))];
  return Promise.all(answers.map(async (answer) => {
    const joint = joints.find((name) => answer.startsWith(`${name}=`));
    if (joints.length > 0 && !joint) {
      throw new PlainError(`This catalogue asks about ${joints.join(" and ")}. Say what ${answer} holds, such as --answers ${joints[0]}=${answer}`);
    }
    const file = joint ? answer.slice(joint.length + 1) : answer;
    const whole = { name: path.basename(file), joint, ...parseCsv(await readText(file, "The file with the answers")) };
    const sheet = rowsToCount(catalogue, whole, code);
    const questions = catalogue.questions.filter((question) => question.joint === joint && !leavesOut(question, code));
    return { ...sheet, read: whole.rows.length, unknown: unknownAnswers(catalogue, questions, sheet), noYes: missingYes(catalogue, questions, sheet) };
  }));
}

/** Stops if so many answers are unknown that the figures would not say any more what people said. */
export function refuseUnknown(sheets) {
  const blocks = sheets.map(({ name, unknown, noYes }) => [name, [
    ...unknown.filter(({ isTooMany }) => isTooMany).map((entry) => `  ${aboutUnknown(entry)}\n    The catalogue has ${listed(entry.known)}.`),
    ...noYes.map((entry) => `  ${aboutNoYes(entry)}`),
  ]]).filter(([, problems]) => problems.length > 0).map(([name, problems]) => `${name}:\n${problems.join("\n")}`);
  if (blocks.length === 0) return;
  throw new PlainError(`Nothing is published, because too many answers are not in the catalogue.

${blocks.join("\n\n")}

Look for another spelling first: every letter has to be the same, also capitals and spaces. Put it
right in the file, or ask for a new catalogue if the mistake is there. If everything is as it should
be, run this again with --accept-unknown`);
}

/** What was read: a line for each file, and below it what is good to know about it. */
export const aboutFiles = (sheets) => sheets.map(({ name, read, rows, separator, unknown, noYes }) => [
  `  ${name}: ${read} rows, ${rows.length} of them to be counted`,
  ...(separator === "commas" ? [] : [`    Its values are separated by ${separator}.`]),
  ...unknown.map((entry) => `    ${aboutUnknown(entry)} ${entry.unknown === 1 ? "It counts" : "They count"} as no answer.`),
  ...noYes.map((entry) => `    ${aboutNoYes(entry)}`),
].join("\n")).join("\n");

const aboutUnknown = ({ column, unknown, people, example }) => (
  `"${column}": ${unknown} of ${people} answers ${unknown === 1 ? "is not in the catalogue:" : "are not in the catalogue, such as"} ${shown(example)}.`
);

const aboutNoYes = ({ name, columns, equals, said }) => (
  `"${name}": nobody has "${equals}" in ${columns === 1 ? "its column" : `any of its ${columns} columns`}. There is only ${listed(said)}. So everybody counts as having none.`
);

const AND = new Intl.ListFormat("en-GB");
function listed(values) {
  const names = values.map(shown);
  return AND.format(names.length > MOST_TO_LIST ? [...names.slice(0, 3), `${names.length - 3} more`] : names);
}
