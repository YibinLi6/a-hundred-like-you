// "Your own file" gets whatever people have on their computers. What can safely be put right is put
// right, with a sentence about it. Everything else gets one sentence that says what is wrong.

import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateRawSync, gzipSync } from "node:zlib";
import { parseCsv } from "../../kit/lib/csv.js";
import { columnsOf, guess, guessOwn, problemWith, twinOf } from "../../sites/main/kit/js/your-file/columns.js";
import { doubtsIn } from "../../sites/main/kit/js/your-file/doubts.js";
import { tableOf, toCsv } from "../../sites/main/kit/js/your-file/table.js";
import { textOf } from "../../kit/lib/text-file.js";
import { messyFile } from "./make-messy.mjs";

const bytes = (text, encoding = "utf8") => new Uint8Array(Buffer.from(text, encoding));
const read = (content) => {
  const { text, isWindows } = textOf(typeof content === "string" ? bytes(content) : content);
  return { ...tableOf(text), isWindows };
};
const refuses = (content, sentence) =>
  assert.throws(
    () => read(content),
    (error) => {
      assert.equal(error.name, "PlainError");
      assert.match(error.message, sentence);
      assert.match(error.message, /^[A-Z].*\.$/, "a whole sentence");
      return true;
    },
  );

test("a plain file is read as it is, and nothing is said about it", () => {
  const { headings, rows, notes } = read("Clinic,After\nA,Yes\nB,No\n");
  assert.deepEqual(headings, ["Clinic", "After"]);
  assert.deepEqual(rows, [
    ["A", "Yes"],
    ["B", "No"],
  ]);
  assert.deepEqual(notes, []);
});

test("semicolons, tabs, upright strokes and Excel's own first line are found, and said", () => {
  for (const [sign, name] of [
    [";", "Semicolons"],
    ["\t", "Tabs"],
    ["|", "Upright strokes"],
  ]) {
    const { rows, notes } = read(`Clinic${sign}After\nA${sign}1,5\nB${sign}2,5\n`);
    assert.deepEqual(rows, [
      ["A", "1,5"],
      ["B", "2,5"],
    ]);
    assert.deepEqual(notes, [`${name} stand between the values, not commas.`]);
  }
  const { headings, notes } = read("sep=;\r\nClinic;After\r\nA;x\r\nB;y\r\n");
  assert.deepEqual(headings, ["Clinic", "After"]);
  assert.deepEqual(notes, ["Semicolons stand between the values, not commas."]);
});

test("quotes hold separators, line breaks and quotes", () => {
  const { rows } = read('Note,After\n"Came late, twice",Yes\n"Said ""better""",No\n"two\nlines",Yes\n');
  assert.deepEqual(rows, [
    ["Came late, twice", "Yes"],
    ['Said "better"', "No"],
    ["two lines", "Yes"],
  ]);
  refuses('Note,After\n"never closed,Yes\nB,No\nC,No\n', /opens in line 2 and never closes/);
});

test("a byte order mark, UTF-16 and Windows letters are no obstacle", () => {
  assert.deepEqual(read("\uFEFFName,After\nZoë,Yes\nÖzil,No\n").headings, ["Name", "After"]);
  const utf16 = new Uint8Array([0xff, 0xfe, ...Buffer.from("Name\tAfter\r\nZoë\tYes\r\nJörg\tNo\r\n", "utf16le")]);
  assert.deepEqual(read(utf16).rows, [
    ["Zoë", "Yes"],
    ["Jörg", "No"],
  ]);
  assert.deepEqual(
    read(utf16.subarray(2)).rows,
    [
      ["Zoë", "Yes"],
      ["Jörg", "No"],
    ],
    "without its mark",
  );
  const { rows, isWindows } = read(bytes("Name,After\nZoë,Yes\nJörg,No\n", "latin1"));
  assert.deepEqual(rows, [
    ["Zoë", "Yes"],
    ["Jörg", "No"],
  ]);
  assert.ok(isWindows, "a guess, so the visitor hears of it");
});

