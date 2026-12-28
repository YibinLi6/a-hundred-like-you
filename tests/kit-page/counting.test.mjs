// The page counts and hides with the kit itself. These tests make sure that what it shows, and the files
// it gives people, are worth the same as what the real commands make.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { parseCsv } from "../../kit/lib/csv.js";
import { unknownAnswers } from "../../kit/lib/unknown.js";
import { inTheirWords, parseWords } from "../../kit/lib/words.js";
import { catalogueFrom } from "../../sites/main/kit/js/your-file/catalogue.js";
import { answersAfter, columnsOf } from "../../sites/main/kit/js/your-file/columns.js";
import { answerFrom, jsonText, layoutOf, rowsToCount, tally } from "../../sites/main/kit/js/kit.js";
import { YourDesk } from "../../sites/main/kit/js/your-file/desk.js";
import { answersFor, sheetOf, tableOf, wordsForTheFile } from "../../sites/main/kit/js/your-file/table.js";
import { textOf } from "../../kit/lib/text-file.js";
import { rangeFor, worth } from "../../sites/main/kit/js/noise/range.js";
import { openPractice } from "../../sites/main/kit/js/three/practice.js";
import { quiet } from "../programs.mjs";
import { messyFile } from "./make-messy.mjs";
import { EXAMPLE } from "./refresh.mjs";

const DESK = path.join(EXAMPLE, "..", "..", "desk.mjs");
const example = (name) => readFileSync(path.join(EXAMPLE, name), "utf8");
const run = JSON.parse(readFileSync(new URL("../../sites/main/kit/data/run.json", import.meta.url), "utf8"));

test("three clinics: noise, noise, and then the very answer the kit's command gives", async () => {
  const clinics = ["NORTH", "SOUTH", "WEST"].map((code) => ({
    code,
    name: code,
    text: example(`made-up-${code.toLowerCase()}.csv`),
  }));
  const practice = await openPractice({
    catalogue: JSON.parse(example("catalogue.json")),
    questionId: "read",
    clinics,
  });
  for (const code of ["WEST", "NORTH"]) {
    const hidden = await practice.publish(code),
      sum = practice.sum();
    assert.equal(practice.answer(), null, "no answer before the last table");
    for (const table of [hidden, sum])
      assert.ok(new Set(table).size > table.length * 0.95, "numbers from 0 to 65,535 hardly repeat");
  }
  await practice.publish("SOUTH");
  const { share, can, people } = practice.answer();
  const [, of100, those, all] = run.combine.output.match(/everyone +(\d+) of 100 +(\d+) of (\d+) people/);
  assert.deepEqual([Math.round(share * 100), can, people], [of100, those, all].map(Number));
});

const table = tableOf(textOf(new Uint8Array(messyFile())).text),
  columns = columnsOf(table);
const column = (name) => columns.find((each) => each.name === name);
const coat = () =>
  catalogueFrom({
    after: column("Put on a coat, after"),
    before: column("Put on a coat, before"),
    counted: ["slowly", "easily"],
    others: [column("Age"), column("Diabetes")],
  });

test("a catalogue holds what the visitor chose, and a score has no gaps in it", () => {
  const {
    traits,
    questions: [question],
  } = coat();
  assert.deepEqual([question.after, question.before], ["Put on a coat, after", "Put on a coat, before"]);
  assert.deepEqual(new Set(question.counted), new Set(["slowly", "easily"]));
  assert.deepEqual(question.traits, ["now", "age", "diabetes"]);
  assert.equal(traits.age.bins.length, 4, "three groups and those who did not say");
  const ages = Object.values(traits.age.map).flat().map(Number);
  assert.deepEqual(
    ages,
    ages.map((_, i) => ages[0] + i),
    "an age that nobody has here may well turn up at another clinic",
  );
  const pain = catalogueFrom({ after: column("Pain, after"), before: null, counted: ["0", "1"], others: [] });
  assert.deepEqual(pain.questions[0].traits, []);
});

/** A file as text, from its columns: { "Pain after": [0, 3, 1], ... }. */
const fileOf = (columns) =>
  [
    Object.keys(columns),
    ...Object.values(columns)[0].map((_, row) => Object.values(columns).map((values) => values[row])),
  ]
    .map((line) => line.join(","))
    .join("\n");

/** How many people have an answer that counts at a clinic with this file, and how many answered. */
function countAt(catalogue, file) {
  const [question] = catalogue.questions,
    { headings, rows } = tableOf(file);
  const sheet = { name: "other.csv", columns: new Map(headings.map((name, i) => [name, i])), rows };
  const { can, people } = answerFrom(
    layoutOf(catalogue, question),
    tally(catalogue, question, [rowsToCount(catalogue, sheet, "OTHER")]),
  ).everyone;
  return { can, people };
}

