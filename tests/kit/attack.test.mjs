// One test for each hole that the attacks in review/attack.md found and that could be closed in the kit.
// Every one of them failed with the kit as it was then.

import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { after, before, test } from "node:test";
import { FEWEST_PEOPLE, ofHundred } from "../../kit/lib/answer.js";
import { fromTableFile, toTableFile } from "../../kit/lib/bytes.js";
import { catalogueHash } from "../../kit/lib/catalogue.js";
import { addUp, toCounts } from "../../kit/lib/hide.js";
import { guessesRight } from "../../kit/lib/noise.js";
import { openRegion } from "../../kit/lib/open.js";
import { countedBehind } from "../../kit/lib/own.js";
import { withFewPeople, withOneAnswer } from "../../kit/lib/totals.js";
import { Clinics, CLINICS } from "./clinics.mjs";

/** A document as one line for each paragraph, so that it doesn't matter where its lines break. */
const documentAt = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), "utf8").replace(/\r?\n(?!\r?\n|[-|#]) */g, " ");
const README = documentAt("kit/README.md"), FOR_HOSPITALS = documentAt("docs/FOR-HOSPITALS.md");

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

test("a desk whose folder comes late must not be left out of a second round, and everybody who could do it is told", async () => {
  // Four clinics publish in time. The one who packs says that the folder of the fourth never came.
  const [headings, ...rows] = clinics.read("west/answers.csv").toString().trim().split("\n"), east = rows.slice(0, 90).map((row) => row.replace("WEST", "EAST"));
  clinics.write("east.csv", [headings, ...east].join("\n"));
  const round = (name, all) => {
    for (const clinic of all) clinics.must("keys", "--code", clinic.toUpperCase(), "--name", `${clinic} clinic`, "--out", `${name}/${clinic}`);
    clinics.must("roster", "--region", "eyes", "--name", "Eyes", "--catalogue", "catalogue.json", "--out", `${name}.json`, ...all.map((clinic) => `${name}/${clinic}/desk.public.json`));
    for (const clinic of all) clinics.must(...clinics.publishing(clinic, { private: `${name}/${clinic}/desk.private.json`, roster: `${name}.json`, site: `${name}-site`, answers: clinic === "east" ? "east.csv" : `${clinic}/answers.csv` }));
    return toCounts(addUp(all.map((clinic) => fromTableFile(clinics.read(`${name}-site`, clinic, "tables", "infection.bin")))));
  };
  const first = round("first", [...CLINICS, "east"]), second = round("second", CLINICS);
  const counted = east.filter((row) => row.includes("first eye")), infected = counted.filter((row) => row.endsWith(",Yes")).length;
  assert.deepEqual(first.map((people, cell) => people - second[cell]), [infected, counted.length - infected], "what is left is the table of the fourth, without any key");

  rmSync(clinics.at("first-site", "east"), { recursive: true });
  refuses(clinics.bundling({ roster: "first.json", site: "first-site" }), /Missing:\n {2}east clinic \(EAST\).*ask that desk itself whether it ever ran "publish" with this roster\. Only if it never did/s);
  assert.match(README, /\*\*It has, or nobody knows\.\*\* Then the others must not start again without it\./);
  assert.match(FOR_HOSPITALS, /ask it whether it has published\..* If it has, they must not/);
});

test("whoever wants to correct a table hears that a new edition shows the correction, too", () => {
  const [headings, first, ...rest] = clinics.read("north/answers.csv").toString().trim().split("\n");
  clinics.write("corrected.csv", [headings, first.replace(/,No$/, ",Yes"), ...rest].join("\n"));
  refuses(clinics.publishing("north", { answers: "corrected.csv" }), /A new edition shows the same, if every desk has published this one: the old total minus the new one\. Then let it stand/);
  assert.match(README, /\*\*A patient wants to be taken out\.\*\*/);
  assert.match(FOR_HOSPITALS, /Nobody can be taken out later/);
});

test("a group that is large enough but gave only one answer is named, because everybody in it is found out", () => {
  const layout = { traits: [{ name: "anxious", bins: ["yes", "no", "?"] }], levels: ["worse", "same", "better"] };
  const others = [0, 10, 10, 0, 10, 10, 0, 10, 10]; // nobody of them got worse
  const total = (cells) => ({ question: { id: "walk" }, layout, counts: Object.assign([...others], cells) });
  const [worseAndAnxious, worseAndNot, worseAndSaidNothing] = [0, 3, 6];
  const allAnxious = total({ [worseAndAnxious]: 8 }), mixed = total({ [worseAndAnxious]: 8, [worseAndNot]: 6 }), silent = total({ [worseAndSaidNothing]: 8 });
  assert.deepEqual(withOneAnswer([allAnxious, mixed, silent, total({})]), [allAnxious], "all eight who got worse were anxious. That eight said nothing is no answer");
  assert.deepEqual(withFewPeople([allAnxious]), [], "the rule of six finds nothing wrong with it");
  assert.deepEqual(withOneAnswer([total({ [worseAndAnxious]: 5 })]), [], "five are too few anyway, and named for that");
  assert.deepEqual(withOneAnswer([total({ [worseAndAnxious]: 5 })], 5), [total({ [worseAndAnxious]: 5 })], "unless a region chose another number");
  assert.match(clinics.must(...clinics.bundling(), "--smallest", "2"), /^In (\d) of 3 totals, .*\n.*\n.*\n\nIn \d of 3 totals, everybody in some groups of 2 people or more gave the same answer: ".*"\.\nWhoever knows that somebody belongs to such a group/m);
  assert.match(README, /A group can be large enough and still give everybody in it away/);
});

test("a false table that contradicts the desks' own figures is noticed", async (t) => {
  // All three clinics give figures of their own. West then says that everybody in the whole region can read
  // easily. The number of people stays the same in every group, so nothing looks odd in the sum itself.
  const open = new Clinics().publishAll({ "own-figures": true });
  t.after(open.remove);
  const { layout, counts } = await (await openRegion(async (file) => new Uint8Array(open.read("site", file)))).total("read");
  const table = fromTableFile(open.read("site", "west", "tables", "read.bin")), levels = layout.levels.length, best = layout.counted.at(-1);
  counts.forEach((people, cell) => {
    table[cell] -= people;
    table[cell - (cell % levels) + best] += people;
  });
  open.write("site/west/tables/read.bin", toTableFile(table));
  await open.resign("site", "west");
  open.repack("site");
  assert.match(open.must("combine", "site", "--question", "read"), /everyone +100 of 100/, "one desk of three decided that");
  const { status, out } = open.run("verify", "site");
  assert.equal(status, 1);
  assert.match(out, /^ {2}PROBLEM +"read": added up, 285 of 285 people gave an answer that counts\. By the desks' own figures it can only be 2\d\d to 2\d\d\. At least one desk's hidden table holds something else than it says in the open\.$/m);
  assert.match(README, /one false table is enough to make the total say anything/);
  assert.match(FOR_HOSPITALS, /One false table can make the total say anything/);
});

test("no honest desk is ever accused, however its figures were rounded", () => {
  for (let people = FEWEST_PEOPLE; people <= 250; people += 1) {
    for (let can = 0; can <= people; can += 1) {
      const limit = countedBehind({ read: { people: Math.round(people / 5) * 5, of100: ofHundred(can / people) } }, "read");
      assert.ok(limit.least <= can && can <= limit.most, `${can} of ${people} people, but the check allows only ${limit.least} to ${limit.most}`);
    }
  }
});

test("whoever packs a region hears it, too, when random numbers might pass for a total", async (t) => {
  const own = new Clinics().publishAll();
  t.after(own.remove);
  assert.doesNotMatch(own.must(...own.bundling()), /nobody can tell for sure/);
  const file = "site/west/tables/infection.bin"; // two cells, and random numbers in there often look like counts
  own.write(file, toTableFile(fromTableFile(own.read(file)).map((number) => number + 20_000)));
  await own.resign("site", "west");
  assert.match(own.must(...own.bundling()), /and checked that they add up\.\n"infection": with so few cells and such large counts, nobody can tell for sure that no random numbers are left\.\n/);
});

test("noise that hides next to nobody does not pass in silence", (t) => {
  const facts = JSON.parse(readFileSync(new URL("../../shared/catalogue/facts.json", import.meta.url), "utf8"));
  for (const noise of [5, 10, 20]) assert.equal(ofHundred(guessesRight(noise, 20)), facts[`noise-${noise}-guess`].value, "as in the README's table, for 20 questions");
  assert.deepEqual([guessesRight(0, 20), Math.round(100 * guessesRight(1000, 1))], [1, 50], "always without noise, and like a coin with very much of it");

  const weak = new Clinics().publishAll({ noise: 1 });
  t.after(weak.remove);
  assert.match(weak.must(...weak.bundling()), /somebody who knows everybody else's answers still guesses right 81 of 100 times\nwhether one person took part, if that person answered all 3 questions\./);
  assert.match(README, /`bundle` tells you how often this guess is right with your own questions/);
});

test("the first look asks people to read the list number out, not to share a screen with their own counts on it", () => {
  refuses(clinics.publishing("north", { list: null }), /for example in a video call\. Read it out\. Don't share your screen: the\ncounts above are for nobody but you\./);
  assert.match(README, /Read it out, and don't share the screen: it also shows the desk's own counts\./);
});

test("the documents say what a public file about the same people makes of an exact total", () => {
  assert.match(README, /A hidden table can count every one of them\. But the exact total is public, and next to a public file about the same people it can undo the blanks\./);
  assert.match(README, /- \*\*A public file about the same people\.\*\* It shows who is in each group, record by record/);
  assert.match(FOR_HOSPITALS, /on who knows whom, and on what else is public about the same patients/);
});

test("a desk's own figure close to 0 or 100 can be about one person, and the README says so", () => {
  assert.deepEqual(countedBehind({ read: { people: 35, of100: 3 } }, "read"), { least: 1, most: 1 });
  assert.match(README, /Of 35 people, "3 of 100" is exactly one\. The kit does not hold such figures back/);
});

test("the documents say who else can work together, and what packing a region can't find out", () => {
  assert.match(README, /A company that handles the questionnaires of several hospitals counts as all of them, because it has their answers\./);
  assert.match(FOR_HOSPITALS, /Nothing stops all the others together, or one company that handles all their questionnaires\./);
  assert.match(README, /It can't tell whether a desk counted honestly\./);
});

test("two readers can be shown two versions, both of them sound, and the README says how to notice", async () => {
  clinics.copy("site", "other-version");
  const table = fromTableFile(clinics.read("other-version/west/tables/read.bin"));
  table[0] += 20; // twenty people more in one cell, signed by the same desk for the same list
  clinics.write("other-version/west/tables/read.bin", toTableFile(table));
  await clinics.resign("other-version", "west");
  clinics.must(...clinics.bundling({ site: "other-version" }));
  for (const site of ["site", "other-version"]) assert.match(clinics.must("verify", site), /Everything that can be checked from outside is in order/);
  assert.match(README, /- \*\*Two versions for two readers\.\*\* .* To notice that, compare the SHA-256 of `region\.json` with another reader's\./);
});

test("the kit's review report says what these attacks left open", () => {
  const report = documentAt("docs/KIT-REVIEW.md");
  assert.match(report, /## A second look, from outside/);
  assert.match(report, /- A hospital that has published must not be left out of a second round\./);
  assert.match(report, /- Exact totals can give people away, even more so next to a public file about the same patients\./);
  assert.match(report, /One false table is enough to make a total say anything\./);
});
