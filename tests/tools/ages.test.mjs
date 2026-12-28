// ages.json, what it was at each age, against the count of a statistician who used none of our code.

import assert from "node:assert/strict";
import { before, test } from "node:test";
import { AGES } from "../../shared/count/ages.js";
import { agesFile } from "../../tools/ages.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";
import { NEEDS_DATA } from "../needs.mjs";

const skip = NEEDS_DATA;
let ours;
before(async () => {
  if (!skip) ours = JSON.parse(await agesFile(await readJson(inRoot("shared", "catalogue", "catalogue.json"))));
});

test("every figure by age is the one that the statistician counted", { skip }, async () => {
  const theirs = await readJson(inRoot("research", "recount", "results", "age.json"));
  assert.deepEqual(ours.groups, theirs["every group at each age"]);
  assert.deepEqual(
    ours.unknown,
    Object.fromEntries(
      Object.entries(theirs["age not given, of 100"]).map(([joint, of100]) => [joint, Math.round(of100)]),
    ),
  );
  assert.deepEqual(
    ours.ages,
    AGES.map(({ id }) => id),
  );
});

test("no figure by age is about fewer than 100 people, and a group without any is not in the file", { skip }, () => {
  for (const [question, groups] of Object.entries(ours.groups))
    for (const [name, ages] of Object.entries(groups)) {
      assert.ok(ages.length === AGES.length && ages.some(Boolean), `${question}, ${name}`);
      for (const [people, can] of ages.filter(Boolean))
        assert.ok(people >= 100 && can >= 0 && can <= people, `${question}, ${name}: ${can} of ${people}`);
    }
});
