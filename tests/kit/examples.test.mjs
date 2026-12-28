// Runs the kit's example with real answers, the one about varicose veins, and the one with three hospitals
// in the United States, whose files look different from each other. Every sum is compared with a count
// straight from the files. The counts use nothing of the kit.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { openRegion } from "../../kit/lib/open.js";
import { quiet } from "../programs.mjs";

const KIT = fileURLToPath(new URL("../../kit/", import.meta.url));
const VEINS = path.join(KIT, "examples", "veins");
const FILE = readFileSync(path.join(VEINS, "fina-prom-eng-apr-10-mar-11-pre-post-ta12.csv"));
const { questions } = JSON.parse(readFileSync(path.join(VEINS, "catalogue.json"), "utf8"));

/** Runs an example from start to end. */
async function run(example, folder) {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [path.join(KIT, "examples", example, "run.mjs"), folder],
    { env: quiet(), encoding: "utf8" },
  );
  assert.equal(status, 0, stderr);
  return {
    output: stdout,
    region: await openRegion(async (file) => new Uint8Array(readFileSync(path.join(folder, "site", file)))),
  };
}

/** The last figure of an output. Below it stands only what one region can't tell. */
const lastFigure = (output) =>
  output
    .split("\n")
    .filter((line) => line.includes("likely range"))
    .at(-1)
    .trimEnd();

let home, output, region;
before(async () => {
  home = mkdtempSync(path.join(tmpdir(), "examples-"));
  ({ output, region } = await run("veins", home));
});
after(() => rmSync(home, { recursive: true }));

test("the file is the one that NHS Digital published", () => {
  assert.equal(
    createHash("sha256").update(FILE).digest("hex"),
    "5f3dfa2f8d0ccd7a922362c878019a1388a45eb9a1e2406964ae876e8bc4351f",
  );
});

test("every sum is what a direct count of the file gives", async () => {
  const [columns, ...people] = FILE.toString("utf8")
    .trim()
    .split("\r\n")
    .map((line) => line.split(","));
  const at = (person, column) => person[columns.indexOf(column)];
  const desks = region.region.desks.map(({ code }) => code);
  assert.equal(desks.length, 10);
  for (const { id, before: column, after: outcome } of questions) {
    const expected = [];
    for (const now of ["1", "2", "3", "4", "9"]) {
      for (const anxious of [["2", "3"], ["1"], ["9"]]) {
        for (const answer of ["1", "2", "3", "4"]) {
          expected.push(
            people.filter(
              (person) =>
                desks.includes(at(person, "PROVIDER CODE")) &&
                at(person, column) === now &&
                anxious.includes(at(person, "Q1_ANXIETY")) &&
                at(person, outcome) === answer,
            ).length,
          );
        }
      }
    }
    const { counts } = await region.total(id);
    assert.deepEqual([...counts], expected, id);
    assert.ok(counts.reduce((sum, count) => sum + count, 0) > 2000, "so many people answered");
  }
});

test("the README shows its last figure, and says the same in words", () => {
  const readme = readFileSync(path.join(KIT, "README.md"), "utf8");
  const [, shown, share] = readme.match(/^\$ node examples\/veins\/run\.mjs\n( {2}now=4 +(\d+ of 100).*)$/m);
  assert.equal(lastFigure(output), shown);
  assert.match(
    readme.replace(/\s+/g, " "),
    new RegExp(
      `veins had kept them from all sport, hobbies and social life\\. ${share} of them were not held back any more`,
    ),
  );
});

