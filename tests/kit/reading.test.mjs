// A hospital's file as Excel really saves it, and in the hospital's own words. What nobody has to put
// right by hand is read as it is, with a sentence about it. And no line that is no person may pass for one.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { parseCsv } from "../../kit/lib/csv.js";
import { slipsIn } from "../../kit/lib/slips.js";
import { sumsIn } from "../../kit/lib/sums.js";
import { Clinics } from "./clinics.mjs";

const CATALOGUE = JSON.stringify({
  noAnswer: ["n/a"],
  traits: {
    now: { bins: ["great", "some", "no", "?"] },
    joint: { column: "Joint", bins: ["knee", "hip", "?"], map: { knee: ["Knee"], hip: ["Hüfte", "Hip"] } },
  },
  questions: [
    {
      id: "stairs",
      name: "Stairs",
      can: "could climb the stairs",
      before: "Stairs, before",
      after: "Stairs, after",
      levels: ["great", "some", "no"],
      counted: ["some", "no"],
      traits: ["now", "joint"],
    },
  ],
});
const HEADINGS = ["No.", "Joint", "Stairs, before", "Stairs, after"];
/** Two hundred people, always the same ones. */
const PEOPLE = Array.from({ length: 200 }, (_, i) => [
  i + 1,
  i % 3 ? "Knee" : "Hüfte",
  ["great", "some"][i % 2],
  ["no", "some", "no", "great"][i % 4],
]);
const csv = (rows, sign = ";") =>
  `${rows.map((row) => row.map((cell) => (String(cell).includes(sign) ? `"${cell}"` : cell)).join(sign)).join("\r\n")}\r\n`;

let clinics;
before(() => {
  clinics = new Clinics();
  clinics.write("catalogue.json", CATALOGUE);
  for (const clinic of ["north", "south", "west"]) clinics.keys(clinic);
  clinics.roster();
});
after(() => clinics.remove());

/** What a first look at a file says: what was read, and how many people answered, before and after. */
function look(file, content, ...more) {
  clinics.write(file, content);
  const { out, problem } = clinics.run(...clinics.publishing("north", { list: null, answers: file }), ...more);
  return {
    out,
    problem: problem.trim(),
    figures: out
      .match(/^ +stairs +(\d+) +(\d+) +(\d+)$/m)
      ?.slice(1)
      .map(Number),
  };
}
const plain = () => look("north/plain.csv", csv([HEADINGS, ...PEOPLE], ",")).figures;

test("a file counts the same in all the ways that Excel saves it, and the desk hears how it was read", () => {
  const expected = plain(),
    text = csv([HEADINGS, ...PEOPLE]);
  assert.deepEqual(expected, [200, 50, 75]);
  const windows = look("north/windows.csv", Buffer.from(text, "latin1"));
  assert.deepEqual(windows.figures, expected);
  assert.match(
    windows.out,
    /windows\.csv: 200 rows, 200 of them to be counted\n +It is not saved as UTF-8, so its letters are read as Windows letters\. Look at words with é or ö\.\n +Its values are separated by semicolons\./,
  );
  const wide = look(
    "north/wide.txt",
    Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text.replaceAll(";", "\t"), "utf16le")]),
  );
  assert.deepEqual(wide.figures, expected);
  assert.match(wide.out, /200 rows, 200 of them to be counted\n +Its values are separated by tabs\.\n/);
});

test("a line with sums is no person, and neither is an empty one", () => {
  // Read as a person, this line would be one more who has "no" trouble: 202 rows, and 201 people.
  const { out, figures } = look(
    "north/sums.csv",
    Buffer.from(csv([HEADINGS, ...PEOPLE, ["", "", "", ""], ["Total", "", "", ""], ["", "", "", ""]]), "latin1"),
  );
  assert.deepEqual(figures, plain());
  assert.match(
    out,
    /sums\.csv: 200 rows, 200 of them to be counted\n(.*\n)* +Row 203 begins with "Total" and has only numbers behind it\. It holds sums and is no person, so it is left out\.\n/,
  );

  // An average can look just like an answer.
  const { rows, sums } = parseCsv("No.,Before,After\n1,3,2\n2,4,3\n3,2,1\nMean,3,2\n");
  assert.deepEqual([rows.length, sums], [3, [{ row: 5, word: "Mean" }]]);
});

test('a word such as "total" that is somebody\'s answer stays', () => {
  const found = (...rows) => sumsIn(rows.map((row) => row.split(","))).map(({ word }) => word);
  assert.deepEqual(found("Total,3,2", "Partial,2,2", "Total,1,1"), [], "two people with a total knee replacement");
  assert.deepEqual(found("1,3,2", "Total,yes,2"), [], "a word behind it");
  assert.deepEqual(found("Totally better,3,2", "Summer,1,2", "Meaning,2,2"), []);
  assert.deepEqual(found("1,3,2", "Total: 700,,", 'Average,2.5,"1,5"'.replaceAll('"', "")), ["Total: 700", "Average"]);
  assert.deepEqual(found("1,3", ",Gesamtsumme", "Knee Total,5"), ["Gesamtsumme"]);
});

