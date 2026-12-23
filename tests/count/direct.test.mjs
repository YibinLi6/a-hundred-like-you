// The proof behind the page: what the hidden tables add up to is compared with a count made
// straight from NHS England's files. That count uses nothing of the kit, so a mistake in one of
// them can't hide in the other.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { Count } from "../../shared/count/count.js";
import { REGIONS } from "../../tools/regions.mjs";
import { NEEDS_DATA, World } from "./world.mjs";

const inRoot = (file) => fileURLToPath(new URL(`../../${file}`, import.meta.url));
const json = (file) => JSON.parse(readFileSync(inRoot(file), "utf8"));
const { questions, traits, rows } = json("shared/catalogue/catalogue.json");
/** Written by research/direct_counts.py. The scripts there take another folder from this setting, too. */
const IN_PYTHON = path.join(process.env.RESEARCH_RESULTS ?? inRoot("research/results"), "direct_counts.json");

let world;
let direct;
before(async () => {
  if (NEEDS_DATA) return;
  world = await World.open();
  direct = countDirectly();
});

/** region > question > one number for each cell */
function countDirectly() {
  const regionOf = Object.fromEntries(json("data/desks.json").map(({ code, region }) => [code, region]));
  const people = {}; // "london knee-kneel 0 yes woman 4" > how many
  for (const { file, joint } of json("tools/sources.json").files) {
    const [headings, ...lines] = readFileSync(inRoot(`data/raw/${file}`), "utf8").split(/\r?\n/).filter(Boolean).map((line) => line.split(","));
    for (const line of lines) {
      const person = Object.fromEntries(headings.map((heading, i) => [heading, line[i]]));
      if (!rows.keep.includes(person[rows.column])) continue;
      const code = person[rows.deskColumn];
      for (const question of questions) {
        const answer = person[question.after];
        if (question.joint !== joint || !question.levels.includes(answer)) continue;
        if ((question.leaveOut ?? []).some((start) => code.startsWith(start))) continue;
        const key = [regionOf[code], question.id, ...question.traits.map((name) => binOf(traits[name], person, question)), answer].join(" ");
        people[key] = (people[key] ?? 0) + 1;
      }
    }
  }
  return Object.fromEntries(REGIONS.map(({ id }) => [id, Object.fromEntries(questions.map((question) => {
    const cells = question.traits.map((name) => traits[name].bins).concat([question.levels])
      .reduce((all, values) => all.flatMap((start) => values.map((value) => `${start} ${value}`)), [`${id} ${question.id}`]);
    return [question.id, cells.map((cell) => people[cell] ?? 0)];
  }))]));
}

function binOf(trait, person, question) {
  if (trait.countOf) {
    const count = trait.countOf.filter((column) => person[column] === trait.equals).length;
    return trait.bins.find((bin) => bin === String(count)) ?? trait.bins.at(-1);
  }
  const value = person[trait.column ?? question.before];
  if (!trait.map) return trait.bins.includes(value) ? value : "?";
  return Object.keys(trait.map).find((bin) => trait.map[bin].includes(value)) ?? "?";
}

/** The sum of a region's tables, read from its bundle byte by byte. */
function hiddenSum(region, question, cells) {
  const bundle = readFileSync(path.join(world.data, region, "bundles", `${question}.bin`));
  const sum = new Array(cells).fill(0);
  for (let at = 0; at < bundle.length; at += 2) {
    const cell = (at / 2) % cells;
    sum[cell] = (sum[cell] + bundle.readUInt16LE(at)) % 65_536;
  }
  return sum;
}

test("every hidden sum equals the direct count: 40 questions, nine regions, no difference", { skip: NEEDS_DATA }, (t) => {
  let cells = 0;
  let people = 0;
  for (const { id } of REGIONS) {
    for (const question of questions) {
      const expected = direct[id][question.id];
      assert.deepEqual(hiddenSum(id, question.id, expected.length), expected, `${id}, ${question.id}`);
      cells += expected.length;
      people += expected.reduce((sum, count) => sum + count, 0);
    }
  }
  t.diagnostic(`${cells} cells compared, ${people} answers in them, 0 different`);
  assert.equal(cells, 54_900);
});

test("what the page counts is that same direct count", { skip: NEEDS_DATA }, async () => {
  const count = await Count.open({ base: "http://main.test/", fetch: world.fetch });
  for (const { id } of questions) {
    const { counts, regions } = await count.table(id);
    assert.deepEqual(counts, direct.london[id].map((_, cell) => REGIONS.reduce((sum, region) => sum + direct[region.id][id][cell], 0)), id);
    for (const region of regions) assert.deepEqual(region.counts, direct[region.id][id], `${region.id}, ${id}`);
  }
});

const notCounted = existsSync(IN_PYTHON) ? false : 'needs research/results/direct_counts.json: run "python research/direct_counts.py" first';
test("a third count, made in Python, agrees as well", { skip: NEEDS_DATA || notCounted }, (t) => {
  const counted = JSON.parse(readFileSync(IN_PYTHON, "utf8"));
  let cells = 0;
  for (const { id } of questions) {
    for (const region of REGIONS) {
      assert.deepEqual(counted.questions[id].regions[region.id], direct[region.id][id], `${region.id}, ${id}`);
      cells += direct[region.id][id].length;
    }
  }
  t.diagnostic(`${cells} cells compared, 0 different`);
});