test("a file with too many people in one square gets a sentence, as the kit would say it", async () => {
  const [, after] = columnsOf(tableOf("No.,Pain after\n1,low\n2,high\n1,low\n")),
    desk = await YourDesk.open("My clinic");
  const catalogue = catalogueFrom({ after, before: null, counted: ["low"], others: [] });
  const count = (people) =>
    desk.count(catalogue, {
      headings: ["No.", "Pain after"],
      rows: [["2", "high"], ...Array(people).fill(["1", "low"])],
    });
  assert.equal((await count(16_383)).everyone.can, 16_383);
  await assert.rejects(
    count(16_384),
    /^PlainError: 16,384 people here are alike .* each of 3 desks has room for 16,383\..* Compare people by one more trait, or count a shorter time\.$/,
  );
  await assert.rejects(
    count(40_000),
    /^PlainError: 40,000 people here are alike .* A table has room for 32,767 such people\./,
  );
});

test("a number that nobody has here counts if the numbers on both sides of it do", () => {
  const catalogueOf = (numbers, chosen) => {
    const [, after] = columnsOf(tableOf(fileOf({ "No.": numbers.map((_, i) => i % 2), Score: numbers })));
    return catalogueFrom({
      after,
      before: null,
      counted: after.values.map(({ text }) => text).filter((text) => chosen(Number(text))),
      others: [],
    });
  };
  const counted = (...given) => catalogueOf(...given).questions[0].counted.map(Number);
  assert.deepEqual(
    counted([0, 1, 2, 4, 5, 8], (number) => number >= 4),
    [4, 5, 6, 7, 8],
    "3 lies between one that counts and one that doesn't",
  );
  assert.deepEqual(
    counted([0, 1, 2, 4, 5, 8], (number) => number === 0 || number === 5),
    [0, 5],
    "the others are on show, and nobody chose them",
  );

  // Another clinic has every number from 10 to 40, and this one lacks a few on either side of 25.
  const all = Array.from({ length: 31 }, (_, i) => 10 + i),
    here = all.filter((number) => ![13, 14, 24, 27, 38].includes(number));
  const others = fileOf({ "No.": all, Score: all });
  assert.deepEqual(
    countAt(
      catalogueOf(here, (number) => number >= 25),
      others,
    ),
    { can: 16, people: 31 },
    "25 or more",
  );
  assert.deepEqual(
    countAt(
      catalogueOf(here, (number) => number <= 25),
      others,
    ),
    { can: 16, people: 31 },
    "25 or less",
  );
});

test("an answer that people only gave before is one that can be chosen", () => {
  const read = (columns) => columnsOf(tableOf(fileOf(columns)));
  const [pain, after] = read({ Before: [10, 9, 7, 8, 9], After: [7, 3, 2, 3, 5] });
  assert.deepEqual(
    answersAfter({ after, before: pain }).map(({ text, people }) => [Number(text), people]),
    [
      [2, 1],
      [3, 2],
      [5, 1],
      [7, 1],
      [8, 0],
      [9, 0],
      [10, 0],
    ],
  );
  const { levels, counted } = catalogueFrom({ after, before: pain, counted: ["7", "8", "9", "10"], others: [] })
    .questions[0];
  assert.deepEqual(
    [levels, counted],
    [
      ["2", "3", "4", "5", "6", "7", "8", "9", "10"],
      ["7", "8", "9", "10"],
    ],
  );

  const [help, coat] = read({ Before: ["alone", "with help", "with help"], After: ["alone", "alone", "not at all"] });
  assert.deepEqual(
    answersAfter({ after: coat, before: help }).map(({ text }) => text),
    ["alone", "not at all", "with help"],
  );
  const [age] = read({ Age: [61, 62, 63], After: ["alone", "alone", "not at all"] });
  for (const before of [null, age])
    assert.equal(answersAfter({ after: coat, before }), coat.values, "another question has other answers");
});

test("a table that would be too large is refused in the page's words", () => {
  const wide = {
    name: "Wide",
    kind: "answers",
    areNumbers: false,
    values: Array.from({ length: 200 }, (_, i) => ({ text: `answer ${i}`, people: 1 })),
    groups: null,
  };
  assert.throws(
    () => catalogueFrom({ after: wide, before: null, counted: ["answer 1"], others: [{ ...wide, name: "Other" }] }),
    /table of 40,200 squares, and the kit stops at 20,000/,
  );
});

