// Files with a row for each survey instead of one for each patient, and with a date of birth instead of an age.
// Many exports look like that. Counted as they are, every patient would count twice.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { dateReader, withAges, yearsBetween } from "../../kit/lib/ages.js";
import { parseCsv, positionOf } from "../../kit/lib/csv.js";
import { onePerPatient, visitsIn } from "../../kit/lib/visits.js";
import { inTheirWords, parseWords } from "../../kit/lib/words.js";
import { numbersFrom } from "../numbers.mjs";
import { CLINICS, Clinics } from "./clinics.mjs";

let clinics;
before(() => {
  clinics = new Clinics().publishAll();
});
after(() => clinics.remove());

const sheetOf = (name, ...lines) => ({ name, ...parseCsv(lines.join("\n")) });
const LONG = [
  "MRN",
  "Time",
  "Clinic",
  "Operation",
  "Do you drive?",
  "Diabetes",
  "Glaucoma",
  "Macular disease",
  "Reading",
  "Steps",
  "Infection",
];

/** North's answers with two rows for each patient. The same people have to come out. */
function longFile({ then = "Pre-op", now = "Post-op 1 year" } = {}) {
  const { columns, rows } = parseCsv(clinics.read("north/answers.csv").toString()),
    cell = (row, name) => row[columns.get(name)];
  const line = (row, i, time, when) => [
    5000 + i,
    time,
    ...LONG.slice(2, 8).map((name) => cell(row, name)),
    cell(row, `Reading ${when}`),
    cell(row, `Steps ${when}`),
    when === "after" ? cell(row, "Infection") : "",
  ];
  const lines = rows.flatMap((row, i) => [line(row, i, then, "before"), line(row, i, now, "after")]);
  return [LONG, ...lines]
    .map((cells) => cells.map((text) => (/,/.test(text) ? `"${text}"` : text)).join(","))
    .join("\n");
}
const COLUMNS = {
  "Reading before": "Reading, before",
  "Reading after": "Reading, after",
  "Steps before": "Steps, before",
  "Steps after": "Steps, after",
};

test("a file with a row for each survey is noticed, and the times in it are told apart", () => {
  const people = (count, times) =>
    Array.from({ length: count }, (_, i) => times.map((time, at) => `${i + 1},${time},${(i + at) % 5}`)).flat();
  const found = (...lines) => {
    const visits = visitsIn(sheetOf("own.csv", "Patient,When,Answer", ...lines));
    return visits && [visits.patient, visits.column, visits.before, visits.after];
  };
  assert.deepEqual(found(...people(20, ["Pre-op", "1 year"])), ["Patient", "When", "Pre-op", "1 year"]);
  assert.deepEqual(
    found(...people(20, ["1_year", "3_months", "baseline"])),
    ["Patient", "When", "baseline", "1_year"],
    "the longest time counts, wherever its row stands",
  );
  assert.deepEqual(found(...people(20, ["Aufnahme", "3 Monate", "1 Jahr"])), ["Patient", "When", "Aufnahme", "1 Jahr"]);
  assert.deepEqual(found(...people(20, ["baseline_arm_1", "1_year_arm_1", "3_months_arm_1"])), [
    "Patient",
    "When",
    "baseline_arm_1",
    "1_year_arm_1",
  ]);
  assert.deepEqual(found(...people(20, ["T0", "T1", "T2"])), ["Patient", "When", "T0", "T2"]);
  assert.deepEqual(
    found(...people(40, ["1", "2"])),
    ["Patient", "When", "1", "2"],
    "if nothing speaks of times, the first row is before",
  );
  assert.deepEqual(
    found(...people(20, ["Pre-op", "1 year"]), ...Array.from({ length: 20 }, (_, i) => `${i + 21},Pre-op,3`)),
    ["Patient", "When", "Pre-op", "1 year"],
    "half of the patients never answered again",
  );
  assert.equal(found(...people(200, ["Pre-op"])), null);
  assert.equal(found(...people(5, ["1", "2"])), null, "with five patients it may be chance");
});

