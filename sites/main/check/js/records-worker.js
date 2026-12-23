// Reads the files and counts them in a thread of its own, so that the page never stands still.
//
// In come { catalogue, regionOf, files, largest } once, the files being those our numbers come from,
// and then { chosen, run } for each time somebody chooses files. Out go, each
// with its `run`: { reading }, { file } or { wrong } for each file, { question, years, counts } for
// each question that can be counted now, and { done }.

import { countAnswers, readRecords, WrongFile } from "./records.js";

const kept = new Map(); // "knee 2022/23" > what readRecords returned
let known;
let before = Promise.resolve();

addEventListener("message", ({ data }) => {
  if (data.catalogue) known = data;
  else before = before.then(() => work(data));
});

async function work({ chosen, run }) {
  const say = (message) => postMessage({ ...message, run });
  const joints = new Set();
  for (const file of chosen) {
    say({ reading: file.name });
    try {
      const { records, bytes } = await take(file);
      kept.set(`${records.joint} ${records.year}`, records);
      joints.add(records.joint);
      say({ file: { name: file.name, joint: records.joint, year: records.year, people: records.records.length, bytes: file.size, sha256: await fingerprint(bytes) } });
    } catch (error) {
      say({ wrong: error instanceof WrongFile ? error.message : `"${file.name}" can't be read. Choose it again.` });
    }
  }
  try {
    for (const question of known.catalogue.questions.filter(({ joint }) => joints.has(joint))) {
      const own = [...kept.values()].filter(({ joint }) => joint === question.joint);
      say({ question: question.id, years: own.length, counts: countAnswers(question, known.catalogue, own, known.regionOf) });
    }
  } catch (error) {
    if (!(error instanceof WrongFile)) throw error;
    say({ wrong: error.message });
  }
  say({ done: true });
}

/** Reads a file, but only one that belongs to our numbers. */
async function take(file) {
  if (file.size > known.largest) throw new WrongFile(`"${file.name}" is much larger than any of the four files, so it can't be one of them.`);
  const bytes = await file.arrayBuffer();
  const records = readRecords(new TextDecoder().decode(bytes), file.name);
  if (known.files.some(({ joint, year }) => joint === records.joint && year === records.year)) return { records, bytes };
  throw new WrongFile(`"${file.name}" is about other operations than our numbers: ${records.joint}, ${records.year}. Use one of the four files.`);
}

async function fingerprint(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