test("titles above the table, empty lines and broken rows are left out, and said", () => {
  const { headings, rows, notes } = read(
    [
      "Our clinic;;",
      "",
      "Age;After;Note",
      "61;Yes;",
      "",
      "62;No;x",
      "63",
      "64;Yes;y",
      "65;Yes;",
      "66;No;",
      "67;No;",
    ].join("\n"),
  );
  assert.deepEqual(headings, ["Age", "After", "Note"]);
  assert.equal(rows.length, 6);
  assert.deepEqual(notes, [
    "Semicolons stand between the values, not commas.",
    "The table starts at line 3. What stands above it is left out.",
    "Line 7 has too many or too few values, so it is left out.",
    "2 empty lines are left out.",
  ]);
  const own = parseCsv(toCsv({ headings, rows }));
  assert.deepEqual(
    [[...own.columns.keys()], own.rows],
    [headings, rows],
    "in order, the file says the same to the kit",
  );
});

test("columns without a name and with the same name get one of their own", () => {
  const { headings, notes } = read("Score,,Score\n1,a,2\n3,b,4\n");
  assert.deepEqual(headings, ["Score", "Column 2", "Score (2)"]);
  assert.equal(notes.length, 2);
});

test("what is not a table is named for what it is", () => {
  refuses(new Uint8Array(0), /empty/);
  refuses("  \n \n", /empty/);
  refuses("%PDF-1.7 ...", /PDF/);
  refuses(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]), /picture/);
  refuses(new Uint8Array(gzipSync(messyFile())), /packed/);
  refuses(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1]), /old Excel/);
  refuses(bytes("PK\x03\x04 ... xl/workbook.xml", "latin1"), /Excel workbook/);
  refuses(bytes("PK\x03\x04 ... word/document.xml", "latin1"), /Word document/);
  refuses(bytes("PK\x03\x04 ... answers.csv", "latin1"), /packed/);
  refuses("<!doctype html><table><tr><td>1</td></tr></table>", /web page/);
  refuses('{"rows": [1, 2]}', /JSON/);
  refuses("<?xml version='1.0'?><a/>", /XML/);
  refuses(new Uint8Array(deflateRawSync(messyFile())), /does not hold text/);
});

test("tables a desk can't use say why", () => {
  refuses("After\nYes\nNo\n", /only one column/);
  refuses("Clinic,After\n", /no rows below/);
  refuses("Yes,No\nYes,No\nNo,No\nYes,No\n", /first line holds answers, not names/);
  refuses("Name,After\nA,1,2\nB,1,2\nC,1\n", /too many or too few values/);
});

test("a column of 40 different values is not a choice between answers", () => {
  const rows = Array.from({ length: 4000 }, (_, i) => `Town ${i % 40},${i % 40},${i % 3 ? "Yes" : "No"},same,`);
  const [words, numbers, answers, single, empty] = columnsOf(read(`Town,Score,After,Unit,Note\n${rows.join("\n")}\n`));
  assert.equal(words.kind, "many");
  assert.match(problemWith(words), /^"Town" has 40 different values\. A desk counts answers that many people share/);
  assert.equal(numbers.kind, "numbers");
  assert.equal(problemWith(numbers), null);
  assert.equal(numbers.groups.length, 3);
  assert.deepEqual(
    numbers.groups.flatMap(({ texts }) => texts).slice(0, 40),
    numbers.values.map(({ text }) => text),
    "every number is in one group",
  );
  assert.equal(problemWith(answers), null);
  assert.match(problemWith(single), /Everyone has the same value in "Unit"/);
  assert.match(problemWith(empty), /"Note" is empty/);
});

test("a column of dates is named for what it is", () => {
  const [born] = columnsOf(
    read(
      `Born,After\n${Array.from({ length: 60 }, (_, i) => `${(i % 12) + 1}/${(i % 28) + 1}/${1930 + i},Yes`).join("\n")}\n1/1/1950,No\n`,
    ),
  );
  assert.match(problemWith(born), /"Born" holds dates, and hardly two people share one\. Choose an age/);
});

