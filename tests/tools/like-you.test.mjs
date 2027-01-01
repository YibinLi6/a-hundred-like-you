// docs/WHY-PEOPLE-LIKE-YOU.md and research/results/like-you.json say how often the number for people like you is another
// than everyone's. Both are counted here once more from the records.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { count, DOCUMENT, documentOf, RESULTS } from "../../research/like-you.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";
import { NEEDS_DATA } from "../needs.mjs";

test("the results and the document are what the records give", { skip: NEEDS_DATA }, async () => {
  const counted = await count();
  assert.deepEqual(await readJson(RESULTS), JSON.parse(JSON.stringify(counted)));
  assert.equal((await readFile(DOCUMENT, "utf8")).replaceAll("\r\n", "\n"), documentOf(counted));
  assert.deepEqual(counted.regionsLeftOut, [], "the page leaves no region out, and neither does this");
});

test("everyone's number is the one in our facts, and the page stays short", { skip: NEEDS_DATA }, async () => {
  const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
  const { questions } = await readJson(RESULTS);
  assert.equal(questions.find(({ id }) => id === "knee-kneel").everyone, facts["knee-kneel-everyone"].value);
  assert.ok((await readFile(DOCUMENT, "utf8")).trimEnd().split("\n").length <= 60, "the page stays short");
});
