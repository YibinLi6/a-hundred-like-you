// Reads a desk's answers, and says what is odd about them. A slip in the file or in the catalogue
// can leave people out. Once something is published, putting it right takes a new edition of the
// whole region.

import path from "node:path";
import { leavesOut } from "../lib/catalogue.js";
import { parseCsv } from "../lib/csv.js";
import { PlainError } from "../lib/plain-error.js";
import { rowsToCount } from "../lib/tally.js";
import { howMany, shown } from "../lib/text.js";
import { missingYes, unknownAnswers } from "../lib/unknown.js";
import { readText } from "./files.mjs";

/** With more values than this, a message names only the first few. */
const MOST_TO_LIST = 12;

/**
 * Reads the files that were given with --answers.
 *
 * :return: a sheet for each file, with the rows to count. `read` is how many rows the file has, and
 *   `asked` which of them the catalogue wants. Whatever may be a slip is in `leftOut`, as lib/tally.js
 *   finds it, and in `unknown` and `noYes`, as lib/unknown.js does
 */
export async function readAnswers(answers, catalogue, code) {
  const joints = [...new Set(catalogue.questions.map(({ joint }) => joint).filter(Boolean))];
  const sheets = await Promise.all(answers.map(async (answer) => {
    const joint = joints.find((name) => answer.startsWith(`${name}=`));
    if (joints.length > 0 && !joint) {
      throw new PlainError(`This catalogue asks about ${joints.join(" and ")}. Say what ${answer} holds, such as --answers ${joints[0]}=${answer}`);
    }
    const file = joint ? answer.slice(joint.length + 1) : answer, text = await readText(file, "The file with the answers");
    const whole = { name: path.basename(file), file, text, joint, ...parseCsv(text) };
    const sheet = rowsToCount(catalogue, whole, code);
    const questions = catalogue.questions.filter((question) => question.joint === joint && !leavesOut(question, code));
    return { ...sheet, read: whole.rows.length, asked: catalogue.rows, unknown: unknownAnswers(catalogue, questions, sheet), noYes: missingYes(catalogue, questions, sheet) };
  }));
  sheets.forEach(({ file, text, joint, read }, i) => {
    const earlier = sheets.slice(0, i).find((sheet) => sheet.joint === joint && sheet.text === text);
    if (earlier && read > 0) throw new PlainError(`${file} holds the same answers as ${earlier.file}, so everybody in it would count twice. Give each file once.`);
  });
  return sheets;
}

/** Stops if so many answers are unknown that the figures would not say any more what people said. */
export function refuseUnknown(sheets) {
  const blocks = sheets.map(({ name, read, rows, asked, leftOut, unknown, noYes }) => [name, [
    ...(read > 0 && rows.length === 0 ? [`  Nobody would be counted. ${aboutLeftOut(asked, leftOut)}`] : []),
    ...unknown.filter(({ isTooMany }) => isTooMany).map((entry) => `  ${aboutUnknown(entry)}\n    The catalogue has ${listed(entry.known.map(shown))}.`),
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
export const aboutFiles = (sheets) => sheets.map(({ name, read, rows, asked, leftOut, separator, unknown, noYes }) => [
  `  ${name}: ${howMany(read, "row")}, ${rows.length} of them to be counted`,
  ...(separator === "commas" ? [] : [`    Its values are separated by ${separator}.`]),
  ...(leftOut.length === 0 ? [] : [`    ${aboutLeftOut(asked, leftOut)}`]),
  ...unknown.map((entry) => `    ${aboutUnknown(entry)} ${entry.unknown === 1 ? "It counts" : "They count"} as no answer.`),
  ...noYes.map((entry) => `    ${aboutNoYes(entry)}`),
].join("\n")).join("\n");

const aboutLeftOut = ({ column, keep }, leftOut) => (
  `The catalogue counts only rows with ${OR.format(keep.map(shown))} in ${shown(column)}. Left out: ${listed(leftOut.map(({ value, count }) => `${shown(value)} (${count})`))}.`
);

const aboutUnknown = ({ column, unknown, people, example }) => (
  `"${column}": ${unknown} of ${people} answers ${unknown === 1 ? "is not in the catalogue:" : "are not in the catalogue, such as"} ${shown(example)}.`
);

const aboutNoYes = ({ name, columns, equals, said }) => (
  `"${name}": nobody has "${equals}" in ${columns === 1 ? "its column" : `any of its ${columns} columns`}. There is only ${listed(said.map(shown))}. So everybody counts as having none.`
);

const AND = new Intl.ListFormat("en-GB"), OR = new Intl.ListFormat("en-GB", { type: "disjunction" });
const listed = (names) => AND.format(names.length > MOST_TO_LIST ? [...names.slice(0, 3), `${names.length - 3} more`] : names);
