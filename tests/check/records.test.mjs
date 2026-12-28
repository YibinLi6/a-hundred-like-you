// The second count, which reads the files of NHS England without the kit's code. Here its numbers
// meet the ones that come out of the desks' hidden tables, added up by these few lines alone.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { before, test } from "node:test";
import { answerFrom } from "../../kit/lib/answer.js";
import { layoutOf } from "../../kit/lib/layout.js";
import { blankedOut, countAlike, countAnswers, readRecords, WrongFile } from "../../sites/main/check/js/records.js";
import { buildDesks } from "../../tools/build-desks.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";
import { REGIONS } from "../../tools/regions.mjs";
import { NEEDS_DATA } from "../needs.mjs";

const skip = NEEDS_DATA;
const { files: SOURCES } = await readJson(inRoot("tools", "sources.json"));
const FILES = SOURCES.map(({ file }) => path.basename(file, ".csv"));
const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
const texts = {};
const files = {};
let regionOf;

before(async () => {
  if (skip) return;
  for (const name of FILES) {
    texts[name] = await readFile(inRoot("data", "raw", `${name}.csv`), "utf8");
    files[name] = readRecords(texts[name], `${name}.csv`);
  }
  regionOf = Object.fromEntries(
    (await readJson(inRoot("data", "desks.json"))).map(({ code, region }) => [code, region]),
  );
});

/** Adds up one question's hidden tables of a region, and nothing else. */
async function sumOf(folder, region, question) {
  const [{ desks }, bundle] = await Promise.all([
    readJson(path.join(folder, region, "region.json")),
    readFile(path.join(folder, region, "bundles", `${question}.bin`)),
  ]);
  const cells = bundle.length / 2 / desks.length;
  return Array.from(
    { length: cells },
    (_, cell) => desks.reduce((sum, _, desk) => sum + bundle.readUInt16LE((desk * cells + cell) * 2), 0) % 65_536,
  );
}

test("both ways of counting agree on every single number", { skip }, async () => {
  const folder = await buildDesks();
  let compared = 0;
  for (const question of catalogue.questions) {
    const own = countAnswers(
      question,
      catalogue,
      FILES.filter((name) => name.startsWith(question.joint)).map((name) => files[name]),
      regionOf,
    );
    for (const { id } of REGIONS) {
      const sum = await sumOf(folder, id, question.id);
      assert.deepEqual(own[id], sum, `${question.id}, ${id}`);
      compared += sum.length;
    }
  }
  assert.equal(compared, facts["cells-compared"].value);
});

test("for every group that the main page can show, the files alone give the same people", { skip }, () => {
  let groups = 0;
  for (const question of catalogue.questions) {
    const inRegions = Object.values(
      countAnswers(
        question,
        catalogue,
        FILES.filter((name) => name.startsWith(question.joint)).map((name) => files[name]),
        regionOf,
      ),
    );
    const layout = layoutOf(catalogue, question);
    const sum = inRegions[0].map((_, square) => inRegions.reduce((all, region) => all + region[square], 0));
    // Everything that somebody can tap about themselves. What they skip is left out.
    const taps = question.traits.reduce(
      (starts, name) =>
        starts.flatMap((start) => [
          start,
          ...catalogue.traits[name].bins.filter((bin) => bin !== "?").map((bin) => ({ ...start, [name]: bin })),
        ]),
      [{}],
    );
    for (const about of taps) {
      const { everyone, steps } = answerFrom(layout, sum, about);
      for (const { match, people, can } of [everyone, ...steps]) {
        assert.deepEqual(
          countAlike(question, catalogue, inRegions, match),
          { people, can },
          `${question.id}, ${JSON.stringify(match)}`,
        );
        groups += 1;
      }
    }
  }
  assert.ok(groups > 3000, `${groups} groups`);
});

test("who was blanked out is told from people whose sex nobody wrote down", { skip }, () => {
  const { column: which, keep } = catalogue.rows;
  const some = FILES.map((name) => ({ all: files[name], blanked: blankedOut(files[name]) }));
  const firstTime = ({ records, column }) => records.filter((record) => keep.includes(record[column(which)])).length;
  assert.equal(
    some.reduce((sum, { blanked }) => sum + firstTime(blanked), 0),
    facts.blanked.value,
  );
  const unknown = ({ records, column }) =>
    records.filter((record) => !["1", "2"].includes(record[column("Gender")])).length;
  assert.ok(
    some.some(({ all, blanked }) => unknown(all) > blanked.records.length),
    "there are such people",
  );
  for (const { all, blanked } of some) assert.deepEqual([blanked.joint, blanked.year], [all.joint, all.year]);
});

