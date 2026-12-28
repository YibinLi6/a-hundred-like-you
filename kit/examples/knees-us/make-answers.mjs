// Makes up the answers for the example: three hospitals in the United States that do not exist, and people
// who never had an operation. Each file looks the way another data team would hand it over. The numbers come
// from a fixed starting point, so the files are always the same.

import { writeFileSync } from "node:fs";

const FIRST = "Total knee, first operation",
  AGAIN = "Total knee, revision";
/** What was asked: 0 is none, 4 is as bad as it gets. */
const TOPICS = ["Stairs", "Chair", "Floor"];

/** A small generator of numbers from 0 to 1 (Mulberry32), good enough to make things up with. */
function madeUpNumbers(start) {
  let state = start;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const random = madeUpNumbers(2024);
const from = (low, high) => low + Math.floor(random() * (high - low + 1));
const within = (value) => Math.max(0, Math.min(4, value));
const DAY = 86_400_000;
const daysAfter = (date, days) => new Date(date.getTime() + days * DAY);
const iso = (date) => date.toISOString().slice(0, 10);
const american = (date) => `${date.getUTCMonth() + 1}/${date.getUTCDate()}/${date.getUTCFullYear()}`;

/** Somebody who was operated on between July 2024 and June 2025, with answers from before and from about a year after. */
function person(number) {
  const surgery = daysAfter(new Date(Date.UTC(2024, 6, 1)), from(0, 364));
  const age = 65 + Math.floor(random() ** 1.6 * 28);
  const birthday = new Date(Date.UTC(surgery.getUTCFullYear() - age, surgery.getUTCMonth(), surgery.getUTCDate()));
  const burden = age >= 80 ? 1 : 0;
  const before = TOPICS.map(() => within(from(1, 4) + (random() < 0.3 ? 1 : 0)));
  const later = before.map((start) => within(start - from(1, 4) + burden + (random() < 0.15 ? 2 : 0)));
  const skip = (answers) => answers.map((answer) => (random() < 0.03 ? null : answer)); // a few people skip a question
  return {
    number,
    surgery,
    age,
    born: daysAfter(birthday, -from(0, 364)),
    sex: random() < 0.6 ? "F" : "M",
    kind: random() < 0.08 ? AGAIN : FIRST,
    before: { on: daysAfter(surgery, -from(3, 80)), answers: skip(before) },
    after: random() < 0.3 ? null : { on: daysAfter(surgery, from(300, 425)), answers: skip(later) }, // many never answer the second time
    between:
      random() < 0.6
        ? { on: daysAfter(surgery, from(80, 110)), answers: skip(before.map((start) => within(start - from(0, 2)))) }
        : null,
  };
}

const people = (count, first) => Array.from({ length: count }, (_, i) => person(first + i));
const none = (answers, word) => (answers ?? TOPICS.map(() => null)).map((answer) => answer ?? word);

/** One row for each patient, with an age. */
const east = (all) => [
  [
    "Patient",
    "Age",
    "Sex",
    "Procedure",
    "Surgery date",
    ...TOPICS.map((topic) => `${topic}, before`),
    ...TOPICS.map((topic) => `${topic}, after`),
  ],
  ...all.map(({ number, age, sex, kind, surgery, before, after }) => [
    number,
    age,
    sex,
    kind,
    iso(surgery),
    ...none(before.answers, ""),
    ...none(after?.answers, ""),
  ]),
];

/** A row for each survey, so most patients have two. A date of birth, no age, and 9999 for no answer. */
const midwest = (all) => [
  [
    "MRN",
    "DOB",
    "Gender",
    "Procedure",
    "Surgery Date",
    "Survey",
    "Survey Date",
    "Knee Stairs",
    "Knee Chair",
    "Knee Floor",
  ],
  ...all.flatMap(({ number, born, sex, kind, surgery, before, after }) =>
    [
      ["Pre-op", before],
      ["Post-op 1 year", after],
    ]
      .filter(([, survey]) => survey)
      .map(([name, survey]) => [
        number,
        american(born),
        sex,
        kind,
        american(surgery),
        name,
        american(survey.on),
        ...none(survey.answers, "9999"),
      ]),
  ),
];

/** A row for each visit, and what is known about the patient only in the first one. Some came after three months, too. */
const south = (all) => [
  ["record_id", "visit", "birth_date", "sex", "surgery_date", "procedure", "survey_date", "stairs", "chair", "floor"],
  ...all.flatMap(({ number, born, sex, kind, surgery, before, between, after }) => [
    [number, "baseline", iso(born), sex, iso(surgery), kind, iso(before.on), ...none(before.answers, "")],
    ...(between ? [[number, "3_months", "", "", "", "", iso(between.on), ...none(between.answers, "")]] : []),
    ...(after ? [[number, "1_year", "", "", "", "", iso(after.on), ...none(after.answers, "")]] : []),
  ]),
];

const inCsv = (value) => (/[",\n]/.test(value) ? `"${String(value).replaceAll('"', '""')}"` : value);
for (const [name, rows] of Object.entries({
  east: east(people(330, 1)),
  midwest: midwest(people(420, 5001)),
  south: south(people(260, 101)),
})) {
  writeFileSync(
    new URL(`made-up-${name}.csv`, import.meta.url),
    `${rows.map((row) => row.map(inCsv).join(",")).join("\n")}\n`,
  );
}