test("a group of numbers holds everything that its name says", () => {
  const groupsOf = (numbers) =>
    columnsOf(read(`After,Age\n${numbers.map((number, i) => `${i % 2},${number}`).join("\n")}\n`))[1].groups;
  const ages = Array.from({ length: 49 }, (_, i) => 40 + i).filter((age) => ![52, 56, 57, 71, 72].includes(age));
  const groups = groupsOf(ages),
    names = groups.map(({ name }) => name);
  assert.match(names.join(", "), /^\d+ or less, \d+ to \d+, \d+ or more$/);
  for (const { name, texts } of groups) {
    const [first, last] = name.match(/\d+/g).map(Number),
      numbers = texts.map(Number);
    if (name.endsWith("or less")) assert.deepEqual([numbers[0], numbers.at(-1)], [0, first], name);
    else if (name.endsWith("or more")) assert.ok(numbers[0] === first && numbers.at(-1) > 110, name);
    else assert.deepEqual([numbers[0], numbers.at(-1)], [first, last], name);
  }
  const all = groups.flatMap(({ texts }) => texts.map(Number));
  assert.deepEqual(
    all,
    all.map((_, i) => i),
    "somebody of 38, 57 or 90 at another clinic is in one of them",
  );
});

test("no group of numbers is left empty, however many people share one number", () => {
  const groupsOf = (numbers) =>
    columnsOf(read(`After,Score\n${numbers.map((number, i) => `${i % 2},${number}`).join("\n")}\n`))[1].groups.map(
      ({ name }) => name,
    );
  const few = Array.from({ length: 15 }, (_, i) => 50 + i),
    many = (number) => Array(60).fill(number);
  assert.deepEqual(groupsOf([...few, ...many(100)]), ["64 or less", "65 or more"]);
  assert.deepEqual(groupsOf([...many(0), ...few]), ["0 or less", "1 to 57", "58 or more"]);
});

test("words that mean no answer are not counted as one", () => {
  const [, after] = columnsOf(read("No,After\n1,Yes\n2,n/a\n3,\n4,No\n5,-\n6,No\n"));
  assert.deepEqual(after.values, [
    { text: "No", people: 2 },
    { text: "Yes", people: 1 },
  ]);
  assert.equal(after.blank, 3);
  assert.deepEqual(after.noAnswer, ["n/a", "-"]);
});

test("the question before and after is guessed only when the answers fit", () => {
  const table = (text) => guess(columnsOf(read(text)));
  const { after, before } = table("Pain before,Pain after,Age\nhigh,low,1\nlow,low,2\nhigh,high,1\n");
  assert.deepEqual([after.name, before.name], ["Pain after", "Pain before"]);
  assert.equal(table("First name,Pain after\nAnn,low\nBob,high\nAnn,low\n").before, null);
  assert.deepEqual(table("Town,Pain\nA,low\nB,high\nA,low\n"), { after: null, before: null });
});

test("thousands of rows are read in a moment", () => {
  const rows = Array.from(
    { length: 100_000 },
    (_, i) => `${i};"Note; ${i}";${50 + (i % 40)};${["none", "some", "much"][i % 3]}`,
  );
  const started = performance.now();
  const table = read(`No.;Note;Age;Pain after\r\n${rows.join("\r\n")}\r\n`);
  assert.equal(table.rows.length, 100_000);
  assert.equal(columnsOf(table)[3].kind, "answers");
  assert.ok(performance.now() - started < 5000, `took ${Math.round(performance.now() - started)} ms`);
});

test("the messy sample has what goes wrong in real files, and all of it is said", () => {
  const { headings, rows, notes } = read(new Uint8Array(messyFile()));
  assert.equal(rows.length, 214);
  assert.equal(headings.length, 9);
  assert.equal(notes.length, 4);
});

