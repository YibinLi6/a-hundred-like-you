// One test for each hole that the attacks in review/attack.md found and that could be closed in the kit.
// Every one of them failed with the kit as it was then.

import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { after, before, test } from "node:test";
import { FEW, FEWEST_PEOPLE, ofHundred } from "../../kit/lib/answer.js";
import { fromTableFile, toTableFile } from "../../kit/lib/bytes.js";
import { catalogueHash, parseCatalogue } from "../../kit/lib/catalogue.js";
import { parseCsv } from "../../kit/lib/csv.js";
import { addUp, toCounts } from "../../kit/lib/hide.js";
import { guessesRight } from "../../kit/lib/noise.js";
import { openRegion } from "../../kit/lib/open.js";
import { ownFigures } from "../../kit/lib/own.js";
import { countedBehind } from "../../kit/lib/own-check.js";
import { withFewPeople, withOneAnswer } from "../../kit/lib/totals.js";
import { Clinics, CLINICS } from "./clinics.mjs";

/** A document as one line for each paragraph, so that it doesn't matter where its lines break. */
const documentAt = (file) =>
  readFileSync(new URL(`../../${file}`, import.meta.url), "utf8").replace(/\r?\n(?!\r?\n|[-|#]) */g, " ");
const README = documentAt("kit/README.md"),
  FOR_HOSPITALS = documentAt("docs/FOR-HOSPITALS.md");

let clinics;
before(() => {
  clinics = new Clinics().publishAll();
});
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
const listing = (catalogue, desks = CLINICS) => [
  "roster",
  "--region",
  "eyes",
  "--name",
  "Eyes",
  "--catalogue",
  catalogue,
  "--out",
  `list-${catalogue}`,
  ...desks.map((clinic) => `${clinic}/desk.public.json`),
];

test("a question that leaves out too many desks is refused, because its total would be somebody's own table", async () => {
  const lonely = catalogueWith("lonely.json", ([read]) => {
    read.leaveOut = ["NORTH", "SOUTH"];
  });
  const pair = catalogueWith("pair.json", ([read]) => {
    read.leaveOut = ["N"];
  });
  refuses(
    listing(lonely),
    /^The question "read" counts only 1 of 3 desks: west clinic \(WEST\)\..*Leave the others out as well, or/s,
  );
  refuses(
    listing(pair),
    /^The question "read" counts only 2 of 3 desks: south clinic \(SOUTH\) and west clinic \(WEST\)\./,
  );

  // Whoever makes the list can use another program. Then the desk itself refuses, before anything is written.
  clinics.write("forged.json", {
    ...clinics.json("roster.json"),
    catalogue: await catalogueHash(clinics.json(lonely)),
  });
  refuses(
    clinics.publishing("west", { roster: "forged.json", catalogue: lonely, site: "lonely" }),
    /^The question "read" counts only 1 of 3 desks/,
  );
  assert.ok(!existsSync(clinics.at("lonely")), "not a single file left the desk");

  clinics.must(
    ...listing(
      catalogueWith("nobody.json", ([read]) => {
        read.leaveOut = CLINICS.map((clinic) => clinic.toUpperCase());
      }),
    ),
  );
});

test("the same answers can't be counted twice with other desks left out, because the difference would be a desk's table", () => {
  clinics.keys("east");
  const four = [...CLINICS, "east"],
    again = (leaveOut) => (questions) => {
      questions.push({ ...questions[0], id: "read-2", leaveOut });
    };
  refuses(
    listing(catalogueWith("twice.json", again(["NORTH"])), four),
    /^The questions "read" and "read-2" count the same answers, but not at the same desks\. .* the answers from north clinic \(NORTH\)\./,
  );
  clinics.must(...listing(catalogueWith("alike.json", again([])), four));
});

test("a desk whose folder comes late must not be left out of a second round, and everybody who could do it is told", async () => {
  // Four clinics publish in time. The one who packs says that the folder of the fourth never came.
  const [headings, ...rows] = clinics.read("west/answers.csv").toString().trim().split("\n"),
    east = rows.slice(0, 90).map((row) => row.replace("WEST", "EAST"));
  clinics.write("east.csv", [headings, ...east].join("\n"));
  const round = (name, all) => {
    for (const clinic of all)
      clinics.must("keys", "--code", clinic.toUpperCase(), "--name", `${clinic} clinic`, "--out", `${name}/${clinic}`);
    clinics.must(
      "roster",
      "--region",
      "eyes",
      "--name",
      "Eyes",
      "--catalogue",
      "catalogue.json",
      "--out",
      `${name}.json`,
      ...all.map((clinic) => `${name}/${clinic}/desk.public.json`),
    );
    for (const clinic of all)
      clinics.must(
        ...clinics.publishing(clinic, {
          private: `${name}/${clinic}/desk.private.json`,
          roster: `${name}.json`,
          site: `${name}-site`,
          answers: clinic === "east" ? "east.csv" : `${clinic}/answers.csv`,
        }),
      );
    return toCounts(
      addUp(all.map((clinic) => fromTableFile(clinics.read(`${name}-site`, clinic, "tables", "infection.bin")))),
    );
  };
  const first = round("first", [...CLINICS, "east"]),
    second = round("second", CLINICS);
  const counted = east.filter((row) => row.includes("first eye")),
    infected = counted.filter((row) => row.endsWith(",Yes")).length;
  assert.deepEqual(
    first.map((people, cell) => people - second[cell]),
    [infected, counted.length - infected],
    "what is left is the table of the fourth, without any key",
  );

  rmSync(clinics.at("first-site", "east"), { recursive: true });
  refuses(
    clinics.bundling({ roster: "first.json", site: "first-site" }),
    /Missing:\n {2}east clinic \(EAST\).*ask that desk itself whether it ever ran "publish" with this roster\. Only if it never did/s,
  );
  assert.match(README, /\*\*It has, or nobody knows\.\*\* Then the others must not start again without it\./);
  assert.match(FOR_HOSPITALS, /ask it whether it has published\..* If it has, they must not/);
});

test("whoever wants to correct a table hears that a new edition shows the correction, too", () => {
  const [headings, first, ...rest] = clinics.read("north/answers.csv").toString().trim().split("\n");
  clinics.write("corrected.csv", [headings, first.replace(/,No$/, ",Yes"), ...rest].join("\n"));
  refuses(
    clinics.publishing("north", { answers: "corrected.csv" }),
    /A new edition shows the same, if every desk has published this one: the old total minus the new one\. Then let it stand/,
  );
  assert.match(README, /\*\*A patient wants to be taken out\.\*\*/);
  assert.match(FOR_HOSPITALS, /Nobody can be taken out later/);
});

test("a group that is large enough but gave only one answer is named, because everybody in it is found out", () => {
  const layout = { traits: [{ name: "anxious", bins: ["yes", "no", "?"] }], levels: ["worse", "same", "better"] };
  const others = [0, 10, 10, 0, 10, 10, 0, 10, 10]; // nobody of them got worse
  const total = (cells) => ({ question: { id: "walk" }, layout, counts: Object.assign([...others], cells) });
  const [worseAndAnxious, worseAndNot, worseAndSaidNothing] = [0, 3, 6];
  const allAnxious = total({ [worseAndAnxious]: 8 }),
    mixed = total({ [worseAndAnxious]: 8, [worseAndNot]: 6 }),
    silent = total({ [worseAndSaidNothing]: 8 });
  assert.deepEqual(
    withOneAnswer([allAnxious, mixed, silent, total({})]),
    [allAnxious],
    "all eight who got worse were anxious. That eight said nothing is no answer",
  );
  assert.deepEqual(withFewPeople([allAnxious]), [], "the rule of six finds nothing wrong with it");
  assert.deepEqual(withOneAnswer([total({ [worseAndAnxious]: 5 })]), [], "five are too few anyway, and named for that");
  assert.deepEqual(
    withOneAnswer([total({ [worseAndAnxious]: 5 })], 5),
    [total({ [worseAndAnxious]: 5 })],
    "unless a region chose another number",
  );
  assert.match(
    clinics.must(...clinics.bundling(), "--smallest", "2"),
    /^In (\d) of 3 totals, .*\n.*\n.*\n\nIn \d of 3 totals, everybody in some groups of 2 people or more gave the same answer: ".*"\.\nWhoever knows that somebody belongs to such a group/m,
  );
  assert.match(README, /A group can be large enough and still give everybody in it away/);
});

test("a false table that contradicts the desks' own figures is noticed, also where they hold one back", async (t) => {
  // All three clinics give figures of their own. West then says that everybody in the whole region can read
  // easily, and that everybody had an infection. Each clinic holds that figure back, because it had five or
  // fewer. The number of people stays the same in every group, so nothing looks odd in the sums themselves.
  const open = new Clinics().publishAll({ "own-figures": true });
  t.after(open.remove);
  const region = await openRegion(async (file) => new Uint8Array(open.read("site", file)));
  for (const id of ["read", "infection"]) {
    const { layout, counts } = await region.total(id);
    const table = fromTableFile(open.read("site", "west", "tables", `${id}.bin`)),
      levels = layout.levels.length,
      best = layout.counted.at(-1);
    counts.forEach((people, cell) => {
      table[cell] -= people;
      table[cell - (cell % levels) + best] += people;
    });
    open.write(`site/west/tables/${id}.bin`, toTableFile(table));
  }
  await open.resign("site", "west");
  open.repack("site");
  const read = open.must("combine", "site", "--question", "read");
  assert.match(read, /everyone +100 of 100/, "one desk of three decided that");
  assert.match(read, /^From one region nobody can see whether a desk made its numbers up\.$/m);
  const { status, out } = open.run("verify", "site");
  assert.equal(status, 1);
  assert.match(
    out,
    /^ {2}PROBLEM +"read": added up, 285 of 285 people gave an answer that counts\. By the desks' own figures it can only be 2\d\d to 2\d\d\. At least one desk's hidden table holds something else than it says in the open\.$/m,
  );
  assert.match(
    out,
    /^ {2}PROBLEM +"infection": added up, 296 of 296 people gave an answer that counts\. By the desks' own figures it can only be 0 to 15\./m,
  );
  assert.match(README, /one false table is enough to make its region's total say anything/);
  assert.match(FOR_HOSPITALS, /One false table can make its region's total say anything/);
});

test("no honest desk is ever accused, however its figures were rounded or held back", () => {
  const catalogue = parseCatalogue(
    readFileSync(new URL("../../kit/examples/eyes/catalogue.json", import.meta.url), "utf8"),
  );
  catalogue.questions = catalogue.questions.filter(({ id }) => id === "infection"); // two counts, those with one and those without
  for (let people = FEWEST_PEOPLE; people <= 250; people += 1) {
    for (let can = 0; can <= people; can += 1)
      for (const arePublic of [true, false]) {
        const { figures, heldBack } = ownFigures(catalogue, () => [can, people - can], "NORTH", { arePublic }),
          limit = countedBehind({ ...heldBack, ...figures }, "infection");
        assert.ok(
          limit.least <= can && can <= limit.most && limit.most - limit.least < 10,
          `${can} of ${people} people, but the check allows ${limit.least} to ${limit.most}`,
        );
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
  assert.match(
    own.must(...own.bundling()),
    /and checked that they add up\.\n"infection": with so few cells and such large counts, nobody can tell for sure that no random numbers are left\.\n/,
  );
});

test("noise that hides next to nobody does not pass in silence", (t) => {
  const facts = JSON.parse(readFileSync(new URL("../../shared/catalogue/facts.json", import.meta.url), "utf8"));
  for (const noise of [5, 10, 20])
    assert.equal(
      ofHundred(guessesRight(noise, 20)),
      facts[`noise-${noise}-guess`].value,
      "as in the README's table, for 20 questions",
    );
  assert.deepEqual(
    [guessesRight(0, 20), Math.round(100 * guessesRight(1000, 1))],
    [1, 50],
    "always without noise, and like a coin with very much of it",
  );

  const weak = new Clinics().publishAll({ noise: 1 });
  t.after(weak.remove);
  assert.match(
    weak.must(...weak.bundling()),
    /somebody who knows everybody else's answers still guesses right 81 of 100 times\nwhether one person took part, if that person answered all 3 questions, and 89 of 100 times at\na desk that gives figures of its own\./,
  );
  assert.match(weak.must("verify", "site"), /By agreement every total carries noise, about 1 person in each cell\./);
  assert.match(README, /`bundle` tells you how often this guess is right with your own questions/);
});

test("the first look asks people to read the list number out, not to share a screen with their own counts on it", () => {
  clinics.roster("first.json");
  refuses(
    clinics.publishing("north", { roster: "first.json", list: null, site: "first" }),
    /for example in a video call\. Read it out\. Don't share your screen: the\ncounts above are for nobody but you\./,
  );
  assert.match(README, /Read it out, and don't share the screen: it also shows the desk's own counts\./);
});

test("the documents say what a public file about the same people makes of an exact total", () => {
  assert.match(
    README,
    /A hidden table can count every one of them\. But an exact total next to a public file about the same people can undo the blanks\./,
  );
  assert.match(
    README,
    /- \*\*A public file about the same people\.\*\* It shows who is in each group, record by record/,
  );
  assert.match(FOR_HOSPITALS, /on who knows whom, and on what else is public about the same patients/);
});

test("a desk's own figure is held back if only five people or fewer are on one side of it, unless its records are public", async (t) => {
  assert.deepEqual(
    countedBehind({ read: { people: 35, of100: 3 } }, "read"),
    { least: 1, most: 1 },
    "such a figure can be about one person",
  );
  const open = new Clinics().publishAll({ "own-figures": true });
  t.after(open.remove);
  // Each of the three made-up clinics had one to three infections, and says before it publishes that nobody will read that.
  for (const [clinic, people] of [
    ["north", 105],
    ["south", 70],
    ["west", 120],
  ]) {
    const { figures, heldBack } = open.json("site", clinic, "own.json");
    assert.deepEqual(
      [Object.keys(figures), heldBack],
      [["read", "steps"], { infection: { people, few: "counted" } }],
      clinic,
    );
  }
  open.roster("next.json");
  const { out, problem } = open.run(
    ...open.publishing("north", { roster: "next.json", list: null, "own-figures": true, site: "first-look" }),
  );
  assert.match(problem, /^Nothing is published yet\./);
  assert.match(out, /^ {2}infection +106 +3 {2}held back$/m);
  assert.doesNotMatch(out, /^ {2}(read|steps) .*held back/m);
  assert.match(
    out,
    /^Held back: 1 of 3 figures, because only 5 people or fewer\ngave an answer that counts, or only 5 or fewer gave another one\.$/m,
  );
  assert.match(
    open.must("verify", "site"),
    /Everything that can be checked from outside is in order/,
    "nobody is accused of it",
  );

  // With the same answers a desk may publish again. Records that anybody can read keep nothing back.
  const all = open.must(
    ...open.publishing("north", { "own-figures": true, "records-are-public": true, site: "public" }),
  );
  assert.doesNotMatch(all, /Held back:|\d {2}held back/);
  const { figures, ...rest } = open.json("public/north/own.json");
  assert.deepEqual([figures.infection, Object.keys(rest)], [{ people: 105, of100: 3 }, ["format", "code", "epoch"]]);
});

test("a share before treatment with only five people or fewer on one side is held back alone", () => {
  const { columns, rows } = parseCsv(clinics.read("north/answers.csv").toString()),
    at = (name) => columns.get(name);
  const counted = rows.filter(
    (row) => row[at("Operation")] === "first eye" && row[at("Reading before")] && row[at("Reading after")],
  );
  counted.forEach((row, i) => {
    row[at("Reading before")] = i < 3 ? "easily" : "not at all";
  }); // three could read before
  clinics.write(
    "few-before.csv",
    [[...columns.keys()], ...rows].map((row) => row.map((value) => `"${value}"`).join()).join("\n"),
  );
  clinics.roster("few-before.json");
  const out = clinics.must(
    ...clinics.publishing("north", {
      roster: "few-before.json",
      answers: "few-before.csv",
      site: "few-before",
      "own-figures": true,
    }),
  );
  assert.match(out, /^ {2}read +104 +3 +77 {2}"before" held back$/m);
  assert.match(
    out,
    /^Held back: 1 of 3 figures and the share before treatment of 1 more, because only 5 people or fewer$/m,
  );
  const { figures, heldBack } = clinics.json("few-before/north/own.json");
  assert.deepEqual([figures.read, Object.keys(heldBack)], [{ people: 105, of100: 77 }, ["infection"]]);
});

test("the documents say which figures a desk holds back, that they are no secret, and when it may show all of them", () => {
  assert.match(README, /Of 35 people, "3 of 100" is exactly one\./);
  assert.match(
    README,
    new RegExp(
      `\\*\\*So \`publish\` holds some figures back\\.\\*\\* If only ${FEW} people or fewer gave an answer that counts, or only ${FEW} or fewer gave another one, the desk gives no figure`,
    ),
  );
  assert.match(
    README,
    /\*\*What is held back is not a secret\.\*\*.* The exact total minus the figures of all other clinics can show how many it was: with three clinics sometimes for certain, with ten or more hardly\. The clinic's other figures can show it, too, if several questions count the same column\./,
  );
  assert.match(
    README,
    /`--records-are-public` holds nothing back\. Use it only if anybody can already read these answers one by one/,
  );
  assert.match(
    FOR_HOSPITALS,
    /Without noise, all have to agree, and the kit holds it back if fewer than 30 patients answered, or if five or fewer are on one side\./,
  );
  const report = documentAt("docs/KIT-REVIEW.md");
  assert.match(report, /Now the kit holds a figure back if only five people or fewer are on one side of it\./);
  assert.match(report, /- With only a few desks, the exact total can still show what one of them holds back\./);
});

test("the documents say who else can work together, and what packing a region can't find out", () => {
  assert.match(
    README,
    /A company that handles the questionnaires of several hospitals counts as all of them, because it has their answers\./,
  );
  assert.match(
    FOR_HOSPITALS,
    /Nothing stops all the others together, or one company that handles all their questionnaires\./,
  );
  assert.match(README, /It can't tell whether a desk counted honestly\./);
});

test("two readers can be shown two versions, both of them sound, and the README says how to notice", async () => {
  clinics.copy("site", "other-version");
  const table = fromTableFile(clinics.read("other-version/west/tables/read.bin"));
  table[0] += 20; // twenty people more in one cell, signed by the same desk for the same list
  clinics.write("other-version/west/tables/read.bin", toTableFile(table));
  await clinics.resign("other-version", "west");
  clinics.must(...clinics.bundling({ site: "other-version" }));
  for (const site of ["site", "other-version"])
    assert.match(clinics.must("verify", site), /Everything that can be checked from outside is in order/);
  assert.match(
    README,
    /- \*\*Two versions for two readers\.\*\* .* To notice that, compare the SHA-256 of `region\.json` with another reader's\./,
  );
});

test("the kit's review report says what these attacks left open", () => {
  const report = documentAt("docs/KIT-REVIEW.md");
  assert.match(report, /## A second look: an attack/);
  assert.match(report, /- A hospital that has published must not be left out of a second round\./);
  assert.match(
    report,
    /- Exact totals can give people away, even more so next to a public file about the same patients\./,
  );
  assert.match(report, /One false table is enough to make its region's total say anything\./);
});
