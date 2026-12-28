// Reads a desk's answers, and says what is odd about them. A slip in the file or in the catalogue
// can leave people out, or count the worst answer as the best. Once something is published, putting it
// right takes a new edition of the whole region.

import path from "node:path";
import { leavesOut } from "../lib/catalogue.js";
import { parseCsv } from "../lib/csv.js";
import { oddColumns } from "../lib/odd.js";
import { PlainError } from "../lib/plain-error.js";
import { rowsToCount } from "../lib/tally.js";
import { howMany, listed, shown } from "../lib/text.js";
import { slipsIn } from "../lib/slips.js";
import { textOf } from "../lib/text-file.js";
import { missingYes, unknownAnswers } from "../lib/unknown.js";
import { aboutTogether, visitsIn } from "../lib/visits.js";
import { inTheirWords } from "../lib/words.js";
import { readBytes } from "./files.mjs";

/**
 * Reads the files that were given with --answers.
 *
 * :param words: the desk's own words, as lib/words.js reads them, or null if it uses the catalogue's
 * :param acceptsOdd: go on if several rows look like one patient and nobody has said so
 * :return: a sheet for each file, with the rows to count. `read` is how many rows the file has, and
 *   `asked` which of them the catalogue wants. Whatever may be a slip is in `leftOut`, as lib/tally.js
 *   finds it, in `unknown` and `noYes`, as lib/unknown.js does, and in `odd`, as lib/odd.js does
 */
export async function readAnswers(answers, catalogue, code, words, { acceptsOdd = false } = {}) {
  const joints = [...new Set(catalogue.questions.map(({ joint }) => joint).filter(Boolean))];
  const sheets = await Promise.all(
    answers.map(async (answer) => {
      const joint = joints.find((name) => answer.startsWith(`${name}=`));
      if (joints.length > 0 && !joint) {
        throw new PlainError(
          `This catalogue asks about ${joints.join(" and ")}. Say what ${answer} holds, such as --answers ${joints[0]}=${answer}`,
        );
      }
      const file = joint ? answer.slice(joint.length + 1) : answer,
        { text, isWindows } = await readTextOf(file);
      const whole = { name: path.basename(file), file, text, isWindows, joint, ...parseCsv(text) };
      if (!words?.visits && !acceptsOdd) refuseVisits(whole);
      const sheet = rowsToCount(catalogue, words ? inTheirWords(whole, words) : whole, code);
      const questions = catalogue.questions.filter(
        (question) => question.joint === joint && !leavesOut(question, code),
      );
      return {
        ...sheet,
        read: whole.rows.length,
        asked: catalogue.rows,
        unknown: unknownAnswers(catalogue, questions, sheet),
        noYes: missingYes(catalogue, questions, sheet),
        odd: oddColumns(catalogue, questions, sheet),
      };
    }),
  );
  sheets.forEach(({ file, text, joint, read }, i) => {
    const earlier = sheets.slice(0, i).find((sheet) => sheet.joint === joint && sheet.text === text);
    if (earlier && read > 0)
      throw new PlainError(
        `${file} holds the same answers as ${earlier.file}, so everybody in it would count twice. Give each file once.`,
      );
  });
  return sheets;
}

/** Excel saves a CSV in Windows letters most of the time. The page reads such a file, so the command does, too. */
async function readTextOf(file) {
  const bytes = await readBytes(file, "The file with the answers");
  try {
    return textOf(bytes);
  } catch (error) {
    throw error instanceof PlainError ? new PlainError(`${file}: ${error.message}`) : error;
  }
}

/** Stops if a file has a row for each survey. Every patient would count twice, and nothing would look wrong. */
function refuseVisits(sheet) {
  const found = visitsIn(sheet);
  if (!found) return;
  const { patient, column, before, after, times, patients, several } = found;
  throw new PlainError(`Nothing is published. ${sheet.name} seems to have a row for each survey and not for each patient:
${several} of ${patients} entries in "${patient}" are there more than once, and "${column}" tells them apart. It says
${listed(times.map(({ text, rows }) => `${shown(text)} (${rows})`))}. The kit takes each row for a person.

If the rows of a patient belong together, say so in the file with your own words, and give it with --words:

  "visits": ${JSON.stringify({ patient, column, before, after }).replaceAll('":"', '": "').replaceAll('","', '", "').replace(/^{/, "{ ").replace(/}$/, " }")}

The kit then makes one row out of them. A column with answers, such as "Stairs", is then there as
"Stairs, before" and "Stairs, after". README.md has an example, and the kit page can write this file for
you. If each row is a person of its own, run this again with --accept-odd`);
}

/** Stops if so many answers are unknown that the figures would not say any more what people said. */
export function refuseUnknown(sheets) {
  const problems = byFile(sheets, ({ read, rows, asked, leftOut, unknown, noYes }) => [
    ...(read > 0 && rows.length === 0 ? [`Nobody would be counted. ${aboutLeftOut(asked, leftOut)}`] : []),
    ...unknown
      .filter(({ isTooMany }) => isTooMany)
      .map((entry) => `${aboutUnknown(entry)}\n  The catalogue has ${listed(entry.known.map(shown))}.`),
    ...noYes.map(aboutNoYes),
  ]);
  if (!problems) return;
  throw new PlainError(`Nothing is published, because too many answers are not in the catalogue.

${problems}

Look for another spelling first: every letter has to be the same, also capitals and spaces. Put it
right in the file, or write down in a file of your own what your words mean, and give it with --words.
README.md shows how. If the mistake is in the catalogue, ask for a new one. If everything is as it
should be, run this again with --accept-unknown`);
}