test("two columns with the same short name don't overwrite each other", () => {
  const pick = (name) => ({ ...column("Diabetes"), name });
  const {
    questions: [{ traits }],
  } = catalogueFrom({
    after: column("Put on a coat, after"),
    before: null,
    counted: ["easily"],
    others: [pick("Gerät?"), pick("Gerat")],
  });
  assert.deepEqual(traits, ["gerat", "gerat-2"]);
});

test("a word that means no answer on the page means that to the kit, too", () => {
  const { headings, rows } = tableOf("Age,Pain after\n61,none\n62,n/a\n63,some\n64,none\n65,-\n66,some\n"),
    [, pain] = columnsOf({ headings, rows });
  const catalogue = catalogueFrom({ after: pain, before: null, counted: ["none"], others: [] });
  assert.deepEqual(catalogue.noAnswer, ["n/a", "-"]);
  const sheet = { name: "own.csv", columns: new Map(headings.map((name, i) => [name, i])), rows };
  assert.deepEqual(unknownAnswers(catalogue, catalogue.questions, sheet), []);
});

test("with words.json, the kit reads the file as it is and finds what the page found", () => {
  const raw = "Stairs after;Joint\nno trouble ;Hip\nno trouble;hip\n a lot of  trouble;Hip\n ;Hip\ngood;Hip\n",
    table = tableOf(raw);
  const catalogue = {
    questions: [
      {
        id: "stairs",
        after: "Stairs",
        levels: ["no trouble", "a lot of trouble"],
        counted: ["no trouble"],
        traits: ["joint"],
      },
    ],
    traits: { joint: { bins: ["Hip", "?"], column: "Joint", map: { Hip: ["Hip"] } } },
  };
  const words = {
    columns: { Stairs: "Stairs after" },
    answers: { Stairs: { good: "no trouble" }, Joint: { hip: "Hip" } },
  };
  const own = parseWords(jsonText(wordsForTheFile(catalogue, table, words)), catalogue);
  assert.deepEqual(own.answers, {
    Stairs: { good: "no trouble", "no trouble ": "no trouble", " a lot of  trouble": "a lot of trouble", " ": "" },
    Joint: { hip: "Hip" },
  });
  const counted = (sheet, meant) =>
    tally(catalogue, catalogue.questions[0], [rowsToCount(catalogue, inTheirWords(sheet, meant), "OWN")]);
  const byKit = counted({ name: "own.csv", ...parseCsv(raw) }, own);
  assert.deepEqual([...byKit], [3, 1, 0, 0]);
  assert.deepEqual(byKit, counted(sheetOf(table), words));
  assert.deepEqual(
    byKit,
    counted({ name: "answers.csv", ...parseCsv(answersFor(catalogue, table, words)) }, { columns: {}, answers: {} }),
    "and answers.csv says the same",
  );
});

test("the name can change while the page is still counting", async () => {
  const own = await YourDesk.open("A clinic"),
    counting = own.count(coat(), table);
  own.rename("Another clinic");
  assert.ok((await counting).everyone.people > 0);
  assert.equal(JSON.parse(own.files().private).code, "ANOTHER-CLINIC");
});

test("a clinic without a usable name still gets a code", async () => {
  const desk = await YourDesk.open("");
  assert.deepEqual([desk.code, desk.name], ["MY-CLINIC", "My clinic"]);
  for (const [name, code] of [
    ["St. Anna, Füße", "ST-ANNA-FUSSE"],
    ["Клиника", "MY-CLINIC"],
    ["practice 1", "MY-CLINIC"],
    ["PRACTICE-1", "MY-CLINIC"],
    ["Bundles", "MY-CLINIC"],
    ["Zoë's eye clinic for the whole of the north", "ZOE-S-EYE-CLINIC-FOR-THE"],
  ]) {
    desk.rename(name);
    assert.equal(desk.code, code);
    assert.match(desk.code, /^[A-Z0-9][A-Z0-9-]*$/);
    assert.ok((await desk.count(coat(), table)).everyone.people > 0, "the kit takes the code and the name");
  }
});

let home;
before(() => {
  home = mkdtempSync(path.join(tmpdir(), "kit-page-"));
});
after(() => rmSync(home, { recursive: true }));

/** Runs one of the kit's commands in the folder of this test. */
function desk(...args) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [DESK, ...args], {
    cwd: home,
    env: quiet(),
    encoding: "utf8",
  });
  assert.equal(status, 0, stderr || stdout);
  return stdout;
}

