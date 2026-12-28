// Nonsense that is published as a total.
//
//   node review/attacks/rubbish.mjs
//
// If one table is broken, the random numbers don't cancel, and the sum is random, too. The kit notices that
// because about a quarter of random cells would be far below zero. A question without traits and with two
// answers has only two cells. Both of them look fine more often than not.

import { canBeCounts, toCounts } from "../../kit/lib/hide.js";
import { Region, tenHospitals, veinCatalogue } from "./region.mjs";

const TRIES = 100_000;
const random = (cells) => crypto.getRandomValues(new Uint16Array(cells));
console.log("How often random numbers pass for a total:");
for (const cells of [2, 6, 18, 60]) {
  let passed = 0;
  for (let i = 0; i < TRIES; i += 1) passed += canBeCounts(toCounts(random(cells)), 0) ? 1 : 0;
  console.log(
    `  ${String(cells).padStart(2)} cells: ${passed === 0 ? `never in ${TRIES.toLocaleString("en-GB")} tries` : `${((100 * passed) / TRIES).toFixed(1)} of 100 times`}`,
  );
}

const ulcer = {
  id: "ulcer",
  name: "Open skin",
  can: "had an ulcer after the operation",
  after: "VV_Q2_LEFT_ULCER",
  levels: ["1", "2"],
  counted: ["2"],
  traits: [],
};
const region = new Region({ ...veinCatalogue(), questions: [ulcer] }),
  ten = tenHospitals(),
  broken = ten[4];
await region.publish("only", ten);
region.bundle("only");
const answer = () => region.must("combine", "site-only", "--question", "ulcer").trim().split("\n").at(-1).trim();
console.log(`\nTen hospitals, "Did you have an ulcer after the operation?"\n  honest:  ${answer()}`);

let packed,
  tries = 0;
do {
  tries += 1;
  await region.sign("only", broken.code, { ulcer: random(2) });
  packed = region.bundle("only");
} while (packed.status !== 0);
const notes = (said) =>
  said
    .trim()
    .split("\n")
    .filter((line) => /packed|note|nobody can tell|in order/.test(line))
    .map((line) => line.trim().replace(/ {2,}/g, " "))
    .join("\n           ");
console.log(`  rubbish: ${answer()}   (one desk sent random numbers, try ${tries})
  bundle:  ${notes(packed.said)}
  verify:  ${notes(region.run("verify", "site-only").said)}`);
