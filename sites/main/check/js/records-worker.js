// Counts files in a thread of its own, so that the page never stands still. Of each file only the
// counts are kept, not the records: all of them together would be too much for a phone.
//
// In come { catalogue, regionOf, files, largest } once, the files being those our numbers come from,
// and then { id, file } for a file of the reader's own or { id, copy } for the address of one of our
// copies. Out goes for each its { id } with { joint, year, records, bytes, sha256, counts }, or with
// { wrong }, a sentence that says why it can't be used.

import { countAnswers, readRecords, WrongFile } from "./records.js";

let known;

addEventListener("message", async ({ data }) => {
  if (data.catalogue) known = data;
  else postMessage({ id: data.id, ...(await (data.file ? countFile(data.file) : countCopy(data.copy))) });
});

async function countFile(file) {
  try {
    if (file.size > known.largest) throw new WrongFile(`"${file.name}" is much larger than any of our files, so it can't be one of them.`);
    return await count(await file.arrayBuffer(), file.name);
  } catch (error) {
    return { wrong: error instanceof WrongFile ? error.message : `"${file.name}" can't be read. Choose it again.` };
  }
}

async function countCopy(address) {
  try {
    const reply = await fetch(address);
    if (!reply.ok) throw new Error(`${address} answered ${reply.status}`);
    return await count(await unpacked(await reply.arrayBuffer()), address);
  } catch (error) {
    return { wrong: String(error) };
  }
}

async function count(bytes, name) {
  const file = readRecords(new TextDecoder().decode(bytes), name);
  const { joint, year } = file;
  if (!known.files.some((ours) => ours.joint === joint && ours.year === year)) {
    throw new WrongFile(`"${name}" is about other operations than our numbers: ${joint}, ${year}. Use one of the files listed here.`);
  }
  const questions = known.catalogue.questions.filter((question) => question.joint === joint);
  return {
    joint,
    year,
    records: file.records.length,
    bytes: bytes.byteLength,
    sha256: await fingerprint(bytes),
    counts: Object.fromEntries(questions.map((question) => [question.id, countAnswers(question, known.catalogue, [file], known.regionOf)])),
  };
}

/** Our copies are packed with gzip. Some hosts unpack them on the way, and then there is nothing left to do. */
async function unpacked(bytes) {
  const [first, second] = new Uint8Array(bytes);
  if (first !== 0x1f || second !== 0x8b) return bytes;
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

async function fingerprint(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
