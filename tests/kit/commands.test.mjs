// The kit's commands on three made-up clinics: what works, and what they refuse and why.

import assert from "node:assert/strict";
import { cpSync, readdirSync } from "node:fs";
import { after, before, test } from "node:test";
import { CLINICS, Clinics } from "./clinics.mjs";

let clinics;
before(() => { clinics = new Clinics().publishAll(); });
after(() => clinics.remove());

/** A command that has to fail with a message a person can act on, and without a stack trace. */
function refuses(args, message) {
  const { status, problem } = clinics.run(...args);
  assert.equal(status, 1, `${args[0]} should have refused`);
  assert.match(problem, message);
  assert.doesNotMatch(problem, /\n\s+at |node:internal/);
}

const answersOf = (clinic) => clinics.read(clinic, "answers.csv").toString();

test("a published region holds what the README says, and nothing private", () => {
  const files = readdirSync(clinics.at("site"), { recursive: true }).map((file) => file.replaceAll("\\", "/"));
  for (const file of ["region.json", "catalogue.json", "bundles/read.bin", "bundles/read.json", "north/desk.json", "north/own.json", "north/tables/infection.bin"]) {
    assert.ok(files.includes(file), `${file} is there`);
  }
  assert.deepEqual(files.filter((file) => /private/.test(file)), []);
  const { agree, sign, noise } = clinics.json("north/desk.private.json");
  for (const file of files.filter((name) => /\.json$/.test(name))) {
    const text = clinics.read("site", file).toString();
    for (const secret of [agree.private, sign.private, noise]) assert.ok(!text.includes(secret), `${file} holds no secret`);
  }
});

test("publishing the same answers again changes nothing", () => {
  const files = readdirSync(clinics.at("site/north"), { recursive: true }).filter((file) => /\./.test(file));
  const earlier = files.map((file) => clinics.read("site/north", file));
  clinics.must(...clinics.publishing("north"));
  files.forEach((file, i) => assert.deepEqual(clinics.read("site/north", file), earlier[i], file));
  assert.match(clinics.must("verify", "site"), /Everything that can be checked from outside is in order/);
});

test("other answers under the same edition are refused, and nothing is written", () => {
  const [headings, ...rows] = answersOf("north").split("\n");
  clinics.write("north/one-less.csv", [headings, ...rows.slice(1)].join("\n"));
  refuses(clinics.publishing("north", { answers: "north/one-less.csv", site: "elsewhere" }), /has already published other answers under this edition.*Ask for a new roster/s);
  assert.throws(() => readdirSync(clinics.at("elsewhere")), "no file of the refused edition");
  assert.match(clinics.must("verify", "site"), /in order/);
});

test("the same answers under a new edition give other tables", () => {
  clinics.roster("next.json");
  clinics.must(...clinics.publishing("north", { roster: "next.json", site: "next" }));
  assert.notDeepEqual(clinics.read("next/north/tables/read.bin"), clinics.read("site/north/tables/read.bin"));
});

test("another catalogue is refused, even under the edition's own name", () => {
  const catalogue = clinics.json("catalogue.json");
  catalogue.questions[0].traits.reverse();
  clinics.write("other-catalogue.json", catalogue);
  refuses(clinics.publishing("north", { catalogue: "other-catalogue.json" }), /not the catalogue the region agreed on/);

  // Somebody makes a roster that keeps the edition's name but has the other catalogue.
  clinics.must("roster", "--region", "eyes", "--name", "Eye clinics", "--catalogue", "other-catalogue.json", "--out", "forged.json", ...CLINICS.map((clinic) => `${clinic}/desk.public.json`));
  clinics.write("forged.json", { ...clinics.json("forged.json"), epoch: clinics.json("roster.json").epoch });
  refuses(clinics.publishing("north", { catalogue: "other-catalogue.json", roster: "forged.json" }), /already published other answers under this edition/);
});