test("what is said about a file fits the file", { skip }, () => {
  assert.deepEqual(
    FILES.map((name) => `${files[name].joint} ${files[name].year}`),
    SOURCES.map(({ joint, year }) => `${joint} ${year.replace("-", "/")}`),
  );
});

/** Reads a changed knee file. `change` gets its text. */
const reading = (change) => () => readRecords(change(texts.knee2324), "knee.csv");
const wrong = (words) => (error) => {
  assert.ok(error instanceof WrongFile, error.stack);
  assert.match(error.message, words);
  assert.match(error.message, /"knee\.csv"/, "it names the file");
  return true;
};

test("a file that can't be right is refused, in a sentence that says why", { skip }, () => {
  const line = (n) => (text) => {
    let at = 0;
    for (let i = 0; i < n; i += 1) at = text.indexOf("\n", at) + 1;
    return at;
  };
  assert.throws(
    reading(() => ""),
    wrong(/is empty\. Get it again\./),
  );
  assert.throws(
    reading(() => "\n\n"),
    wrong(/is not one of the files listed here/),
  );
  assert.throws(
    reading(() => "Name,Age\nAnna,71\n"),
    wrong(/is not one of the files listed here, or a column was taken out\. It has no "Provider Code"\./),
  );
  assert.throws(
    reading((text) => text.slice(0, line(1)(text))),
    wrong(/has column names but no records/),
  );
  assert.throws(
    reading((text) => text.slice(0, line(500)(text) - 40)),
    wrong(/stops in the middle of its last line, so it was cut short/),
  );
  assert.throws(
    reading((text) => `${text.slice(0, line(200)(text) - 3)}${text.slice(line(200)(text))}`),
    wrong(/^Line \d+ of/),
  );
  assert.throws(
    reading((text) => text + texts.knee2223.slice(line(1)(texts.knee2223))),
    wrong(/has more than one year in it/),
  );
});

test("what a spreadsheet does to a file when it saves it changes no count", { skip }, () => {
  const question = catalogue.questions.find(({ id }) => id === "knee-kneel");
  const count = (records) => countAnswers(question, catalogue, [records], regionOf);
  const right = count(files.knee2324);
  const changes = {
    "a mark at the start": (text) => `\uFEFF${text}`,
    "line ends of a Mac": (text) => text.replaceAll("\r\n", "\n"),
    "semicolons": (text) => text.replaceAll(",", ";"),
    "quotes": (text) =>
      text
        .split("\r\n")
        .map((line) =>
          line
            ? line
                .split(",")
                .map((value) => `"${value}"`)
                .join(",")
            : line,
        )
        .join("\r\n"),
    "no last line end": (text) => text.trimEnd(),
  };
  for (const [name, change] of Object.entries(changes)) assert.deepEqual(count(reading(change)()), right, name);
});

test("one answer changed moves one person, and a line missing takes one away", { skip }, () => {
  const question = catalogue.questions.find(({ id }) => id === "knee-kneel");
  const count = (records) => Object.values(countAnswers(question, catalogue, [records], regionOf)).flat();
  const right = count(files.knee2324);
  const place = files.knee2324.column(question.after);
  const kept = files.knee2324.column(catalogue.rows.column);
  const at = files.knee2324.records.findIndex(
    (record) =>
      catalogue.rows.keep.includes(record[kept]) &&
      record[place] === "2" &&
      !question.leaveOut?.some((start) => record[0].startsWith(start)),
  );
  const changed = files.knee2324.records.map((record, i) => (i === at ? record.with(place, "3") : record));
  const other = count({ ...files.knee2324, records: changed });
  assert.deepEqual(
    right.flatMap((people, cell) => (people === other[cell] ? [] : [other[cell] - people])).sort(),
    [-1, 1],
  );
  const fewer = count({ ...files.knee2324, records: files.knee2324.records.toSpliced(at, 1) });
  assert.deepEqual(
    right.flatMap((people, cell) => (people === fewer[cell] ? [] : [fewer[cell] - people])),
    [-1],
  );
});

test("the second count takes nothing from the kit", async () => {
  const code = await readFile(inRoot("sites", "main", "check", "js", "records.js"), "utf8");
  assert.doesNotMatch(code, /^\s*import\b|\bimport\(/m);
});