test("slips of the pen are found, and words that only look alike are not", () => {
  const slips = (values, known) =>
    slipsIn(
      Object.entries(values).map(([text, people]) => ({ text, people })),
      known,
    ).map(({ text, meant }) => `${text} > ${meant}`);
  assert.deepEqual(
    slips({ "No trouble": 20, "No Trouble": 9, "no trouble": 1 }, ["no trouble"]),
    ["No trouble > no trouble", "No Trouble > no trouble"],
    "the catalogue knows best",
  );
  assert.deepEqual(
    slips({
      "no trouble": 160,
      "a lot of trouble": 90,
      "a lot of truoble": 1,
      "No Trouble": 2,
      "a litle trouble": 1,
      "a little trouble": 80,
    }),
    ["a lot of truoble > a lot of trouble", "No Trouble > no trouble", "a litle trouble > a little trouble"],
  );
  assert.deepEqual(
    slips({
      "can do it": 100,
      "can't do it": 9,
      typical: 90,
      atypical: 3,
      "type I": 90,
      "type II": 3,
      "ward 3A": 90,
      "ward 3B": 3,
      mild: 90,
      wild: 1,
      "10-12": 90,
      1012: 1,
      possible: 90,
      impossible: 2,
      1: 90,
      "-1": 1,
      "1.0": 1,
      "": 3,
      "-": 2,
    }),
    [],
  );
  assert.deepEqual(slips({ "a lot of pain": 50, "a lot of pains": 40 }), [], "forty people don't slip in the same way");
  assert.deepEqual(
    slips({ "No trouble": 100, "some truoble": 30 }, ["no trouble", "some trouble"]),
    ["No trouble > no trouble", "some truoble > some trouble"],
    "unless the catalogue knows how it is spelled",
  );
});

test("a desk hears what an unknown answer was probably meant to be", () => {
  const rows = PEOPLE.map((row, i) => (i === 1 ? row.with(3, "sone") : i === 5 ? row.with(1, "knee") : row));
  const { out } = look("north/slip.csv", csv([HEADINGS, ...rows]));
  assert.match(
    out,
    /"Joint": 1 of 200 answers is not in the catalogue: "knee"\. Is that meant to be "Knee"\? It counts as no answer\./,
  );
  assert.match(
    out,
    /"Stairs, after": 1 of 200 answers is not in the catalogue: "sone"\. It counts as no answer\./,
    "four letters are too few to tell",
  );
});

/** The same people in German, with a number for a missing answer. */
const GERMAN = { knee: "Knie", great: "große Mühe", some: "etwas Mühe", no: "keine Mühe" };
const german = () =>
  csv([
    ["Nr.", "Gelenk", "Treppe vorher", "Treppe nachher"],
    ...PEOPLE.map(([number, joint, ...said], i) => [
      number,
      joint === "Knee" ? GERMAN.knee : joint,
      ...said.map((answer, at) => (i === 7 && at === 1 ? "9" : GERMAN[answer])),
    ]),
  ]);
const meant = { [GERMAN.great]: "great", [GERMAN.some]: "some", [GERMAN.no]: "no", 9: "" };
const WORDS = {
  columns: { Joint: "Gelenk", "Stairs, before": "Treppe vorher", "Stairs, after": "Treppe nachher" },
  answers: { Joint: { [GERMAN.knee]: "Knee" }, "Stairs, before": meant, "Stairs, after": meant },
};

test("a desk with other names for its columns and answers says what they mean, and counts the same people", () => {
  const without = look("north/german.csv", Buffer.from(german(), "latin1"));
  assert.match(
    without.problem,
    /^german\.csv has no column "Stairs, after", and the catalogue asks for it\. The catalogue is the same for all desks\. So if your file has another name for this column, write that down in a file with your own words, and give it with --words\. .* The file has: Nr\. \| Gelenk \| Treppe vorher \| Treppe nachher\.$/,
  );

  clinics.write("north/words.json", JSON.stringify({ columns: WORDS.columns }));
  assert.match(
    look("north/german.csv", Buffer.from(german(), "latin1"), "--words", "north/words.json").problem,
    /"Stairs, after": 200 of 200 answers are not in the catalogue, such as "keine Mühe"\..*write down in a file of your own what your words mean, and give it with --words/s,
  );

  clinics.write("north/words.json", JSON.stringify(WORDS));
  const { out, figures, problem } = look(
    "north/german.csv",
    Buffer.from(german(), "latin1"),
    "--words",
    "north/words.json",
  );
  assert.match(
    out,
    /german\.csv: 200 rows, 200 of them to be counted\n(.*\n)* +3 columns and 9 answers go by your own words\.\n/,
  );
  assert.match(
    problem,
    /^Nothing is published yet\. First make sure that every desk has the same list/,
    "nothing else is wrong",
  );
  assert.deepEqual(figures, [199, 50, 75], "the 9 is no answer");
});

test("a mistake in a desk's own words is named", () => {
  const refuses = (words, sentence) => {
    clinics.write("north/wrong.json", typeof words === "string" ? words : JSON.stringify(words));
    assert.match(look("north/german.csv", german(), "--words", "north/wrong.json").problem, sentence);
  };
  refuses("{", /^The file with your own words is not valid JSON/);
  refuses([], /needs "columns", "answers" or both/);
  refuses({ columns: { "Stairs, after": 3 } }, /every name and every answer in quotation marks/);
  refuses(
    { columns: { Stairs: "Treppe nachher" } },
    /^The file with your own words names the column "Stairs", which is not in the catalogue\. On the left stand the catalogue's own names: "Stairs, after", "Stairs, before", "Joint"\.$/,
  );
  refuses(
    { columns: { "Stairs, after": "Treppe" } },
    /^german\.csv has no column "Treppe", but the file with your own words names it\. The file has: /,
  );
  refuses(
    { columns: { "Stairs, after": "Treppe nachher", "Stairs, before": "Treppe nachher" } },
    /gives your column "Treppe nachher" two names/,
  );
  refuses(
    { ...WORDS, answers: { "Stairs, after": { "etwas Mühe": "a little" } } },
    /says "a little" for the column "Stairs, after", but the catalogue has only "great", "some", "no"\. The catalogue's answer stands on the right\./,
  );
});
