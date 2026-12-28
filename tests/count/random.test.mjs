// Does a hidden table give anything away? Statistical tests on what we really publish: each desk
// alone, and each region with one desk missing. They are other tests than the one in the kit.
//
// The files are random, so a limit too strict would fail now and then for no reason. Each limit
// here lies six standard deviations out. Chance gets that far about twice in a billion tries.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { before, test } from "node:test";
import { buildDesks } from "../../tools/build-desks.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";
import { REGIONS } from "../../tools/regions.mjs";
import { NEEDS_DATA } from "../needs.mjs";

const FAR = 6;
let regions;

before(async () => {
  if (NEEDS_DATA) return;
  const data = await buildDesks();
  const read = (...parts) => readFileSync(path.join(data, ...parts));
  regions = REGIONS.map(({ id }) => {
    const { desks, bundles } = JSON.parse(read(id, "region.json"));
    const files = Object.keys(bundles).map((question) => read(id, "bundles", `${question}.bin`));
    // All 40 tables of one desk in a row: 6,325 numbers.
    return {
      id,
      desks: desks.map((_, i) =>
        files.flatMap((file) =>
          numbersIn(file.subarray((file.length / desks.length) * i, (file.length / desks.length) * (i + 1))),
        ),
      ),
    };
  });
});

const numbersIn = (bytes) => Array.from({ length: bytes.length / 2 }, (_, i) => bytes.readUInt16LE(i * 2));
const addUp = (tables) => tables[0].map((_, cell) => tables.reduce((sum, table) => sum + table[cell], 0) % 65_536);

/** How evenly the 256 possible bytes are used: chi-square, turned into standard deviations. */
function unevenness(numbers) {
  const seen = new Array(256).fill(0);
  for (const number of numbers) {
    seen[number >> 8] += 1;
    seen[number & 255] += 1;
  }
  const expected = (numbers.length * 2) / 256;
  const freedom = 255;
  const chiSquare = seen.reduce((sum, count) => sum + (count - expected) ** 2 / expected, 0);
  const spread = 2 / (9 * freedom);
  return (Math.cbrt(chiSquare / freedom) - (1 - spread)) / Math.sqrt(spread); // Wilson and Hilferty
}

/** How strongly two lists move together, in standard deviations. */
function link(a, b) {
  const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
  const [middleA, middleB] = [mean(a), mean(b)];
  let [both, onlyA, onlyB] = [0, 0, 0];
  for (let i = 0; i < a.length; i += 1) {
    both += (a[i] - middleA) * (b[i] - middleB);
    onlyA += (a[i] - middleA) ** 2;
    onlyB += (b[i] - middleB) ** 2;
  }
  return (both / Math.sqrt(onlyA * onlyB)) * Math.sqrt(a.length);
}

const linkToNext = (numbers) => link(numbers.slice(0, -1), numbers.slice(1));

/** Every single result is unremarkable, and together they are spread the way chance spreads them. */
function looksRandom(t, what, results) {
  const middle = results.reduce((sum, value) => sum + value, 0) / results.length;
  const spread = Math.sqrt(results.reduce((sum, value) => sum + (value - middle) ** 2, 0) / (results.length - 1));
  t.diagnostic(
    `${what}: ${results.length} results from ${Math.min(...results).toFixed(1)} to ${Math.max(...results).toFixed(1)}, on average ${middle.toFixed(2)}, spread ${spread.toFixed(2)}`,
  );
  assert.ok(
    results.every((value) => Math.abs(value) < FAR),
    `${what}: nothing stands out`,
  );
  assert.ok(Math.abs(middle) < FAR / Math.sqrt(results.length), `${what}: no common drift`);
  assert.ok(Math.abs(spread - 1) < FAR / Math.sqrt(2 * results.length), `${what}: as spread out as chance makes them`);
}

test("each desk looks random on its own", { skip: NEEDS_DATA }, async (t) => {
  const tables = regions.flatMap(({ desks }) => desks);
  assert.equal(tables.length, (await readJson(inRoot("data", "desks.json"))).length);
  looksRandom(t, "bytes used evenly", tables.map(unevenness));
  looksRandom(t, "a number and the next", tables.map(linkToNext));
});

test("a region with one desk missing still looks random, whichever desk it is", { skip: NEEDS_DATA }, (t) => {
  const sums = regions.flatMap(({ desks }) => desks.map((_, missing) => addUp(desks.filter((__, i) => i !== missing))));
  looksRandom(t, "bytes used evenly", sums.map(unevenness));
  looksRandom(t, "a number and the next", sums.map(linkToNext));
});

test("neither has anything to do with the counts behind it", { skip: NEEDS_DATA }, (t) => {
  // The region's real totals are the best guess anyone has at the shape of one desk's table.
  const alone = regions.flatMap(({ desks }) => {
    const total = addUp(desks);
    return desks.map((table) => link(table, total));
  });
  looksRandom(t, "a desk and its region's total", alone);
});

test("two desks of a region, or two questions of a desk, have nothing in common", { skip: NEEDS_DATA }, (t) => {
  const neighbours = regions.flatMap(({ desks }) => desks.slice(1).map((table, i) => link(table, desks[i])));
  looksRandom(t, "a desk and the next", neighbours);
  // Two halves of the tables: if a run of random numbers were used twice, they would match.
  looksRandom(
    t,
    "the first questions and the last",
    regions.flatMap(({ desks }) => desks.map((table) => link(table.slice(0, 3000), table.slice(-3000)))),
  );
});

test("only with every desk in is the total there, and it looks nothing like random", { skip: NEEDS_DATA }, (t) => {
  const results = regions.map(({ desks }) => unevenness(addUp(desks)));
  t.diagnostic(
    `the nine totals are ${Math.min(...results).toFixed(0)} to ${Math.max(...results).toFixed(0)} standard deviations from random`,
  );
  assert.ok(results.every((value) => value > 100));
});
