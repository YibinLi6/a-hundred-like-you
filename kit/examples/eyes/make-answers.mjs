// Makes up the answers for the example: three eye clinics that do not exist, and people who never
// had an operation. The numbers come from a fixed starting point, so the files are always the same.

import { writeFileSync } from "node:fs";

const HEADINGS = [
  "Clinic",
  "Operation",
  "Do you drive?",
  "Diabetes",
  "Glaucoma",
  "Macular disease",
  "Reading before",
  "Steps before",
  "Reading after",
  "Steps after",
  "Infection",
];
const LEVELS = ["not at all", "with great difficulty", "with some difficulty", "with a little difficulty", "easily"];
const CLINICS = { NORTH: 140, SOUTH: 95, WEST: 160 };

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

const random = madeUpNumbers(2026);
const oneOf = (list) => list[Math.floor(random() * list.length)];
const yesNo = (chance) => (random() < chance ? "Yes" : "No");
const inCsv = (value) => (/[",\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value);

function person(clinic) {
  const illnesses = [yesNo(0.2), yesNo(0.12), yesNo(0.15)];
  const burden = illnesses.filter((answer) => answer === "Yes").length;
  const before = () => Math.floor(random() * 4);
  const after = (start) => Math.max(0, Math.min(4, start + 1 + Math.floor(random() * 4) - burden));
  const [reading, steps] = [before(), before()];
  const answer = (level) => (random() < 0.04 ? "" : LEVELS[level]); // a few people skip a question
  return [
    clinic,
    random() < 0.75 ? "first eye" : "second eye",
    oneOf(["Yes", "Yes, but not at night", "No"]),
    ...illnesses,
    answer(reading),
    answer(steps),
    answer(after(reading)),
    answer(after(steps)),
    yesNo(0.02),
  ];
}

for (const [clinic, people] of Object.entries(CLINICS)) {
  const rows = [HEADINGS, ...Array.from({ length: people }, () => person(clinic))];
  const file = new URL(`made-up-${clinic.toLowerCase()}.csv`, import.meta.url);
  writeFileSync(file, `${rows.map((row) => row.map(inCsv).join(",")).join("\n")}\n`);
}
