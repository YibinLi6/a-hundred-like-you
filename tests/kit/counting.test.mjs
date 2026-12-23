import assert from "node:assert/strict";
import { test } from "node:test";
import { answerFrom, likelyRange, ofHundred, outOfHundred } from "../../kit/lib/answer.js";
import { parseCatalogue } from "../../kit/lib/catalogue.js";
import { parseCsv } from "../../kit/lib/csv.js";
import { cellAt, layoutOf, levelsOf } from "../../kit/lib/layout.js";
import { noiseShare } from "../../kit/lib/noise.js";
import { ownFigures } from "../../kit/lib/own.js";
import { rowsToCount, tally } from "../../kit/lib/tally.js";

const CATALOGUE = {
  rows: { column: "Kind", keep: ["first"], deskColumn: "Desk" },
  traits: {
    now: { bins: ["no", "a bit", "yes", "?"] },
    sex: { bins: ["woman", "man", "?"], column: "Sex", map: { woman: ["F", "Female"], man: ["M"] } },
    conditions: { bins: ["0", "1", "2+"], countOf: ["Heart", "Lungs", "Liver"], equals: "Y" },
  },
  questions: [{
    id: "walk", before: "Walk before", after: "Walk after", levels: ["no", "a bit", "yes"], counted: ["a bit", "yes"], traits: ["now", "conditions", "sex"],
  }],
};
const [WALK] = CATALOGUE.questions;
const HEADINGS = "Desk,Kind,Sex,Heart,Lungs,Liver,Walk before,Walk after";
const sheet = (...rows) => ({ name: "answers.csv", ...parseCsv([HEADINGS, ...rows].join("\n")) });
const total = (numbers) => numbers.reduce((sum, number) => sum + number, 0);

test("a CSV as spreadsheets and databases write it", () => {
  const { columns, rows } = parseCsv('\ufeffName, Note ,Last\r\n"Smith, Ann","She said ""yes""\nand left",\r\nBob,,x');
  assert.deepEqual([...columns], [["Name", 0], ["Note", 1], ["Last", 2]]);
  assert.deepEqual(rows, [["Smith, Ann", 'She said "yes"\nand left', ""], ["Bob", "", "x"]]);
  assert.deepEqual(parseCsv("a,b\r1,2\r\r3,4\r").rows, [["1", "2"], ["3", "4"]]);
  assert.throws(() => parseCsv('a,b\n1,"2'), /ends inside a quoted value/);
  assert.throws(() => parseCsv("\n\n"), /The CSV is empty/);
});

test("people land in the cell for their answers", () => {
  const layout = layoutOf(CATALOGUE, WALK);
  assert.equal(layout.size, 4 * 3 * 3 * 3);
  const counts = tally(CATALOGUE, WALK, [sheet(
    "A,first,Female,Y,Y,Y,no,yes", // three conditions belong in "2+"
    "A,first,F,,Y,,no,yes",
    "A,first,M,,,,yes,a bit",
    "A,first,x,Y,,Y,not said,no", // answers nobody listed count as not given
    "A,first,M,,,,yes,", // no answer after treatment, so not in the table
  )]);
  const people = new Map([...counts].flatMap((count, cell) => (count ? [[cell, count]] : [])));
  assert.deepEqual(people, new Map([
    [cellAt(layout, [0, 1, 0], 2), 1],
    [cellAt(layout, [0, 2, 0], 2), 1],
    [cellAt(layout, [2, 0, 1], 1), 1],
    [cellAt(layout, [3, 2, 2], 0), 1],
  ]));
  assert.deepEqual(levelsOf(layout, counts), [1, 1, 2]);
  assert.deepEqual(levelsOf(layout, counts, { now: "no", sex: "woman" }), [0, 0, 2]);
  assert.deepEqual(levelsOf(layout, counts, { conditions: "2+" }), [1, 0, 1]);
});

