// What the build adds to "Check our work", and the places where the page repeats what stands in
// another file. If that file changes, the page would say something untrue without any error.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import buildCheck, { publicNumbers } from "../../sites/main/check/build.mjs";
import { LINKED, RESULTS } from "../../sites/main/check/js/results.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { NEEDS_DATA } from "./helpers/site.mjs";

const read = (...parts) => readFile(inRoot(...parts), "utf8");
const script = (name) => read("sites", "main", "check", "js", name);
const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));

/** A copy of what the build reads, without one of the files. */
async function projectWithout(t, file) {
  const root = await mkdtemp(path.join(tmpdir(), "check-build-"));
  t.after(() => rm(root, { recursive: true }));
  for (const part of [["data", "raw"], ["research", "results"], ["shared", "catalogue"], ["tools", "sources.json"]]) await cp(inRoot(...part), path.join(root, ...part), { recursive: true });
  if (file) await rm(path.join(root, file));
  return root;
}

test("the build puts the numbers and every research file next to the page", { skip: NEEDS_DATA }, async (t) => {
  const root = await projectWithout(t);
  const out = path.join(root, "site", "check");
  await buildCheck({ out, root });
  const numbers = await readJson(path.join(out, "numbers.json"));
  assert.equal(numbers.sources.files.length, 4);
  for (const name of [...RESULTS, ...LINKED]) assert.ok(existsSync(path.join(out, "results", `${name}.json`)), name);
  assert.equal(numbers.models, existsSync(path.join(out, "results", "models.json")));
});

test("without one of the research files there is no page, and the error names the file", { skip: NEEDS_DATA }, async (t) => {
  const root = await projectWithout(t, "research/results/rule.json");
  const out = path.join(root, "site", "check");
  await assert.rejects(buildCheck({ out, root }), /needs research\/results\/rule\.json\. research\/README\.md says how/);
  assert.equal(existsSync(path.join(out, "numbers.json")), false);
});

test("the main site's build calls ours", async () => {
  assert.match(await read("sites", "main", "build.mjs"), /await buildCheck\(\{ out: path\.join\(out, "check"\) \}\);/);
});

test("the page links only to research files that the build puts there", async () => {
  const linked = [...(await read("sites", "main", "check", "index.html")).matchAll(/href="results\/([^"]+)\.json"/g)].map(([, name]) => name);
  assert.ok(linked.length > 4);
  assert.deepEqual(linked.filter((name) => ![...RESULTS, ...LINKED].includes(name)), [], 'a build with "--strict" would end with an error');
  assert.deepEqual(LINKED.filter((name) => !linked.includes(name)), [], "there for nothing");
});

test("the formulas for Excel give what the main page says", { skip: NEEDS_DATA }, async () => {
  const { recipe } = await publicNumbers();
  const total = (what) => recipe.files.reduce((sum, file) => sum + file[what], 0);
  assert.equal(total("people"), facts["example-people"].value);
  assert.equal(total("can"), facts["example-can"].value);
  assert.match(recipe.people, /^=COUNTIFS\((?:[A-Z]+:[A-Z]+,[^,]+,?)+\)$/);
  assert.ok(recipe.can.startsWith(recipe.people.slice(0, -1)), "the second formula asks the same and one thing more");
});

test("the four files the page asks for are the ones our numbers come from", { skip: NEEDS_DATA }, async () => {
  const { sources } = await publicNumbers();
  const own = await script("own-count.js");
  assert.deepEqual(sources.files.map(({ joint, year }) => `${joint} ${year}`), ["knee 2022/23", "knee 2023/24", "hip 2022/23", "hip 2023/24"]);
  for (const { joint, year } of sources.files) assert.ok(own.includes(`"${joint}"`) && own.includes(`"${year}"`), `${joint} ${year}`);
  const [, publisher] = /const PUBLISHER = "([^"]+)"/.exec(own);
  assert.ok(sources.releasePage.startsWith(`${publisher}/`), "the page of all years is one level above the page of our year");
  const largest = Number(/const LARGEST = ([\de]+)/.exec(own)[1]);
  assert.ok(sources.files.every(({ bytes }) => bytes * 2 < largest), "none of the files is near the limit");
});

test("the words on the page for the list of who was asked are the ones the main page uses", async () => {
  const [asked, page] = await Promise.all([read("shared", "ui", "asked.js"), read("sites", "main", "check", "index.html")]);
  const [, title] = /title: "([^"]+)"/.exec(asked);
  assert.ok(page.includes(`"${title}"`), title);
});