/** Everything in a value but what it says: "code" stays "code", and a key of 87 signs becomes "string 87". */
const shapeOf = (value) =>
  value === null || typeof value !== "object"
    ? `${typeof value}${typeof value === "string" ? ` ${value.length}` : ""}`
    : Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shapeOf(inner)]));

test("the page's key files have the same form as those of the real command", async () => {
  desk("keys", "--code", "MY-CLINIC", "--name", "My clinic", "--out", "real");
  const own = await YourDesk.open("My clinic"),
    files = own.files();
  for (const kind of ["private", "public"]) {
    const real = readFileSync(path.join(home, "real", `desk.${kind}.json`), "utf8");
    assert.deepEqual(shapeOf(JSON.parse(files[kind])), shapeOf(JSON.parse(real)), kind);
    assert.equal(files[kind].split("\n").length, real.split("\n").length, "and are laid out the same");
  }
});

test("with the page's files a clinic goes all the way through the real commands", async () => {
  const catalogue = coat(),
    own = await YourDesk.open("Shoulder clinic"),
    files = own.files();
  const { everyone } = await own.count(catalogue, table);
  const write = (name, text) => writeFileSync(path.join(home, name), text);
  mkdirSync(path.join(home, "own"));
  write("own/desk.private.json", files.private);
  write("own/desk.public.json", files.public);
  const answers = answersFor(catalogue, table, { columns: {}, answers: {} });
  assert.equal(
    answers.split("\r\n")[0],
    '"Put on a coat, after","Put on a coat, before",Age,Diabetes',
    "no other column goes along, and so no name",
  );
  write("own/answers.csv", answers);
  write("catalogue.json", jsonText(catalogue));

  // Two more clinics with one patient each: one who can put on a coat and one who can't.
  const others = { east: "easily", west: "not at all" };
  for (const [name, answer] of Object.entries(others)) {
    desk("keys", "--code", name.toUpperCase(), "--name", `Clinic ${name}`, "--out", name);
    write(
      `${name}/answers.csv`,
      `Age,Diabetes,"Put on a coat, before","Put on a coat, after"\n60,No,slowly,${answer}\n`,
    );
  }
  const all = ["own", ...Object.keys(others)];
  const roster = desk(
    "roster",
    "--region",
    "shoulders",
    "--name",
    "Shoulders",
    "--catalogue",
    "catalogue.json",
    "--out",
    "roster.json",
    ...all.map((name) => `${name}/desk.public.json`),
  );
  const [, list] = roster.match(/^List number: (.+?)\s*$/m);
  for (const name of all) {
    desk(
      "publish",
      "--private",
      `${name}/desk.private.json`,
      "--roster",
      "roster.json",
      "--catalogue",
      "catalogue.json",
      "--answers",
      `${name}/answers.csv`,
      "--site",
      "site",
      "--list",
      list,
    );
  }
  desk("bundle", "--roster", "roster.json", "--catalogue", "catalogue.json", "--site", "site");
  assert.match(desk("verify", "site"), /Everything that can be checked from outside is in order/);
  const [, those, people] = desk("combine", "site", "--question", catalogue.questions[0].id).match(
    /everyone +\d+ of 100 +(\d+) of (\d+) people/,
  );
  assert.deepEqual([Number(those), Number(people)], [everyone.can + 1, everyone.people + 2]);
});

test("the sample from the page is one the kit itself can't read, so the page's own file matters", () => {
  const messy = readFileSync(new URL("../../sites/main/kit/example/messy.csv", import.meta.url), "utf8");
  assert.throws(() => parseCsv(messy), {
    name: "PlainError",
    message: /^Row \d+ of the CSV has 3 values, but the first line names 11 columns/,
  });
});

test("the range without noise is Wilson's, and noise makes it wider", () => {
  const { low, high } = rangeFor(100, 0);
  assert.deepEqual([low.toFixed(3), high.toFixed(3)], ["0.404", "0.596"]);
  const width = (people, noise) => {
    const { low, high } = rangeFor(people, noise);
    return high - low;
  };
  for (const people of [30, 100, 300, 1000, 3000]) {
    for (const [less, more] of [
      [0, 5],
      [5, 10],
      [10, 20],
    ])
      assert.ok(width(people, more) > width(people, less));
    assert.equal(worth(people, 0), people, "without noise, every answer counts in full");
    const left = worth(people, 5);
    assert.ok(left >= 1 && left < people);
    assert.ok(left === 1 || (width(left, 0) >= width(people, 5) && width(left + 1, 0) < width(people, 5)));
  }
});