/** Stops if some answers can't be right. Once they are hidden, nobody could notice it any more. */
export function refuseOdd(sheets) {
  const problems = byFile(sheets, ({ odd }) => odd.map(aboutOdd));
  if (!problems) return;
  throw new PlainError(`Nothing is published, because some answers don't look right. Once they are hidden, nobody can see
that any more.

${problems}

Look at the file. If something is wrong with it, put it right and run this again. If that is not
possible, ask for a new catalogue that leaves you out for this question ("leaveOut"), and a new
roster. If all is as it should be, run this again with --accept-odd`);
}

/** The problems of all files, each under the name of its file, or "" if there are none. */
function byFile(sheets, problemsOf) {
  const blocks = sheets.map((sheet) => [sheet.name, problemsOf(sheet)]).filter(([, problems]) => problems.length > 0);
  return blocks.map(([name, problems]) => `${name}:\n${indented(problems, 2)}`).join("\n\n");
}

/** Texts below each other, each line of them so many spaces from the left. */
const indented = (texts, spaces) => texts.join("\n").replace(/^/gm, " ".repeat(spaces));

/** What the file with a desk's own words did to one of its files. */
function aboutOwnWords({ columns, answers }, together, made) {
  const some = [
    [columns, "column"],
    [answers, "answer"],
  ]
    .filter(([count]) => count > 0)
    .map(([count, what]) => howMany(count, what));
  const sentences = [
    ...(together ? aboutTogether(together) : []),
    ...Object.entries(made).map(
      ([name, { born, on }]) => `${shown(name)} is made from ${shown(born)} and ${shown(on)}.`,
    ),
    ...(some.length > 0 ? [`${some.join(" and ")} ${columns + answers === 1 ? "goes" : "go"} by your own words.`] : []),
  ];
  return sentences.length > 0 ? sentences : ["The file with your own words changes nothing here."];
}

/** What was read: a line for each file, and below it what is good to know about it. */
export const aboutFiles = (sheets) =>
  sheets
    .map(
      ({
        name,
        read,
        rows,
        asked,
        leftOut,
        separator,
        isWindows,
        sums,
        together,
        made,
        renamed,
        unknown,
        noYes,
        odd,
      }) => {
        const remarks = [
          ...(isWindows
            ? ["It is not saved as UTF-8, so its letters are read as Windows letters. Look at words with é or ö."]
            : []),
          ...(separator === "commas" ? [] : [`Its values are separated by ${separator}.`]),
          ...sums.map(
            ({ row, word }) =>
              `Row ${row} begins with ${shown(word)} and has only numbers behind it. It holds sums and is no person, so it is left out.`,
          ),
          ...(renamed ? aboutOwnWords(renamed, together, made) : []),
          ...(leftOut.length === 0 ? [] : [aboutLeftOut(asked, leftOut)]),
          ...unknown.map(
            (entry) => `${aboutUnknown(entry)} ${entry.unknown === 1 ? "It counts" : "They count"} as no answer.`,
          ),
          ...noYes.map(aboutNoYes),
          ...odd.map(aboutOdd),
        ];
        return [
          `  ${name}: ${howMany(read, "row")}${together ? ` of ${howMany(together.patients, "patient")}` : ""}, ${rows.length} of them to be counted`,
          ...(remarks.length > 0 ? [indented(remarks, 4)] : []),
        ].join("\n");
      },
    )
    .join("\n");

const aboutLeftOut = ({ column, keep }, leftOut) =>
  `The catalogue counts only rows with ${OR.format(keep.map(shown))} in ${shown(column)}. Left out: ${listed(leftOut.map(({ value, count }) => `${shown(value)} (${count})`))}.`;

function aboutUnknown({ column, unknown, people, example, known }) {
  const [slip] = slipsIn([{ text: example, people: unknown }], known);
  return `"${column}": ${unknown} of ${people} answers ${unknown === 1 ? "is not in the catalogue:" : "are not in the catalogue, such as"} ${shown(example)}.${slip ? ` Is that meant to be ${shown(slip.meant)}?` : ""}`;
}

const aboutNoYes = ({ name, columns, equals, said }) =>
  `"${name}": nobody has "${equals}" in ${columns === 1 ? "its column" : `any of its ${columns} columns`}. There is only ${listed(said.map(shown))}. So everybody counts as having none.`;

const aboutOdd = (entry) => ODD[entry.is](entry);
const ODD = {
  swapped: ({
    column,
    others,
    better,
    worse,
  }) => `"${column}": people with good answers ${others.length === 1 ? `in "${others[0]}"` : "to the other questions"} have bad ones here, and the other way round.
  On a scale from 0 for the worst answer to 100 for the best, the better half has ${better.there} there and ${better.here} here, on average.
  The other half has ${worse.there} there and ${worse.here} here.
  Are best and worst swapped, here or there?`,
  blank: ({ column, people, blank, instead }) =>
    `"${column}": ${blank} of ${people} people have no answer here, most of them ${instead === "" ? "an empty cell" : shown(instead)}. Does that stand for an answer?`,
  same: ({ column, people, answer }) =>
    `"${column}": all ${people} people with an answer have the same one, ${shown(answer)}. Is this the right column?`,
};

const OR = new Intl.ListFormat("en-GB", { type: "disjunction" });