test("a file with a row for each patient is left alone, however much its columns look like numbers of patients", () => {
  for (const clinic of CLINICS)
    assert.equal(visitsIn(parseCsv(clinics.read(clinic, "answers.csv").toString())), null, clinic);
  const veins = parseCsv(
      readFileSync(
        new URL("../../kit/examples/veins/fina-prom-eng-apr-10-mar-11-pre-post-ta12.csv", import.meta.url),
        "utf8",
      ),
    ),
    at = veins.columns.get("PROVIDER CODE");
  for (const [code, rows] of Map.groupBy(veins.rows, (row) => row[at]))
    assert.equal(visitsIn({ ...veins, rows }), null, code);
  const random = numbersFrom(5),
    from = (count) => Math.floor(random() * count);
  for (let file = 0; file < 300; file += 1) {
    const rows = Array.from({ length: 10 + from(60) }, () =>
      [from(48), from(100), from(5), from(4), ["Pre-existing", "None"][from(2)], from(2)].join(","),
    );
    assert.equal(
      visitsIn(sheetOf("own.csv", "Score,Health,Pain,Mood,Illness,Sex", ...rows)),
      null,
      `made-up file ${file}`,
    );
  }
});

test("two rows of a patient become one, and what stands in one of them only is kept", () => {
  const sheet = sheetOf(
    "own.csv",
    "MRN,Time,Born,Stairs",
    "7,Pre,1950-01-31,4",
    "7,Year,,1",
    "8,Pre,1940-02-01,3",
    "9,Year,1941-03-01,2",
    "7,Month,,3",
    ",Pre,,1",
    "10,Pre,,1",
    "10,Pre,,2",
    ...Array.from({ length: 60 }, (_, i) => `${100 + i},Pre,1950-01-01,2`),
  );
  const { columns, rows, headings, together } = onePerPatient(sheet, {
    patient: "MRN",
    column: "Time",
    before: "Pre",
    after: "Year",
  });
  const told = (row) => ["MRN", "Born", "Stairs, before", "Stairs, after"].map((name) => row[columns.get(name)]);
  assert.deepEqual(rows.slice(0, 3).map(told), [
    ["7", "1950-01-31", "4", "1"],
    ["8", "1940-02-01", "3", ""],
    ["9", "1941-03-01", "", "2"],
  ]);
  assert.deepEqual(together, { patients: 63, both: 1, other: 1, twice: 1, nobody: 1 });
  assert.deepEqual(headings, ["MRN", "Born", "Stairs, before", "Stairs, after"], "the names to choose from");

  const both = { patient: "MRN", column: "Time", before: "Pre", after: "Year" };
  const named = onePerPatient(sheetOf("own.csv", "MRN,Note,Time,Note,Stairs", "1,a,Pre,b,4", "1,c,Year,d,0"), both);
  assert.deepEqual(
    ["MRN", "Stairs, before", "Stairs, after"].map((name) => named.rows[0][positionOf(named, name)]),
    ["1", "4", "0"],
    "two columns with one name move nothing",
  );
  assert.throws(() => positionOf(named, "Note, after"), /own\.csv has more than one column "Note, after"/);
  const spaced = sheetOf(
      "own.csv",
      "MRN,Time,Stairs",
      ...Array.from({ length: 30 }, (_, i) => [`${i} ,Pre-op ,4`, `${i},Year,1`]).flat(),
    ),
    found = visitsIn(spaced);
  assert.deepEqual(
    [found.before, onePerPatient(spaced, found).together.both],
    ["Pre-op", 30],
    "a space behind a number or a time makes nobody else of a patient",
  );
  assert.throws(
    () => onePerPatient(sheet, { ...both, after: "1 year" }),
    /own\.csv has no row with "1 year" in "Time"\. There is only "Pre", "Year", "Month"\./,
  );
  assert.throws(
    () => onePerPatient(sheetOf("own.csv", "MRN,Time", "1,Pre", "1,Pre", "1,Year", "2,Year"), both),
    /1 patient of 2 have more than one row from the same time, such as "1"\. .*make a column that has another number for each treatment/,
  );
});

test("a date is read the way that fits all dates of the file", () => {
  const age = (born, on, ...more) => {
    const read = dateReader([born, on, ...more]);
    return yearsBetween(read(born), read(on));
  };
  assert.deepEqual(
    [age("4/13/1950", "4/12/2025"), age("4/13/1950", "4/13/2025"), age("13/4/1950", "12/4/2025")],
    ["74", "75", "74"],
  );
  assert.deepEqual(
    [
      age("04.08.1935", "20.01.2025"),
      age("1935-08-04", "2025-08-04 00:00"),
      age("19350804", "20250803"),
      age("04-AUG-1935", "03-Aug-2025"),
    ],
    ["89", "90", "89", "89"],
  );
  assert.deepEqual(
    [age("2/30/1950", "4/13/2025"), age("", "4/13/2025"), age("4/13/2030", "4/13/2025"), age("4/13/1850", "4/13/2025")],
    ["", "", "", ""],
    "no such day, no date, not born yet, too old",
  );
  assert.equal(dateReader(["4/7/2024", "5/8/2024"]).isClear, false);
  assert.throws(
    () => withAges(sheetOf("own.csv", "Born,Done", "4/7/1950,5/8/2024"), { Age: { born: "Born", on: "Done" } }),
    /written with the month or with the day first\? None of its dates tells\. Save them as in 2024-07-31\./,
  );
  assert.throws(
    () => withAges(sheetOf("own.csv", "Born,Done", "4/13/50,7/1/24"), { Age: { born: "Born", on: "Done" } }),
    /no age comes out of "Born" and "Done"\. Do both hold dates, with all four digits of the year/,
  );
});

