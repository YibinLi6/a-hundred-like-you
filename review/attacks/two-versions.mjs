// Two versions for two readers, and an old one for a third.
//
//   node review/attacks/two-versions.mjs
//
// A desk signs what it publishes, but nothing stops it from signing twice. Whoever serves the files can then
// give each reader another version. Each version is sound in itself, so "verify" is content with both. The same
// goes for last year's region: nothing in it says that there is a newer one. Only somebody who compares the
// hash of region.json with another reader's, or keeps the one that was checked, can notice. A single folder
// from last year, put into this year's region, is noticed.

import { cpSync, rmSync } from "node:fs";
import { sha256 } from "../../kit/lib/bytes.js";
import { cellAt, layoutOf } from "../../kit/lib/layout.js";
import { Region, tenHospitals } from "./region.mjs";

const region = new Region(),
  ten = tenHospitals(),
  liar = ten.at(-1),
  [question] = region.catalogue.questions;
const readers = [];
/** What somebody sees who is served this folder. */
async function look(who, site) {
  const answer = region
    .must("combine", site, "--question", question.id, "--with", "now=3")
    .trim()
    .split("\n")
    .at(-1)
    .trim();
  readers.push(
    `${who.padEnd(32)} region.json ${(await sha256(region.read(site, "region.json"))).slice(0, 8)}...  ${answer}\n${"".padEnd(33)}verify: ${region.verdict(site)}`,
  );
}

await region.publish(
  "last",
  ten.map((hospital) => ({ ...hospital, lines: hospital.lines.slice(0, 60) })),
);
region.bundle("last");
await region.publish("this", ten);
region.bundle("this");
await look("One reader:", "site-this");

// The same desk signs another table for the same list: 30 people more were not held back at all.
cpSync(region.at("site-this"), region.at("site-other"), { recursive: true });
const layout = layoutOf(region.catalogue, question),
  table = region.table("site-this", liar.code, question.id);
const binOf = (trait, value) => layout.traits.find(({ name }) => name === trait).bins.indexOf(value);
table[cellAt(layout, [binOf("now", "3"), binOf("anxious", "yes")], layout.counted[0])] += 30;
await region.sign("this", liar.code, { [question.id]: table }, "site-other");
region.bundle("this", "site-other");
await look("Another one, on the same day:", "site-other");
await look("A third one gets last year's:", "site-last");
console.log(readers.join("\n"));

const folder = liar.code.toLowerCase();
rmSync(region.at("site-other", folder), { recursive: true });
cpSync(region.at("site-last", folder), region.at("site-other", folder), { recursive: true });
console.log(
  `\nOne desk's folder from last year in this year's region.\n  bundle: ${region.bundle("this", "site-other").said.trim().split("\n").slice(0, 2).join(" ")}`,
);
