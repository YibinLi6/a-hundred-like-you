// Parts of the page are made from the kit: copies of its example, what its commands print, and the ZIP
// to take home. When the kit changes, they have to be made again.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { messyFile } from "./make-messy.mjs";
import { kitFiles, pack } from "./pack.mjs";
import { record } from "./record.mjs";
import { COPIES, EXAMPLE, PAGE } from "./refresh.mjs";

const STALE = "The kit has changed. Run: node tests/kit-page/refresh.mjs";
const page = (...name) => readFileSync(path.join(PAGE, ...name));

test("the page's example is the kit's example", () => {
  for (const name of COPIES)
    assert.ok(page("example", name).equals(readFileSync(path.join(EXAMPLE, name))), `${name}. ${STALE}`);
  assert.ok(page("example", "messy.csv").equals(messyFile()), `messy.csv. ${STALE}`);
});

test("the ZIP is the kit as it is now, and holds no private key", () => {
  assert.ok(page("outcome-desk-kit.zip").equals(pack()), STALE);
  const names = kitFiles().map(({ name }) => name);
  for (const needed of [
    "README.md",
    "LICENSE",
    "desk.mjs",
    "lib/hide.js",
    "examples/eyes/run.mjs",
    "examples/veins/run.mjs",
  ])
    assert.ok(names.includes(needed), needed);
  assert.deepEqual(
    names.filter((name) => /private|^try\/|node_modules/.test(name)),
    [],
  );
});

test("the commands still print what the page shows", () => {
  const masked = (steps) =>
    Object.fromEntries(
      Object.entries(steps).map(([step, { command, output }]) => [
        step,
        { command: mask(command), output: mask(output) },
      ]),
    );
  assert.deepEqual(masked(record()), masked(JSON.parse(page("data", "run.json"))), STALE);
});

/** Keys, list numbers and dates are new each time. */
const mask = (text) =>
  text.replace(/\d{4}-\d\d-\d\d(\.[0-9a-f]{32})?/g, "EDITION").replace(/\b[0-9a-f]{4}( [0-9a-f]{4}){4,}/g, "NUMBER");