/** The three hospitals' patients, read without the kit: { age, answers: { chair: [before, after] } }. */
function patientsInTheUnitedStates() {
  const linesOf = (name) =>
    readFileSync(path.join(KIT, "examples/knees-us", `made-up-${name}.csv`), "utf8")
      .trim()
      .split("\n")
      .map((line) => [...line.matchAll(/(?:^|,)(?:"([^"]*)"|([^,]*))/g)].map(([, quoted, plain]) => quoted ?? plain));
  const records = (name) => {
    const [head, ...rows] = linesOf(name);
    return rows.map((row) => Object.fromEntries(head.map((heading, i) => [heading, row[i]])));
  };
  const parts = (date) =>
    date.includes("/")
      ? date.split("/").map(Number)
      : (([year, month, day]) => [month, day, year])(date.split("-").map(Number));
  const ageOn = (born, on) => {
    const [[m, d, y], [month, day, year]] = [parts(born), parts(on)];
    return year - y - Number(month * 100 + day < m * 100 + d);
  };
  const IS_FIRST = "Total knee, first operation",
    TOPICS = { chair: "Chair", stairs: "Stairs", floor: "Floor" };
  const answersOf = (then, now) =>
    Object.fromEntries(
      Object.entries(TOPICS).map(([id, topic]) => [
        id,
        [then?.(topic), now?.(topic)].map((answer) => (/^[0-4]$/.test(answer) ? answer : "?")),
      ]),
    );

  const east = records("east")
    .filter((row) => row.Procedure === IS_FIRST)
    .map((row) => ({
      age: Number(row.Age),
      answers: answersOf(
        (topic) => row[`${topic}, before`],
        (topic) => row[`${topic}, after`],
      ),
    }));
  const midwest = [...Map.groupBy(records("midwest"), ({ MRN }) => MRN).values()]
    .filter(([row]) => row.Procedure === IS_FIRST)
    .map((rows) => {
      const [then, now] = ["Pre-op", "Post-op 1 year"].map((time) => rows.find((row) => row.Survey === time));
      return {
        age: ageOn(rows[0].DOB, rows[0]["Surgery Date"]),
        answers: answersOf(then && ((topic) => then[`Knee ${topic}`]), now && ((topic) => now[`Knee ${topic}`])),
      };
    });
  const south = [...Map.groupBy(records("south"), ({ record_id }) => record_id).values()]
    .filter(([row]) => row.procedure === IS_FIRST)
    .map((rows) => {
      const [then, now] = ["baseline", "1_year"].map((time) => rows.find((row) => row.visit === time));
      return {
        age: ageOn(rows[0].birth_date, rows[0].surgery_date),
        answers: answersOf(
          then && ((topic) => then[topic.toLowerCase()]),
          now && ((topic) => now[topic.toLowerCase()]),
        ),
      };
    });
  return { east, midwest, south };
}

test("three US hospitals with three kinds of files add up to a direct count of them", async (t) => {
  const folder = mkdtempSync(path.join(tmpdir(), "knees-us-"));
  t.after(() => rmSync(folder, { recursive: true }));
  const us = await run("knees-us", folder),
    hospitals = patientsInTheUnitedStates(),
    people = Object.values(hospitals).flat();
  for (const [name, own] of Object.entries(hospitals))
    assert.ok(own.length > 200, `${name} has ${own.length} patients`);
  for (const id of ["chair", "stairs", "floor"]) {
    const expected = [];
    for (const now of ["0", "1", "2", "3", "4", "?"]) {
      for (const [from, to] of [
        [65, 74],
        [75, 84],
        [85, 110],
        [0, 64],
      ]) {
        for (const answer of ["0", "1", "2", "3", "4"])
          expected.push(
            people.filter(
              ({ age, answers }) => age >= from && age <= to && answers[id][0] === now && answers[id][1] === answer,
            ).length,
          );
      }
    }
    const { counts } = await us.region.total(id);
    assert.deepEqual([...counts], expected, id);
    assert.ok(counts.reduce((sum, count) => sum + count, 0) > 600, "so many people answered");
  }

  const readme = readFileSync(path.join(KIT, "README.md"), "utf8");
  const [, shown] = readme.match(/^\$ node examples\/knees-us\/run\.mjs\n( {2}now=3 .*)$/m);
  assert.equal(lastFigure(us.output), shown);
});
