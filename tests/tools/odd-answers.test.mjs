// Before a desk hides its answers, `publish` looks for some that can't be right. Here it looks at every
// file of every hospital: it has to ask about columns that we know to be wrong, and about no others.
// research/faults.md describes what is wrong with them.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { before, test } from "node:test";
import { leavesOut, parseCatalogue } from "../../kit/lib/catalogue.js";
import { oddColumns } from "../../kit/lib/odd.js";
import { inRoot } from "../../tools/files.mjs";
import { deskOf, firstOperations } from "../../tools/records.mjs";
import { NEEDS_DATA } from "../needs.mjs";

let catalogue, files; // { code, sheet, questions } for the knees or the hips of one hospital in one year
before(async () => {
  if (NEEDS_DATA) return;
  catalogue = parseCatalogue(await readFile(inRoot("shared", "catalogue", "catalogue.json"), "utf8"));
  const codeOf = deskOf(catalogue);
  files = (await firstOperations(catalogue)).flatMap((sheet) =>
    [...Map.groupBy(sheet.rows, (row) => codeOf(row, sheet))].map(([code, rows]) => ({
      code,
      sheet: { ...sheet, rows },
      questions: catalogue.questions.filter(({ joint }) => joint === sheet.joint),
    })),
  );
});
const isFor = (column) => (question) => question.before === column || question.after === column;

test("it asks about columns that we know to be wrong, and about no others", { skip: NEEDS_DATA }, () => {
  const found = new Set(); // such as "knee-giveway RCB"
  for (const { code, sheet, questions } of files) {
    for (const { is, column } of oddColumns(catalogue, questions, sheet)) {
      const { id, leaveOut = [] } = questions.find(isFor(column)),
        group = leaveOut.find((start) => code.startsWith(start));
      assert.ok(
        group,
        `${code}, ${sheet.joint} ${sheet.year}: "${column}" is ${is}, and nothing in the catalogue says that it is wrong`,
      );
      found.add(`${id} ${group}`);
    }
  }
  const known = catalogue.questions.flatMap(({ id, leaveOut = [] }) => leaveOut.map((group) => `${id} ${group}`));
  // A single file can't show the rest. For "better" and "allergy" every answer in it is a possible one, and
  // the other two are wrong on a part of the forms only.
  assert.deepEqual(
    known.filter((entry) => !found.has(entry)),
    [
      "knee-better NT3",
      "knee-better NT4",
      "knee-better RRJ",
      "knee-allergy RGR",
      "hip-limp NVC",
      "hip-better NT3",
      "hip-better NT4",
      "hip-better RRJ",
      "hip-wound NT4",
      "hip-allergy RGR",
    ],
  );
});

test(
  "in files like these it finds nearly every swapped column from 50 people on, as the kit's README says",
  { skip: NEEDS_DATA },
  () => {
    let turned = 0,
      found = 0;
    // Every tenth file of that size is enough. Each of its columns is turned round once.
    for (const { code, sheet, questions } of files
      .filter(({ sheet: { rows } }) => rows.length >= 50 && rows.length < 100)
      .filter((_, i) => i % 10 === 0)) {
      const sound = questions.filter((question) => !leavesOut(question, code));
      for (const { levels, traits, ...columns } of sound.filter((question) => question.levels.length > 2)) {
        for (const column of [columns.after, ...(traits.includes("now") ? [columns.before] : [])]) {
          const at = sheet.columns.get(column),
            other = new Map(levels.map((level, i) => [level, levels[levels.length - 1 - i]]));
          const odd = oddColumns(catalogue, sound, {
            ...sheet,
            rows: sheet.rows.map((row) => row.with(at, other.get(row[at]) ?? row[at])),
          });
          turned += 1;
          found += odd.length === 1 && odd[0].is === "swapped" && odd[0].column === column;
        }
      }
    }
    assert.ok(turned > 500 && found / turned > 0.99, `${found} of ${turned}`);
  },
);