test("publish stops at a file with a row for each survey, and the line it shows is the one that is needed", () => {
  clinics.write("north/long.csv", longFile());
  const refused = (...more) =>
    clinics.run(
      ...clinics.publishing("north", { answers: "north/long.csv", site: "long", ...Object.assign({}, ...more) }),
    );
  const { status, problem } = refused();
  assert.equal(status, 1);
  assert.match(
    problem,
    /^Nothing is published\. long\.csv seems to have a row for each survey and not for each patient:\n140 of 140 entries in "MRN" are there more than once, and "Time" tells them apart\. It says\n"Pre-op" \(140\) and "Post-op 1 year" \(140\)\. The kit takes each row for a person\./,
  );
  const [line] = problem.match(/"visits": .*/);
  clinics.write("north/words.json", `{ ${line}, "columns": ${JSON.stringify(COLUMNS)} }`);

  // Under one edition a desk can publish only the same answers again. So the two rows were counted as one patient.
  const out = clinics.must(...clinics.publishing("north", { answers: "north/long.csv", words: "north/words.json" }));
  assert.match(
    out,
    /long\.csv: 280 rows of 140 patients, 106 of them to be counted\n +140 of 140 patients have a row from before and one from after\. They are put together\.\n/,
  );
  clinics.write("north/only.json", {
    visits: { patient: "MRN", column: "Time", before: "Pre-op", after: "Post-op 1 year" },
  });
  assert.match(
    refused({ words: "north/only.json" }).problem,
    /has no column "Reading after".* The file has: .*Reading, before.*Reading, after/s,
    "the names that the rows have together are the ones to choose from",
  );
  assert.match(
    refused({ "accept-odd": true }).problem,
    /has no column "Reading after"/,
    "whoever says that each row is a person hears what else is missing",
  );
});

test("the README's own example of such a file does what the README says", () => {
  const readme = readFileSync(new URL("../../kit/README.md", import.meta.url), "utf8");
  const [, example] = readme.match(/^```json\n(\{\n {2}"visits"[\s\S]*?)^```/m);
  const words = parseWords(example, {
    questions: [
      { id: "stairs", before: "Stairs, before", after: "Stairs, after", levels: ["0"], traits: ["now", "age"] },
    ],
    traits: { now: { bins: ["0", "?"] }, age: { column: "Age", bins: ["old", "?"], map: { old: ["74", "75"] } } },
  });
  const { columns, rows } = inTheirWords(
    sheetOf(
      "own.csv",
      "MRN,Survey,DOB,Surgery Date,Knee Stairs",
      "1,Pre-op,7/31/1950,7/30/2025,4",
      "1,Post-op 1 year,,,0",
      "1,Post-op 3 months,,,2",
    ),
    words,
  );
  assert.deepEqual(
    rows.map((row) => ["Age", "Stairs, before", "Stairs, after"].map((name) => row[columns.get(name)])),
    [["74", "4", "0"]],
  );
});

test("a mistake in what a desk says about its rows and dates is named", () => {
  const visits = { patient: "MRN", column: "Time", before: "Pre-op", after: "Post-op 1 year" };
  const refuses = (words, message) => {
    clinics.write("north/wrong.json", words);
    const { status, problem } = clinics.run(
      ...clinics.publishing("north", { answers: "north/long.csv", words: "north/wrong.json" }),
    );
    assert.equal(status, 1);
    assert.match(problem, message);
  };
  refuses(
    { visits: { patient: "MRN" } },
    /needs four things under "visits": "patient", "column", "before" and "after"/,
  );
  refuses({ visits: { ...visits, after: "Pre-op" } }, /says "Pre-op" for before and for after/);
  refuses(
    { visits: { ...visits, patient: "Number" }, columns: COLUMNS },
    /long\.csv has no column "Number", but the file with your own words names it\. The file has: MRN \| Time/,
  );
  refuses({ ages: { Age: "Born" } }, /needs two columns with dates for each entry under "ages": "born" and "on"/);
});
