// Answers that can't be right: what `publish` notices in a desk's file before it hides them, and what
// it leaves alone.

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { parseCatalogue } from "../../kit/lib/catalogue.js";
import { parseCsv } from "../../kit/lib/csv.js";
import { oddColumns } from "../../kit/lib/odd.js";
import { numbersFrom } from "../numbers.mjs";
import { Clinics } from "./clinics.mjs";

const LEVELS = ["0", "1", "2", "3", "4"],
  NAMES = ["walk", "read", "sleep", "work"];
const question = (id, more) => ({
  id,
  before: `${id} before`,
  after: id,
  levels: LEVELS,
  counted: ["3", "4"],
  traits: ["now"],
  ...more,
});
const catalogueOf = (...questions) =>
  parseCatalogue(JSON.stringify({ noAnswer: ["9"], traits: { now: { bins: [...LEVELS, "?"] } }, questions }));
const FOUR = catalogueOf(...NAMES.map((id) => question(id)));

/**
 * A made-up file. Everybody is more or less well, before and after, and answers all questions
 * accordingly, some a little better and some a little worse. `alike: false` makes up every answer alone.
 */
function fileOf({
  people = 200,
  start = 1,
  alike = true,
  columns = NAMES.flatMap((name) => [`${name} before`, name]),
  change = (row) => row,
}) {
  const random = numbersFrom(start),
    level = (number) => String(Math.max(0, Math.min(4, Math.round(number))));
  const rows = Array.from({ length: people }, () => {
    const well = { before: random() * 3, after: 1 + random() * 3 };
    return change(
      Object.fromEntries(
        columns.map((column) => [
          column,
          level(alike ? well[column.endsWith(" before") ? "before" : "after"] + random() * 2 - 1 : random() * 5 - 0.5),
        ]),
      ),
    );
  });
  return parseCsv(
    [columns, ...rows.map((row) => columns.map((column) => row[column]))].map((cells) => cells.join(",")).join("\n"),
  );
}
const turned =
  (...columns) =>
  (row) => ({ ...row, ...Object.fromEntries(columns.map((column) => [column, String(4 - row[column])])) });
const look = (options, catalogue = FOUR) => oddColumns(catalogue, catalogue.questions, fileOf(options));

test("good answers raise no question, and neither do questions that have nothing to do with each other", () => {
  for (let start = 1; start <= 30; start += 1) {
    assert.deepEqual(look({ start }), [], `file ${start}`);
    assert.deepEqual(
      look({ start, alike: false }),
      [],
      `file ${start}, with answers that have nothing to do with each other`,
    );
  }
});

test("a column with best and worst swapped is named, before treatment and after it", () => {
  for (const column of ["read", "read before"]) {
    const [found, ...more] = look({ change: turned(column) });
    assert.deepEqual([found.is, found.column, more.length], ["swapped", column, 0]);
    assert.deepEqual(
      found.others,
      NAMES.filter((name) => name !== "read").map((name) => column.replace("read", name)),
    );
    assert.ok(
      found.better.there > found.worse.there + 20 && found.better.here < found.worse.here - 20,
      JSON.stringify(found),
    );
  }
  assert.deepEqual(
    look({ change: turned("read", "read before") }).map(({ column }) => column),
    ["read before", "read"],
    "a whole question",
  );
  assert.deepEqual(
    look({ people: 1000, change: turned("read", "walk before") }).map(({ column }) => column),
    ["walk before", "read"],
    "two different ones",
  );
});

test("every swapped column is found, as long as most of the others are sound", () => {
  const names = [...NAMES, "wash", "shop"],
    six = catalogueOf(...names.map((id) => question(id, { traits: [] })));
  const found = look({ columns: names, change: turned("read", "shop") }, six);
  assert.deepEqual(found.map(({ column }) => column).sort(), ["read", "shop"]);
  assert.deepEqual(
    found[1].others,
    names.filter((name) => name !== "read" && name !== "shop"),
    "the second one is compared with the sound ones only",
  );
});

test("a column that two questions count is looked at once", () => {
  const three = NAMES.slice(1).map((id) => question(id)),
    twice = catalogueOf(...three, question("read-easily", { before: "read before", after: "read", counted: ["4"] }));
  assert.deepEqual(
    look({ change: turned("read") }, twice).map(({ column, others }) => [column, ...others]),
    [["read", "sleep", "work"]],
  );
  assert.deepEqual(
    look({ change: (row) => ({ ...row, read: "" }) }, twice).map(({ is, column }) => [is, column]),
    [["blank", "read"]],
  );
});

