// Runs the kit's example with real answers, the one about varicose veins, and compares every sum with
// a count straight from the file. The count uses nothing of the kit.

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

let home, output, region;
before(async () => {
  home = mkdtempSync(path.join(tmpdir(), "examples-"));
  const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(KIT, "examples/veins/run.mjs"), home], { env: quiet(), encoding: "utf8" });
  assert.equal(status, 0, stderr);
  output = stdout;
  region = await openRegion(async (file) => new Uint8Array(readFileSync(path.join(home, "site", file))));
});
after(() => rmSync(home, { recursive: true }));

test("the file is the one that NHS Digital published", () => {
  assert.equal(createHash("sha256").update(FILE).digest("hex"), "5f3dfa2f8d0ccd7a922362c878019a1388a45eb9a1e2406964ae876e8bc4351f");
});

test("every sum is what a direct count of the file gives", async () => {
  const [columns, ...people] = FILE.toString("utf8").trim().split("\r\n").map((line) => line.split(","));
  const at = (person, column) => person[columns.indexOf(column)];
  const desks = region.region.desks.map(({ code }) => code);
  assert.equal(desks.length, 10);
  for (const { id, before: column, after: outcome } of questions) {
    const expected = [];
    for (const now of ["1", "2", "3", "4", "9"]) {
      for (const anxious of [["2", "3"], ["1"], ["9"]]) {
        for (const answer of ["1", "2", "3", "4"]) {
          expected.push(people.filter((person) => desks.includes(at(person, "PROVIDER CODE")) && at(person, column) === now
            && anxious.includes(at(person, "Q1_ANXIETY")) && at(person, outcome) === answer).length);
        }
      }
    }
    const { counts } = await region.total(id);
    assert.deepEqual([...counts], expected, id);
    assert.ok(counts.reduce((sum, count) => sum + count, 0) > 2000, "so many people answered");
  }
});

test("the README shows its last line, and says the same in words", () => {
  const readme = readFileSync(path.join(KIT, "README.md"), "utf8");
  const [, shown, share] = readme.match(/^\$ node examples\/veins\/run\.mjs\n( {2}now=4 +(\d+ of 100).*)$/m);
  assert.equal(output.trimEnd().split("\n").at(-1).trimEnd(), shown);
  assert.match(readme.replace(/\s+/g, " "), new RegExp(`veins had kept them from all sport, hobbies and social life\\. ${share} of them were not held back any more`));
});