test("a roster with somebody else's key in it is refused", () => {
  const roster = clinics.json("roster.json");
  roster.desks[0].agree = clinics.json("west/desk.public.json").agree;
  clinics.write("swapped.json", roster);
  refuses(clinics.publishing("north", { roster: "swapped.json" }), /other keys for NORTH than your private file.*Do not publish/s);
  roster.desks.shift();
  clinics.write("without.json", roster);
  refuses(clinics.publishing("north", { roster: "without.json" }), /is not in this roster/);
});

test("nobody publishes before the desks have compared the list number", () => {
  const { problem } = clinics.run(...clinics.publishing("north", { list: null, site: "unasked" }));
  assert.match(problem, /^Nothing is published yet\. First make sure that every desk has the same list/);
  assert.match(problem, /SOUTH +([0-9a-f]{4} ){5} south clinic/);
  assert.match(problem, /Totals: +exact, without noise/);
  const [, shown] = problem.match(/--list "([0-9a-f ]{49})"/);
  assert.equal(shown.replaceAll(" ", ""), clinics.listNumber("roster.json"));
  clinics.must(...clinics.publishing("north", { list: shown.toUpperCase() }));

  // One clinic is given a list in which the keys of all the others are false.
  for (const name of ["false-south", "false-west"]) clinics.must("keys", "--code", name.slice(6).toUpperCase(), "--name", `${name.slice(6)} clinic`, "--out", name);
  const roster = clinics.json("roster.json");
  roster.desks = roster.desks.map((desk) => (desk.code === "NORTH" ? desk : { ...desk, ...clinics.json(`false-${desk.code.toLowerCase()}`, "desk.public.json") }));
  clinics.write("false.json", roster);
  refuses(clinics.publishing("north", { roster: "false.json", site: "unasked", list: clinics.listNumber("roster.json") }), /another list number than the one you gave.*Do not publish/s);
  assert.throws(() => readdirSync(clinics.at("unasked")), "not a single file left the desk");
});

test("a desk does not publish behind a list that can't hide it", () => {
  const roster = clinics.json("roster.json");
  const north = roster.desks.find(({ code }) => code === "NORTH");
  const tooFew = { ...roster, desks: [north, roster.desks.find(({ code }) => code === "SOUTH")] };
  const twice = { ...roster, desks: [north, north, north] };
  for (const [name, list, expected] of [["few", tooFew, /at least 3 desks, and this list has 2/], ["twice", twice, /north clinic and north clinic have the same code/]]) {
    clinics.write(`${name}.json`, list);
    refuses(clinics.publishing("north", { roster: `${name}.json`, site: `${name}-site` }), expected);
    assert.throws(() => readdirSync(clinics.at(`${name}-site`)), "not a single file left the desk");
  }
});

test("a private key file never gets into the site", () => {
  cpSync(clinics.at("north/desk.private.json"), clinics.at("site/north/desk.private.json"));
  refuses(clinics.publishing("north", { private: "site/north/desk.private.json" }), /lies inside site, the folder that gets published/);
  refuses(clinics.bundling(), /looks like a private key file/);
  clinics.must(...clinics.publishing("north")); // the clinic's real file still works
  clinics.write("site/north/desk.private.json", "");
  refuses(clinics.bundling(), /Take it out of the folder/);
  readdirSync(clinics.at("site/north")).filter((file) => file.includes("private")).forEach((file) => clinics.drop(`site/north/${file}`));
  clinics.must(...clinics.bundling());
});

test("answers that belong to another desk are refused", () => {
  refuses(clinics.publishing("north", { answers: "south/answers.csv" }), /rows of answers\.csv belong to other desks, such as "SOUTH"/);
});

