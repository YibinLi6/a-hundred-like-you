// How many others like them people find is worked out in Python, in research/alone.py. Here it is
// counted a second time, from the tables that the desks hide. If the catalogue has changed and the
// research has not been run again, this is where it shows.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { leavesOut, parseCatalogue } from "../../kit/lib/catalogue.js";
import { layoutOf, levelsOf } from "../../kit/lib/layout.js";
import { tally } from "../../kit/lib/tally.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { deskOf, firstOperations } from "../../tools/records.mjs";
import { NEEDS_DATA } from "../needs.mjs";

const total = (numbers) => numbers.reduce((sum, number) => sum + number, 0);

/** Everyone in a table, by what they said about themselves, with the number of others who said the same. */
function groupsIn(layout, table) {
  const groups = layout.traits.reduce(
    (all, { name, bins }) => all.flatMap((group) => bins.map((bin) => ({ ...group, [name]: bin }))),
    [{}],
  );
  return groups.flatMap((group, i) => {
    const people = total(Array.from(table.slice(i * layout.levels.length, (i + 1) * layout.levels.length)));
    const said = Object.fromEntries(Object.entries(group).filter(([, bin]) => bin !== "?"));
    return people > 0 ? [{ people, others: total(levelsOf(layout, table, said)) - 1 }] : [];
  });
}

/** The middle value over people, not over groups. */
function middle(groups) {
  const half = total(groups.map(({ people }) => people)) / 2;
  let passed = 0;
  return groups
    .toSorted((a, b) => a.others - b.others)
    .find(({ people }) => {
      passed += people;
      return passed >= half;
    }).others;
}

/** Of 100 people, how many find at least a hundred others. */
const findHundred = (groups) =>
  (100 * total(groups.filter(({ others }) => others >= 100).map(({ people }) => people))) /
  total(groups.map(({ people }) => people));

test("how many like them people find, counted a second time", { skip: NEEDS_DATA }, async () => {
  const catalogue = parseCatalogue(await readFile(inRoot("shared", "catalogue", "catalogue.json"), "utf8"));
  const alone = await readJson(inRoot("research", "results", "alone.json"));
  const codeOf = deskOf(catalogue);
  const rowsOf = new Map();
  for (const sheet of await firstOperations(catalogue)) {
    for (const row of sheet.rows) {
      const place = `${codeOf(row, sheet)} ${sheet.joint} ${sheet.year}`;
      if (!rowsOf.has(place)) rowsOf.set(place, { code: codeOf(row, sheet), sheet: { ...sheet, rows: [] } });
      rowsOf.get(place).sheet.rows.push(row);
    }
  }
  const codes = [...new Set([...rowsOf.values()].map(({ code }) => code))];

  const all = { hospital: [], england: [] };
  for (const question of catalogue.questions.filter(({ kind }) => kind === "goal")) {
    const layout = layoutOf(catalogue, question);
    const sheets = [...rowsOf.values()].filter(
      ({ code, sheet }) => sheet.joint === question.joint && !leavesOut(question, code),
    );
    const hospital = codes.flatMap((code) =>
      groupsIn(
        layout,
        tally(
          catalogue,
          question,
          sheets.filter((entry) => entry.code === code).map(({ sheet }) => sheet),
        ),
      ),
    );
    const england = groupsIn(
      layout,
      tally(
        catalogue,
        question,
        sheets.map(({ sheet }) => sheet),
      ),
    );
    assert.equal(middle(hospital), alone.goals[question.id].typical_number_at_own_hospital, question.id);
    assert.equal(middle(england), alone.goals[question.id].typical_number_in_england, question.id);
    all.hospital.push(...hospital);
    all.england.push(...england);
  }
  assert.equal(middle(all.hospital), alone.all_goals.typical_number_at_own_hospital);
  assert.equal(middle(all.england), alone.all_goals.typical_number_in_england);
  assert.ok(Math.abs(findHundred(all.hospital) - alone.all_goals.find_100_at_own_hospital) < 0.06);
  assert.ok(Math.abs(findHundred(all.england) - alone.all_goals.find_100_in_england) < 0.06);
});
