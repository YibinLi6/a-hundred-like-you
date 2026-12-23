// "Your own file" gets whatever people have on their computers. What can safely be put right is put
// right, with a sentence about it. Everything else gets one sentence that says what is wrong.

import assert from "node:assert/strict";
import { test } from "node:test";
import { deflateRawSync, gzipSync } from "node:zlib";
import { parseCsv } from "../../kit/lib/csv.js";
import { columnsOf, guess, problemWith } from "../../sites/main/kit/js/own/columns.js";
import { tableOf } from "../../sites/main/kit/js/own/table.js";
import { textOf } from "../../sites/main/kit/js/own/text.js";
import { messyFile } from "./make-messy.mjs";

const bytes = (text, encoding = "utf8") => new Uint8Array(Buffer.from(text, encoding));
const read = (content) => {
  const { text, notes } = textOf(typeof content === "string" ? bytes(content) : content), table = tableOf(text);
  return { ...table, notes: [...notes, ...table.notes] };
};
const refuses = (content, sentence) => assert.throws(() => read(content), (error) => {
  assert.equal(error.name, "PlainError");
  assert.match(error.message, sentence);
  assert.match(error.message, /^[A-Z].*\.$/, "a whole sentence");
  return true;
});

test("a plain file is read as it is, and nothing is said about it", () => {
  const { headings, rows, notes, tidy } = read("Clinic,After\nA,Yes\nB,No\n");
  assert.deepEqual(headings, ["Clinic", "After"]);
  assert.deepEqual(rows, [["A", "Yes"], ["B", "No"]]);
  assert.deepEqual(notes, []);
  assert.equal(tidy, null, "the kit can read this file itself, so there is no second one to save");
});

test("semicolons, tabs, upright strokes and Excel's own first line are found, and said", () => {
  for (const [sign, name] of [[";", "Semicolons"], ["\t", "Tabs"], ["|", "Upright strokes"]]) {
    const { rows, notes } = read(`Clinic${sign}After\nA${sign}1,5\nB${sign}2,5\n`);
    assert.deepEqual(rows, [["A", "1,5"], ["B", "2,5"]]);
    assert.deepEqual(notes, [`${name} stand between the values, not commas.`]);
  }
  const { headings, notes } = read("sep=;\r\nClinic;After\r\nA;x\r\nB;y\r\n");
  assert.deepEqual(headings, ["Clinic", "After"]);
  assert.deepEqual(notes, ["Semicolons stand between the values, not commas."]);
});

test("quotes hold separators, line breaks and quotes", () => {
  const { rows } = read('Note,After\n"Came late, twice",Yes\n"Said ""better""",No\n"two\nlines",Yes\n');
  assert.deepEqual(rows, [["Came late, twice", "Yes"], ['Said "better"', "No"], ["two lines", "Yes"]]);
  refuses('Note,After\n"never closed,Yes\nB,No\nC,No\n', /opens in line 2 and never closes/);
});

test("a byte order mark, UTF-16 and Windows letters are no obstacle", () => {
  assert.deepEqual(read("\uFEFFName,After\nZoë,Yes\nÖzil,No\n").headings, ["Name", "After"]);
  const utf16 = new Uint8Array([0xff, 0xfe, ...Buffer.from("Name\tAfter\r\nZoë\tYes\r\nJörg\tNo\r\n", "utf16le")]);
  assert.deepEqual(read(utf16).rows, [["Zoë", "Yes"], ["Jörg", "No"]]);
  assert.deepEqual(read(utf16.subarray(2)).rows, [["Zoë", "Yes"], ["Jörg", "No"]], "without its mark");
  const { rows, notes } = read(bytes("Name,After\nZoë,Yes\nJörg,No\n", "latin1"));
  assert.deepEqual(rows, [["Zoë", "Yes"], ["Jörg", "No"]]);
  assert.match(notes[0], /not saved as UTF-8/);
});

test("titles above the table, empty lines and broken rows are left out, and said", () => {
  const { headings, rows, notes, tidy } = read(["Our clinic;;", "", "Age;After;Note", "61;Yes;", "", "62;No;x", "63", "64;Yes;y", "65;Yes;", "66;No;", "67;No;"].join("\n"));
  assert.deepEqual(headings, ["Age", "After", "Note"]);
  assert.equal(rows.length, 6);
  assert.deepEqual(notes, [
    "Semicolons stand between the values, not commas.",
    "The table starts at line 3. What stands above it is left out.",
    "Line 7 has too many or too few values, so it is left out.",
    "2 empty lines are left out.",
  ]);
  const own = parseCsv(tidy);
  assert.deepEqual([[...own.columns.keys()], own.rows], [headings, rows], "the tidied file says the same to the kit");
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
  assert.deepEqual(numbers.groups.flatMap(({ texts }) => texts), numbers.values.map(({ text }) => text), "every number is in one group");
  assert.equal(problemWith(answers), null);
  assert.match(problemWith(single), /Everyone has the same value in "Unit"/);
  assert.match(problemWith(empty), /"Note" is empty/);
});

test("words that mean no answer are not counted as one", () => {
  const [, after] = columnsOf(read("No,After\n1,Yes\n2,n/a\n3,\n4,No\n5,-\n6,No\n"));
  assert.deepEqual(after.values, [{ text: "No", people: 2 }, { text: "Yes", people: 1 }]);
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
  const rows = Array.from({ length: 100_000 }, (_, i) => `${i};"Note; ${i}";${50 + (i % 40)};${["none", "some", "much"][i % 3]}`);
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
  assert.equal(notes.length, 5);
});
