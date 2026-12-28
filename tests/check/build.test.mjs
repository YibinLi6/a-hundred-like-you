// What the build adds to "Check our work", and the places where the page repeats what stands in
// another file. If that file changes, the page would say something untrue without any error.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import buildCheck, { packFiles, publicNumbers } from "../../sites/main/check/build.mjs";
import { RESULTS } from "../../sites/main/check/js/results.js";
import { inRoot, readJson } from "../../tools/files.mjs";
import { NEEDS_DATA } from "../needs.mjs";

const read = (...parts) => readFile(inRoot(...parts), "utf8");
const { files: SOURCES } = await readJson(inRoot("tools", "sources.json"));
const numbersNow = async (options) => publicNumbers({ ...options, copies: await packFiles({ ...options, level: 1 }) });
const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));

/** A copy of what the build reads, without one of the files if there is one to leave out. */
async function projectWithout(t, file) {
  const root = await mkdtemp(path.join(tmpdir(), "check-build-"));
  t.after(() => rm(root, { recursive: true }));
  // A test writes into this copy. Where data/raw is a link, copying the link would let it write into the real files.
  for (const part of [
    ["data", "raw"],
    ["research", "results"],
    ["research", "unseen-year.md"],
    ["research", "NEXT-YEAR.md"],
    ["shared", "catalogue"],
    ["tools", "sources.json"],
  ])
    await cp(inRoot(...part), path.join(root, ...part), { recursive: true, dereference: true });
  if (file) await rm(path.join(root, file));
  return root;
}

test("the build puts the numbers and every research file next to the page", { skip: NEEDS_DATA }, async (t) => {
  const root = await projectWithout(t);
  const out = path.join(root, "site", "check");
  await buildCheck({ out, root });
  const numbers = await readJson(path.join(out, "numbers.json"));
  const inOrder = ["knee", "hip"].flatMap((joint) =>
    SOURCES.filter((source) => source.joint === joint).toSorted((a, b) => a.year.localeCompare(b.year)),
  );
  assert.deepEqual(
    numbers.sources.files.map(({ url }) => url),
    inOrder.map(({ url }) => url),
    "the knee first, then the hip, and each year by year",
  );
  for (const { copy, bytes, sha256 } of numbers.sources.files) {
    const packed = await readFile(path.join(out, copy.path));
    assert.equal(packed.length, copy.bytes);
    assert.equal(packed[9], 10, 'on another system it would be another file, and "npm run compare" would find it');
    const file = gunzipSync(packed);
    assert.equal(file.length, bytes);
    assert.equal(
      createHash("sha256").update(file).digest("hex"),
      sha256,
      `${copy.path} is NHS England's file to the last byte`,
    );
  }
  for (const name of RESULTS) assert.ok(existsSync(path.join(out, "results", `${name}.json`)), name);
  for (const [name, plan] of [
    ["unseen-year", "unseen-year.md"],
    ["next-year", "NEXT-YEAR.md"],
  ])
    assert.equal(
      await readFile(path.join(out, "results", `${name}.txt`), "utf8"),
      await read("research", plan),
      "the plan, word for word",
    );
  assert.equal(numbers.models, existsSync(path.join(out, "results", "models.json")));
});

test(
  "without one of the research files there is no page, and the error names the file",
  { skip: NEEDS_DATA },
  async (t) => {
    const root = await projectWithout(t, "research/results/unseen_year.json");
    const out = path.join(root, "site", "check");
    await assert.rejects(
      buildCheck({ out, root }),
      /needs research\/results\/unseen_year\.json\. research\/README\.md says how/,
    );
    assert.equal(existsSync(path.join(out, "numbers.json")), false);
  },
);

test("the main site's build calls ours", async () => {
  assert.match(await read("sites", "main", "build.mjs"), /await buildCheck\(\{ out: path\.join\(out, "check"\) \}\);/);
});

test("the page links only to research files that the build puts there", async () => {
  const linked = [
    ...(await read("sites", "main", "check", "index.html")).matchAll(/href="results\/([^"]+)\.json"/g),
  ].map(([, name]) => name);
  assert.ok(linked.length > 4);
  assert.deepEqual(
    linked.filter((name) => !RESULTS.includes(name)),
    [],
    'a build with "--strict" would end with an error',
  );
  assert.deepEqual(
    RESULTS.filter((name) => !linked.includes(name)),
    [],
    "whoever reads a number can open its file",
  );
});

test("the formulas for Excel give what the main page says", { skip: NEEDS_DATA }, async () => {
  const { recipe } = await numbersNow();
  assert.deepEqual(
    recipe.files.map(({ year }) => year),
    SOURCES.filter(({ joint }) => joint === "knee")
      .map(({ year }) => year.replace("-", "/"))
      .toSorted(),
  );
  const total = (what) => recipe.files.reduce((sum, file) => sum + file[what], 0);
  assert.equal(total("people"), facts["example-people"].value);
  assert.equal(total("can"), facts["example-can"].value);
  assert.match(recipe.people, /^=COUNTIFS\((?:[A-Z]+:[A-Z]+,[^,]+,?)+\)$/);
  assert.ok(recipe.can.startsWith(recipe.people.slice(0, -1)), "the second formula asks the same and one thing more");
  const quality = JSON.parse(await read("research", "results", "quality.json"));
  assert.match(
    quality.in_plain_words.join(" "),
    new RegExp(`\\b${recipe.twice} first operations are in the files of two years and count twice\\.`),
  );
});

test(
  "a year whose columns stand elsewhere stops the build, because one formula has to fit all",
  { skip: NEEDS_DATA },
  async (t) => {
    const root = await projectWithout(t);
    const newest = path.join(root, "data", "raw", SOURCES.findLast(({ joint }) => joint === "knee").file);
    const lines = (await readFile(newest, "utf8")).trimEnd().split("\r\n");
    await writeFile(newest, `${lines.map((line, i) => `${i === 0 ? "New" : "1"},${line}`).join("\r\n")}\r\n`);
    await assert.rejects(numbersNow({ root }), /The knee files have their columns in different places/);
  },
);

test("the words on the page for the list of who was asked are the ones the main page uses", async () => {
  const [asked, page] = await Promise.all([
    read("shared", "ui", "asked.js"),
    read("sites", "main", "check", "index.html"),
  ]);
  const [, title] = /title: t`([^`]+)`/.exec(asked);
  assert.ok(page.includes(`"${title}"`), title);
});