test("only the rows the catalogue asks for are counted", () => {
  const mixed = sheet("A,first,F,,,,no,yes", "A,second,F,,,,no,yes");
  assert.equal(rowsToCount(CATALOGUE, mixed, "A").rows.length, 1);
  assert.throws(() => rowsToCount(CATALOGUE, mixed, "B"), /1 rows of answers\.csv belong to other desks, such as "A"/);
  assert.throws(() => rowsToCount(CATALOGUE, { name: "x.csv", ...parseCsv("a,b\n1,2") }, "A"), /x\.csv has no column "Kind"/);
});

test("the likely range is the Wilson interval, by published examples", () => {
  // Newcombe, Statistics in Medicine 1998, volume 17, page 857 to 872, table I, method 3.
  for (const [can, people, low, high] of [[81, 263, 0.2553, 0.3662], [15, 148, 0.0624, 0.1605], [0, 20, 0, 0.1611], [1, 29, 0.0061, 0.1718]]) {
    const range = likelyRange(can, people);
    assert.ok(Math.abs(range.low - low) < 6e-5 && Math.abs(range.high - high) < 6e-5, `${can} of ${people}: ${range.low} to ${range.high}`);
  }
  assert.deepEqual(likelyRange(0, 0), { low: null, high: null });
});

test("with noise the likely range is wide enough", async () => {
  // Many regions of 600 people, of whom 30 in 100 can walk afterwards. How often does the range
  // hold the true share? The people come from a fixed starting point, so the result is always the same.
  const layout = layoutOf(CATALOGUE, { ...WALK, traits: ["now"] });
  const rounds = 1500;
  const noise = 12;
  const shares = await noiseShare(noise, 1, new Uint8Array(32).fill(3), { epoch: "test", catalogue: "test" }, "walk", layout.size * rounds);
  let state = 1;
  const random = () => { state = (state * 48_271) % 2_147_483_647; return state / 2_147_483_647; };
  let [inside, tooNarrow] = [0, 0];
  for (let round = 0; round < rounds; round += 1) {
    const counts = shares.slice(round * layout.size, (round + 1) * layout.size);
    for (let person = 0; person < 600; person += 1) counts[Math.floor(random() * 4) * 3 + (random() < 0.7 ? 0 : 1 + Math.floor(random() * 2))] += 1;
    const { everyone } = answerFrom(layout, counts, {}, noise);
    const without = answerFrom(layout, counts, {}).everyone;
    if (everyone.low <= 0.3 && 0.3 <= everyone.high) inside += 1;
    if (without.low <= 0.3 && 0.3 <= without.high) tooNarrow += 1;
  }
  assert.ok(inside / rounds > 0.93 && inside / rounds < 0.97, `${inside} of ${rounds} ranges hold the true share`);
  assert.ok(tooNarrow / rounds < 0.85, "a range that ignored the noise would be too narrow");
});

test("a hundred figures always add up, and match the headline", () => {
  let state = 5;
  const random = (most) => { state = (state * 48_271) % 2_147_483_647; return state % most; };
  for (let round = 0; round < 3000; round += 1) {
    const levels = Array.from({ length: 5 }, () => random(4) * random(300));
    if (total(levels) === 0) continue;
    const hundred = outOfHundred(levels, [3, 4]);
    assert.equal(total(hundred), 100);
    assert.equal(hundred[3] + hundred[4], ofHundred((levels[3] + levels[4]) / total(levels)));
    hundred.forEach((figures, level) => {
      const exact = (levels[level] / total(levels)) * 100;
      assert.ok(Math.abs(figures - exact) < 1.5, `${levels}: level ${level} is ${exact}, drawn as ${figures}`);
      if (levels[level] === 0) assert.equal(figures, 0);
    });
  }
  assert.deepEqual(outOfHundred([0, 0], [1]), [0, 0]);
  assert.deepEqual([0, 0.0099, 0.01, 0.125, 0.99, 0.9901, 1].map(ofHundred), [0, 0, 1, 13, 99, 100, 100]);
});

