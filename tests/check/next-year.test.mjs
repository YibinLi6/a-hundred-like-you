// research/NEXT-YEAR.md fixes how the figures will be tried on the next year. Nobody can change them, or the test,
// without this page saying so. And the figures in the plan are those that visitors see.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { answerFrom, ENOUGH_PEOPLE, ofHundred } from "../../kit/lib/answer.js";
import { leavesOut } from "../../kit/lib/catalogue.js";
import { layoutOf } from "../../kit/lib/layout.js";
import { tally } from "../../kit/lib/tally.js";
import { nameOf } from "../../shared/count/ages.js";
import { widened } from "../../shared/count/count.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { deskOf, firstOperations } from "../../tools/records.mjs";
import { NEEDS_DATA } from "../needs.mjs";

const result = (name) => readJson(inRoot("research", "recount", "results", `${name}.json`));
const plan = await readFile(inRoot("research", "NEXT-YEAR.md"), "utf8");

test("the figures and the test are the ones that the plan names by their fingerprints", async () => {
  const named = [...plan.matchAll(/\]\((recount\/[^)]+)\) \| `([0-9a-f]{64})`/g)].map(([, file, sha256]) => [
    file,
    sha256,
  ]);
  assert.deepEqual(
    named.slice(0, 3).map(([file]) => file),
    ["recount/results/next_year_figures.json", "recount/next_year.py", "recount/records.py"],
  );
  assert.ok(
    named.some(([file]) => file === "recount/results/next_year_figures_wider.json"),
    "the plan names the wider ranges, too",
  );
  for (const [file, sha256] of new Map(named)) {
    // one that had to change stands in the plan again, further down, and there it counts
    const now = createHash("sha256")
      .update(await readFile(inRoot("research", file)))
      .digest("hex");
    assert.equal(
      now,
      sha256,
      `research/${file} has changed. Take the change back, or write into research/NEXT-YEAR.md what it is and why`,
    );
  }
});

test("the plan has the limits of the script, and the numbers of its rehearsal", async () => {
  const script = await readFile(inRoot("research", "recount", "next_year.py"), "utf8");
  const limit = (name) => Number(new RegExp(`^${name} = (\\d+)`, "m").exec(script)[1]);
  const years = Object.entries(await result("next_year_rehearsal"))
    .filter(([title]) => /^20/.test(title))
    .map(([, year]) => year);
  assert.equal(years.length, 2);
  const row = (name) =>
    plan
      .split("\n")
      .find((line) => line.startsWith(`| ${name}`))
      .match(/\d+(?:\.\d)?/g)
      .map(Number);
  const tenth = (number) => Number(number.toFixed(1));
  assert.deepEqual(row("Off by, for a typical goal |"), [
    limit("MOST_OFF"),
    ...years.map((year) => tenth(year["a typical goal"]["off by"])),
  ]);
  assert.deepEqual(row("Skill, for any goal |"), [
    limit("LEAST_SKILL"),
    ...years.map((year) => tenth(Object.values(year["the lowest skill"])[0])),
  ]);
  assert.deepEqual(row("The range held for, of 100 people |").slice(1), [
    limit("LEAST_HELD"),
    ...years.map((year) => Math.round(year["the range held for, of 100"])),
  ]);
  assert.deepEqual(
    years.map(({ passed }) => passed),
    [true, true],
  );
});

test(
  "every figure in the plan is the one that the page shows, with the wider range that it has by now, and none is missing",
  { skip: NEEDS_DATA },
  async () => {
    const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json")),
      sheets = await firstOperations(catalogue),
      codeOf = deskOf(catalogue);
    const shown = Object.fromEntries(
      catalogue.questions
        .filter(({ kind }) => kind === "goal")
        .map((question) => {
          const layout = layoutOf(catalogue, question);
          const counts = tally(
            catalogue,
            question,
            sheets
              .filter(({ joint }) => joint === question.joint)
              .map((sheet) => ({
                ...sheet,
                rows: sheet.rows.filter((row) => !leavesOut(question, codeOf(row, sheet))),
              })),
          );
          const taps = layout.traits.reduce(
            (all, { name, bins }) =>
              all.flatMap((about) => [
                about,
                ...bins.filter((bin) => bin !== "?").map((bin) => ({ ...about, [name]: bin })),
              ]),
            [{}],
          );
          const figures = taps.map((about) => {
            const { everyone, steps } = answerFrom(layout, counts, about),
              named = Object.keys(about).length;
            const step = named ? steps.find(({ traits }) => traits.length === named) : everyone;
            if (!step || step.people < ENOUGH_PEOPLE) return null;
            const { low, high } = widened(step, question.id);
            return [
              nameOf(question, about),
              [step.people, step.can, ofHundred(step.share), Math.floor(low * 100), Math.ceil(high * 100)],
            ];
          });
          return [question.id, Object.fromEntries(figures.filter(Boolean))];
        }),
    );
    const changed = "The page shows other figures than the plan. research/NEXT-YEAR.md says what to do then",
      [planned, wider] = [await result("next_year_figures"), await result("next_year_figures_wider")];
    assert.deepEqual(wider, shown, changed);
    const withoutRanges = (figures) =>
      Object.fromEntries(
        Object.entries(figures).map(([goal, groups]) => [
          goal,
          Object.fromEntries(
            Object.entries(groups).map(([name, [people, can, of100]]) => [name, [people, can, of100]]),
          ),
        ]),
      );
    assert.deepEqual(withoutRanges(planned), withoutRanges(shown), changed);
  },
);