test("a line with the sums is no patient", () => {
  const { rows, notes } = read("Joint;Pain before;Pain after\nHip;8;2\nKnee;7;1\nTotal;15;3\n");
  assert.equal(rows.length, 2);
  assert.ok(
    notes.includes(
      'Line 4 begins with "Total" and has only numbers behind it. It holds sums and is no person, so it is left out.',
    ),
  );
});

/** What the page asks about a column with these values: { text: people, ... }. */
const askedAbout = (people, before) => {
  const columnOf = (each) =>
    columnsOf({
      headings: ["Answer"],
      rows: Object.entries(each).flatMap(([text, times]) => Array(times).fill([text])),
    })[0];
  return doubtsIn(columnOf(people), before && columnOf(before)).map(({ text, meant }) => [text, meant]);
};

test("the page asks about a number that may mean no answer, and not about one that belongs to the scale", () => {
  assert.deepEqual(askedAbout({ 0: 20, 1: 30, 2: 30, 3: 10, 4: 5, 9: 7 }), [["9", ""]]);
  assert.deepEqual(askedAbout({ 1: 20, 2: 30, 3: 30, 4: 10, 5: 5, 8: 1, 9: 7 }), [
    ["8", ""],
    ["9", ""],
  ]);
  const pain = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i, 10]));
  assert.deepEqual(askedAbout(pain), []);
  assert.deepEqual(askedAbout({ ...pain, 99: 4, "-1": 1 }), [
    ["-1", ""],
    ["99", ""],
  ]);
  const ages = Object.fromEntries(Array.from({ length: 70 }, (_, i) => [20 + i, 3]));
  assert.deepEqual(askedAbout({ ...ages, 90: 1, 92: 1, 99: 1 }), [], "somebody can be 99");
  assert.deepEqual(askedAbout({ ...ages, 169: 1 }), [["169", ""]]);
  assert.deepEqual(askedAbout({ "-3": 5, "-2": 5, "-1": 5, 0: 9, 1: 5, 2: 5, 3: 5 }), [], "a change can go below zero");
});

test("the page asks about an answer that looks like a slip of another one", () => {
  const stairs = { "no trouble": 200, "some trouble": 160, "a lot of trouble": 80, "cannot do it": 30 };
  assert.deepEqual(askedAbout({ ...stairs, "a lot of truoble": 1 }), [["a lot of truoble", "a lot of trouble"]]);
  assert.deepEqual(askedAbout(stairs), []);
  assert.deepEqual(
    askedAbout({ "No Trouble": 1, "some trouble": 9 }, stairs),
    [["No Trouble", "no trouble"]],
    "the column from before knows how it is spelled",
  );
});

test("one's own columns are found by their names, and never by a name that says something else", () => {
  const own = (names, headings) => Object.fromEntries(guessOwn(names, headings));
  assert.deepEqual(
    own(["Stairs, after", "Stairs, before", "Joint"], ["joint", "Stairs before", "Stairs after", "Pain after"]),
    { "Stairs, after": "Stairs after", "Stairs, before": "Stairs before", Joint: "joint" },
  );
  assert.deepEqual(own(["Stairs before op"], ["Stairs before"]), { "Stairs before op": "Stairs before" });
  assert.deepEqual(
    own(["Stairs 6 months after"], ["Stairs 3 months after"]),
    { "Stairs 6 months after": null },
    "another time is another question",
  );
  assert.deepEqual(own(["Stairs after"], ["Stairs before"]), { "Stairs after": null });
  assert.deepEqual(
    own(["Stairs after"], ["Stairs, after", "Stairs - after"]),
    { "Stairs after": null },
    "nobody can say which one",
  );
  const headings = [
    "Knee stairs, before",
    "Knee stairs, after",
    "Knee chair, before",
    "Pain before",
    "Pain - before",
    "Pain after",
    "Age",
  ];
  assert.deepEqual(
    ["Knee stairs, after", "Knee stairs, before", "Knee chair, before", "Pain after", "Age"].map((name) =>
      twinOf(name, headings),
    ),
    ["Knee stairs, before", "Knee stairs, after", null, null, null],
  );
});