test("files a spreadsheet saves count the same, and broken ones are explained", () => {
  clinics.roster("spreadsheet.json");
  const publish = (answers) => clinics.publishing("west", { roster: "spreadsheet.json", site: "spreadsheet", answers });
  clinics.write("west/excel.csv", `\ufeff${answersOf("west").replaceAll("\n", "\r\n")}`);
  clinics.must(...publish("west/answers.csv"));
  clinics.must(...publish("west/excel.csv")); // other counts would be refused as a change

  clinics.write("west/short.csv", answersOf("west").replace(/,No\n/, "\n"));
  refuses(publish("west/short.csv"), /Row \d+ of the CSV has 10 values, but the first line names 11 columns/);
  clinics.write("west/semicolons.csv", answersOf("west").replaceAll(",", ";"));
  refuses(publish("west/semicolons.csv"), /has no column "Operation"/);
  clinics.write("west/latin.csv", Buffer.from("Clinic,Operation\nWEST,\xe9\n", "latin1"));
  refuses(publish("west/latin.csv"), /not in UTF-8. Save it again as "CSV UTF-8"/);
  clinics.write("west/empty.csv", "");
  refuses(publish("west/empty.csv"), /The CSV is empty/);
  refuses(publish("west/nowhere.csv"), /The file with the answers is not there/);
});

test("a roster needs three different desks and their shared files", () => {
  const roster = (...files) => ["roster", "--region", "eyes", "--name", "Eyes", "--catalogue", "catalogue.json", "--out", "no.json", ...files];
  refuses(roster("north/desk.public.json", "south/desk.public.json"), /at least 3 desks, and this list has 2/);
  refuses(roster("north/desk.private.json", "south/desk.public.json", "west/desk.public.json"), /private key file. Never pass it on/);
  refuses(roster("north/desk.public.json", "north/desk.public.json", "west/desk.public.json"), /have the same code/);
  refuses(roster("catalogue.json", "south/desk.public.json", "west/desk.public.json"), /names no format, but this kit reads "outcome-desk\/1"/);
  refuses([...roster(...CLINICS.map((clinic) => `${clinic}/desk.public.json`)), "--noise", "a lot"], /--noise is a number of people/);
});

test("bundling waits for every desk and names the missing ones", () => {
  clinics.roster("late.json");
  clinics.must(...clinics.publishing("north", { roster: "late.json", site: "late" }));
  refuses(clinics.bundling({ roster: "late.json", site: "late" }), /Not every desk has published yet. Missing:\n {2}south clinic \(SOUTH\).*\n {2}west clinic \(WEST\)/);
});

test("mistakes at the keyboard get an answer that helps", () => {
  refuses(["pubish"], /There is no command "pubish". There are: keys, roster/);
  refuses(["keys", "--code", "NORTH"], /--name is missing: the name of this desk/);
  refuses(["keys", "--code", "a b", "--name", "x", "--out", "x"], /can't be a desk's code/);
  refuses(["keys", "--code", "NORTH", "--name", "north clinic", "--out", "north"], /is already there, and new keys would not fit/);
  refuses(["verify"], /Say what to check/);
  refuses(["verify", "nowhere"], /There is no folder nowhere/);
  refuses(["verify", "--fast", "site"], /Unknown option '--fast'. Add --help/);
  refuses(["combine", "site", "--question", "reed"], /no question "reed". It has: read, steps, infection/);
  refuses(["combine", "site", "--question", "read", "--with", "drives=yes"], /does not fit this question. It can be asked with now=\.\.\., conditions=/);
  refuses(["combine", "site", "--question", "steps", "--with", "drives=maybe"], /"maybe" is not an answer for "drives". It can be yes, no/);
  for (const command of ["keys", "roster", "publish", "bundle", "verify", "combine"]) assert.match(clinics.must(command, "--help"), new RegExp(`node desk\\.mjs ${command}`));
});

test("the example in kit/example runs from start to end", () => {
  const { status, out } = clinics.example();
  assert.equal(status, 0);
  assert.match(out, /Everything that can be checked from outside is in order/);
  assert.match(out, /everyone +\d+ of 100/);
});