test("the answer narrows step by step, and skips what was not said", () => {
  const layout = layoutOf(CATALOGUE, WALK);
  const counts = new Array(layout.size).fill(0);
  const put = (now, conditions, sex, level, people) => { counts[cellAt(layout, [now, conditions, sex], level)] = people; };
  put(0, 0, 0, 2, 90);
  put(0, 0, 1, 0, 60);
  put(0, 1, 0, 1, 20);
  put(2, 0, 0, 2, 400);

  const { everyone, steps, chosen } = answerFrom(layout, counts, { now: "no", conditions: "0", sex: "woman" });
  assert.equal(everyone.people, 570);
  assert.deepEqual(steps.map(({ traits, people, can }) => [traits.join(), people, can]), [["now", 170, 110], ["now,conditions", 150, 90], ["now,conditions,sex", 90, 90]]);
  assert.equal(chosen, 1, "the last step has fewer than 100 people");
  assert.deepEqual(answerFrom(layout, counts, { sex: "woman" }).steps.map(({ people }) => people), [510]);
  assert.deepEqual(answerFrom(layout, counts, { now: "no", conditions: "1" }).steps.length, 1, "20 people are too few to show");
  assert.equal(answerFrom(layout, counts, { now: "a bit" }).chosen, "everyone");
  assert.throws(() => answerFrom(layout, counts, { sex: "F" }), /"F" is not an answer for "sex". It can be woman, man, or left out/);
});

test("a desk's own figures are rounded, and small groups have none", () => {
  const layout = layoutOf(CATALOGUE, WALK);
  const counts = new Array(layout.size).fill(0);
  counts[cellAt(layout, [0, 0, 0], 0)] = 21;
  counts[cellAt(layout, [0, 0, 0], 2)] = 42;
  counts[cellAt(layout, [2, 0, 0], 2)] = 10;
  counts[cellAt(layout, [3, 0, 0], 2)] = 9; // did not say how it was before
  assert.deepEqual(ownFigures(CATALOGUE, () => counts, "A"), { walk: { people: 80, of100: 74, before: 14 } });
  counts[cellAt(layout, [0, 0, 0], 2)] = 0;
  counts[cellAt(layout, [0, 0, 0], 0)] = 10;
  assert.deepEqual(ownFigures(CATALOGUE, () => counts, "A"), {}); // 29 people
});

test("a catalogue with a mistake in it says where", () => {
  const change = (work) => {
    const catalogue = structuredClone(CATALOGUE);
    work(catalogue, catalogue.questions[0]);
    return () => parseCatalogue(JSON.stringify(catalogue));
  };
  assert.doesNotThrow(change(() => {}));
  assert.throws(() => parseCatalogue("{ no"), /The catalogue is not valid JSON/);
  assert.throws(change((all) => { all.questions = []; }), /has no questions/);
  assert.throws(change((all, one) => { one.id = "Walk far"; }), /can't be a question id/);
  assert.throws(change((all) => { all.questions.push(all.questions[0]); }), /Two questions are called "walk"/);
  assert.throws(change((all, one) => { delete one.after; }), /Question "walk" in the catalogue needs "after"/);
  assert.throws(change((all, one) => { one.counted = ["maybe"]; }), /needs "counted"/);
  assert.throws(change((all, one) => { one.traits = ["age"]; }), /uses the trait "age", which is not described/);
  assert.throws(change((all, one) => { delete one.before; }), /needs "before"/);
  assert.throws(change((all) => { all.traits.now.bins = ["no", "yes"]; }), /Trait "now" in the catalogue needs the bin "\?"/);
  assert.throws(change((all) => { delete all.traits.sex.map; }), /Trait "sex" in the catalogue needs a "map"/);
  assert.throws(change((all) => { all.traits.sex.map.other = ["X"]; }), /maps values to "other"/);
  assert.throws(change((all) => { all.traits.conditions.bins = ["none", "some"]; }), /its bins must look like 0, 1 or 2\+/);
  assert.throws(change((all) => { delete all.traits.conditions.equals; }), /needs "equals"/);
  assert.throws(change((all) => { all.traits.now.bins = Array.from({ length: 900 }, (_, i) => `${i}`).concat("?"); }), /would need a table of 24327 cells/);
});