test("with only two questions, one is named and the other is where to look, too", () => {
  const two = catalogueOf(question("walk"), question("read")),
    [found, ...more] = look({ change: turned("read") }, two);
  assert.deepEqual([[found.column, ...found.others].sort(), more.length], [["read", "walk"], 0]);
});

test("a question whose headline counts the bad answers says which one is best", () => {
  const pain = (more) =>
    catalogueOf(...NAMES.slice(1).map((id) => question(id)), question("walk", { counted: ["0"], ...more }));
  assert.deepEqual(look({}, pain({ best: "4" })), []);
  assert.deepEqual(
    look({ change: turned("walk") }, pain({ best: "4" })).map(({ column }) => column),
    ["walk"],
  );
  assert.deepEqual(
    look({}, pain()).map(({ column }) => column),
    ["walk before", "walk"],
    "without it, publish has to ask",
  );
  assert.deepEqual(
    look({ change: turned("walk") }, pain({ counted: ["2"] })),
    [],
    "nobody can say which end is the good one",
  );
  for (const best of ["1", 4, ""])
    assert.throws(
      () => pain({ best }),
      /Question "walk" in the catalogue needs "best" to be the first or the last of its levels/,
    );
  assert.deepEqual(look({}, pain({ counted: ["4"], best: null })), [], "null says nothing");
});

test("a column that is nearly always blank is named, with what stands there instead", () => {
  const blank = (share, value) => {
    let i = 0;
    return (row) => ({ ...row, sleep: (i += 1) % 100 < share ? value : row.sleep });
  };
  for (const value of ["9", ""])
    assert.deepEqual(look({ change: blank(70, value) }), [
      { is: "blank", column: "sleep", people: 200, blank: 140, instead: value },
    ]);
  assert.deepEqual(look({ change: blank(60, "") }), [], "many people skip a question");
  assert.deepEqual(look({ people: 29, change: blank(100, "") }), [], "a few people prove nothing");
  assert.deepEqual(
    look({ change: blank(100, "n/a") }),
    [],
    "that is an unknown answer, which publish asks about in another place",
  );
  const upToTen = catalogueOf(
    question("sleep", { levels: [...Array(11).keys()].map(String), counted: ["10"], traits: [] }),
  );
  assert.deepEqual(
    look({ change: blank(70, "9") }, upToTen),
    [],
    "on a scale up to 10, nine is an answer like any other",
  );
});

test("a column where everybody says the same is named, unless it is a yes or no", () => {
  const always = (value) => (row) => ({ ...row, sleep: value });
  assert.deepEqual(look({ change: always("0") }), [{ is: "same", column: "sleep", people: 200, answer: "0" }]);
  assert.deepEqual(look({ people: 49, change: always("0") }), []);
  const infection = catalogueOf(...NAMES.slice(0, 2).map((id) => question(id)), {
    id: "sleep",
    after: "sleep",
    levels: ["1", "0"],
    counted: ["1"],
    traits: [],
  });
  assert.deepEqual(look({ change: always("0") }, infection), [], "nobody had an infection");
});

test("a few people are not enough to say that something is swapped", () => {
  assert.deepEqual(look({ people: 19, change: turned("read") }), []);
  assert.deepEqual(
    look({ people: 40, change: turned("read") }).map(({ column }) => column),
    ["read"],
  );
});

test("with three questions it takes about 200 people, as the README says", () => {
  // Real answers, from all hospitals in the example about varicose veins. Each column is turned round once.
  const veins = (file) => readFileSync(new URL(`../../kit/examples/veins/${file}`, import.meta.url), "utf8");
  const catalogue = parseCatalogue(veins("catalogue.json")),
    sheet = parseCsv(veins("fina-prom-eng-apr-10-mar-11-pre-post-ta12.csv"));
  const hospitals = Object.values(Object.groupBy(sheet.rows, (row) => row[sheet.columns.get("PROVIDER CODE")])).filter(
    (rows) => rows.length >= 200,
  );
  assert.ok(catalogue.questions.length === 3 && hospitals.length > 5, `${hospitals.length} hospitals`);
  for (const rows of hospitals) {
    assert.deepEqual(oddColumns(catalogue, catalogue.questions, { ...sheet, rows }), []);
    for (const { levels, ...columns } of catalogue.questions)
      for (const column of [columns.before, columns.after]) {
        const at = sheet.columns.get(column),
          swapped = rows.map((row) => row.with(at, levels[levels.length - 1 - levels.indexOf(row[at])] ?? row[at]));
        assert.deepEqual(
          oddColumns(catalogue, catalogue.questions, { ...sheet, rows: swapped }).map((found) => found.column),
          [column],
        );
      }
  }
});

