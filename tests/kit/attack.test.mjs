// One test for each hole that the attacks in review/attack.md found and that could be closed in the kit.
// Every one of them failed with the kit as it was then.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { after, before, test } from "node:test";
import { Clinics, CLINICS } from "./clinics.mjs";

let clinics;
before(() => { clinics = new Clinics().publishAll(); });
after(() => clinics.remove());

/** A command that has to fail with a message a person can act on. */
function refuses(args, message) {
  const { status, problem } = clinics.run(...args);
  assert.equal(status, 1, `${args[0]} should have refused`);
  assert.match(problem, message);
}

/** Writes a changed catalogue. Whoever makes the list hands it to the desks together with the list. */
function catalogueWith(file, change) {
  const catalogue = clinics.json("catalogue.json");
  change(catalogue.questions);
  clinics.write(file, catalogue);
  return file;
}
const listing = (catalogue, desks = CLINICS) => ["roster", "--region", "eyes", "--name", "Eyes", "--catalogue", catalogue, "--out", `list-${catalogue}`, ...desks.map((clinic) => `${clinic}/desk.public.json`)];

test("a question that leaves out too many desks is refused, because its total would be somebody's own table", async () => {
  const lonely = catalogueWith("lonely.json", ([read]) => { read.leaveOut = ["NORTH", "SOUTH"]; });
  const pair = catalogueWith("pair.json", ([read]) => { read.leaveOut = ["N"]; });
  refuses(listing(lonely), /^The question "read" counts only 1 of 3 desks: west clinic \(WEST\)\..*Leave the others out as well, or/s);
  refuses(listing(pair), /^The question "read" counts only 2 of 3 desks: south clinic \(SOUTH\) and west clinic \(WEST\)\./);

  // Whoever makes the list can use another program. Then the desk itself refuses, before anything is written.
  const { catalogueHash } = await import("../../kit/lib/catalogue.js");
  clinics.write("forged.json", { ...clinics.json("roster.json"), catalogue: await catalogueHash(clinics.json(lonely)) });
  refuses(clinics.publishing("west", { roster: "forged.json", catalogue: lonely, site: "lonely" }), /^The question "read" counts only 1 of 3 desks/);
  assert.ok(!existsSync(clinics.at("lonely")), "not a single file left the desk");

  clinics.must(...listing(catalogueWith("nobody.json", ([read]) => { read.leaveOut = CLINICS.map((clinic) => clinic.toUpperCase()); })));
});

test("the same answers can't be counted twice with other desks left out, because the difference would be a desk's table", () => {
  clinics.keys("east");
  const four = [...CLINICS, "east"], again = (leaveOut) => (questions) => { questions.push({ ...questions[0], id: "read-2", leaveOut }); };
  refuses(listing(catalogueWith("twice.json", again(["NORTH"])), four), /^The questions "read" and "read-2" count the same answers, but not at the same desks\. .* the answers from north clinic \(NORTH\)\./);
  clinics.must(...listing(catalogueWith("alike.json", again([])), four));
});
