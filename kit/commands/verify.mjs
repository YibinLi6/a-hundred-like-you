import { checkRegion } from "../lib/check.js";
import { fingerprint } from "../lib/keys.js";
import { PlainError } from "../lib/plain-error.js";
import { readOptions } from "./options.mjs";
import { regionsAt } from "./places.mjs";

export const HELP = `Checks a published region with its public files alone, as any stranger can.

  node desk.mjs verify site
  node desk.mjs verify https://desks.example
  node desk.mjs verify https://page.example      a site whose epoch.json lists several regions

  --keys    also show the fingerprint of each desk's keys, to compare with the desk
  --quick   do not read the separate table files, which repeat what the bundles hold`;

export async function run(args) {
  const { values, positionals } = readOptions(args, { keys: { type: "boolean", default: false }, quick: { type: "boolean", default: false } });
  if (positionals.length === 0) throw new PlainError("Say what to check: a folder or a web address.");
  let sound = true;
  for (const { place, read, pinned } of (await Promise.all(positionals.map(regionsAt))).flat()) {
    const { region, findings } = await checkRegion(read, { everyTable: !values.quick, pinned });
    console.log(region ? `${region.name}, edition ${region.epoch}` : "A region that can't be read");
    console.log(`${place}\n`);
    for (const { ok, text } of findings) console.log(`  ${ok ? "ok      " : "PROBLEM "} ${text}`);
    if (region?.noise) console.log(`  note     By agreement every total carries noise, about ${region.noise} people in each cell.`);
    if (region && values.keys) for (const desk of region.desks) console.log(`  ${desk.code.padEnd(8)} ${await fingerprint(desk)}  ${desk.name}`);
    console.log("");
    sound &&= findings.every(({ ok }) => ok);
  }
  console.log(sound
    ? `Everything that can be checked from outside is in order.

What nobody can check from outside: whether a desk counted its own answers honestly, and whether
the keys in the list really belong to the desks. For the second, add --keys and compare the
fingerprints with the desks.`
    : "Something is wrong. The lines marked PROBLEM say what, and at which desk.");
  return sound ? 0 : 1;
}