let clinics;
before(() => {
  clinics = new Clinics();
  for (const clinic of ["north", "south", "west"]) clinics.keys(clinic);
  clinics.roster();
});
after(() => clinics.remove());

/** The cells of a line, in which a comma can stand between quotation marks. */
const cells = (line) => line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
const rowsOf = (clinic) => clinics.read(clinic, "answers.csv").toString().trim().split("\n").map(cells);

test("publish asks before it hides such answers, and goes on when they are as they should be", () => {
  const { levels } = clinics.json("catalogue.json").questions[0],
    [headings, ...rows] = rowsOf("north"),
    at = headings.indexOf("Reading after");
  const swapped = rows.map((row) => row.with(at, levels[levels.length - 1 - levels.indexOf(row[at])] ?? ""));
  clinics.write("north/swapped.csv", [headings, ...swapped].map((row) => row.join(",")).join("\n"));

  const secret = clinics.json("north/desk.private.json");
  const { status, out, problem } = clinics.run(...clinics.publishing("north", { answers: "north/swapped.csv" }));
  assert.deepEqual([status, out], [1, ""]);
  assert.match(
    problem,
    /^Nothing is published, because some answers don't look right\. Once they are hidden, nobody can see\s+that any more\./,
  );
  assert.match(
    problem,
    /^swapped\.csv:\n {2}"Reading after": people with good answers in "Steps after" have bad ones here, and the other way round\.$/m,
  );
  const [better, worse] = [
    /the better half has (\d+) there and (\d+) here/,
    /The other half has (\d+) there and (\d+) here/,
  ].map((words) => problem.match(words).slice(1).map(Number));
  assert.ok(better[0] > worse[0] && better[1] < worse[1], problem);
  assert.match(problem, /Are best and worst swapped, here or there\?.*run this again with --accept-odd$/ms);
  assert.ok(!existsSync(clinics.at("site")), "nothing is written");
  assert.deepEqual(clinics.json("north/desk.private.json"), secret, "and nothing is noted");

  const accepted = clinics.must(...clinics.publishing("north", { answers: "north/swapped.csv", "accept-odd": true }));
  assert.match(
    accepted,
    /"Reading after": people with good answers in "Steps after" have bad ones here.*Written to site.north/s,
  );
});

test("a desk sees its own figures before anything is hidden", () => {
  const { out, problem } = clinics.run(...clinics.publishing("south", { list: null }));
  assert.match(problem, /^Nothing is published yet\./);
  const table = Object.fromEntries(
    [...out.matchAll(/^ {2}(read|steps|infection) (.*)$/gm)].map(([, id, numbers]) => [id, numbers.trim().split(/ +/)]),
  );
  // Counted straight from the file.
  const [headings, ...rows] = rowsOf("south"),
    people = rows
      .map((row) => Object.fromEntries(headings.map((heading, i) => [heading, row[i]])))
      .filter((person) => person.Operation === "first eye");
  const of100 = (those, column, good) =>
    String(Math.round((100 * those.filter((person) => good.includes(person[column])).length) / those.length));
  const good = ["with a little difficulty", "easily"],
    expected = { infection: [String(people.length), of100(people, "Infection", ["Yes"])] };
  for (const [id, name] of [
    ["read", "Reading"],
    ["steps", "Steps"],
  ]) {
    const answered = people.filter((person) => person[`${name} after`]),
      asked = answered.filter((person) => person[`${name} before`]);
    expected[id] = [
      String(answered.length),
      of100(asked, `${name} before`, good),
      of100(answered, `${name} after`, good),
    ];
  }
  assert.deepEqual(table, expected);
});
