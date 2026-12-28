// Makes ages.json for the main site: how it went at each age, for every group that the answer page can show.
//
// The desks' tables don't hold age. With one more question about it, the figures would come hardly closer to what
// people report (research/age.py). Still, "What was it at my age?" is what people ask first. So we count this
// straight from the files of NHS England while the site is built. No desk has a part in it, and the page says so.
//
// A group is in there only from 100 people on, as everywhere on the page.

import { ENOUGH_PEOPLE, ofHundred } from "../kit/lib/answer.js";
import { leavesOut } from "../kit/lib/catalogue.js";
import { layoutOf, levelsOf } from "../kit/lib/layout.js";
import { tally } from "../kit/lib/tally.js";
import { AGES, nameOf } from "../shared/count/ages.js";
import { ageOf, deskOf, firstOperations } from "./records.mjs";

const ABOUT =
  "How it went at each age: [people, how many of them gave an answer that counts], or null for fewer than 100 people. Counted from the files of NHS England, not by the desks.";

/** The file as text, with one line for each group. */
export async function agesFile(catalogue) {
  const { groups, unknown } = countAges(catalogue, await firstOperations(catalogue));
  const lines = (entries, indent, write) =>
    `{\n${entries.map(([name, value]) => `${indent}${JSON.stringify(name)}: ${write(value)}`).join(",\n")}\n${indent.slice(1)}}`;
  return `${lines(
    [
      ["about", JSON.stringify(ABOUT)],
      ["ages", JSON.stringify(AGES.map(({ id }) => id))],
      ["unknown", JSON.stringify(unknown)],
      ["groups", lines(Object.entries(groups), "  ", (some) => lines(Object.entries(some), "   ", JSON.stringify))],
    ],
    " ",
    (text) => text,
  )}\n`;
}

/**
 * Counts every group at each age.
 *
 * :param sheets: the records, from firstOperations
 * :return: { groups, unknown }. `groups` is question id > name of the group > one entry for each age, and `unknown`
 *   says for each joint of how many of 100 people the files don't tell the age
 */
export function countAges(catalogue, sheets) {
  const codeOf = deskOf(catalogue);
  const byAge = AGES.map(({ from }, i) =>
    sheets.map((sheet) => {
      const until = AGES[i + 1]?.from ?? Infinity;
      return {
        ...sheet,
        rows: sheet.rows.filter((row) => {
          const age = ageOf(row, sheet);
          return age !== null && age >= from && age < until;
        }),
      };
    }),
  );
  const groups = Object.fromEntries(
    catalogue.questions.map((question) => {
      const layout = layoutOf(catalogue, question);
      const tables = byAge.map((all) =>
        tally(
          catalogue,
          question,
          all
            .filter(({ joint }) => joint === question.joint)
            .map((sheet) => ({ ...sheet, rows: sheet.rows.filter((row) => !leavesOut(question, codeOf(row, sheet))) })),
        ),
      );
      const at = (match) =>
        tables.map((counts) => {
          const levels = levelsOf(layout, counts, match),
            people = levels.reduce((sum, level) => sum + level, 0);
          return people < ENOUGH_PEOPLE
            ? null
            : [people, layout.counted.reduce((sum, level) => sum + levels[level], 0)];
        });
      return [
        question.id,
        Object.fromEntries(
          groupsOf(layout)
            .map((match) => [nameOf(question, match), at(match)])
            .filter(([, ages]) => ages.some(Boolean)),
        ),
      ];
    }),
  );
  const joints = [...new Set(sheets.map(({ joint }) => joint))];
  const unknown = Object.fromEntries(
    joints.map((joint) => {
      const ages = sheets
        .filter((sheet) => sheet.joint === joint)
        .flatMap((sheet) => sheet.rows.map((row) => ageOf(row, sheet)));
      return [joint, ofHundred(ages.filter((age) => age === null).length / ages.length)];
    }),
  );
  return { groups, unknown };
}

/** Whoever skips a question can be in any of these: every trait with each of its answers, or without one. */
const groupsOf = ({ traits }) =>
  traits.reduce(
    (starts, { name, bins }) =>
      starts.flatMap((start) => [
        start,
        ...bins.filter((bin) => bin !== "?").map((bin) => ({ ...start, [name]: bin })),
      ]),
    [{}],
  );
