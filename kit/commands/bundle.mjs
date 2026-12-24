import { readdir, rm } from "node:fs/promises";
import path from "node:path";
import { sha256, toBytes } from "../lib/bytes.js";
import { catalogueHash, parseCatalogue } from "../lib/catalogue.js";
import { checkRegion } from "../lib/check.js";
import { PlainError } from "../lib/plain-error.js";
import { folderOf, rosterOf } from "../lib/region.js";
import { howMany, printable, shown } from "../lib/text.js";
import { ENOUGH } from "../lib/totals.js";
import { jsonBytes, readBytes, readRoster, readText, refusePrivateFiles, writeWhole } from "./files.mjs";
import { readOptions } from "./options.mjs";
import { folderReader } from "./places.mjs";
import { aboutTotals, readLast } from "./totals.mjs";

export const HELP = `Packs the published desks of a region into one site, once every desk has published.

  node desk.mjs bundle --roster roster.json --catalogue catalogue.json --site site

  --roster     the region's list of desks
  --catalogue  the questions
  --site       the folder that holds one folder for each desk
  --last       the last edition, as a folder or a web address, if there is one. Without this, the
               command takes the one that is still in --site, if any.
  --smallest   how many people a group in the totals has to have, by your own rule. ${ENOUGH} if you leave
               it out. The command names the questions with smaller groups.

Adds region.json, catalogue.json and bundles/ to the folder. A page can then read a question of
the whole region with one request. Before you upload the folder, the command tells you what its
totals could give away.`;

export async function run(args) {
  const { values } = readOptions(args, {
    roster: { needed: "the region's list of desks" },
    catalogue: { needed: "the file with the questions" },
    site: { needed: "the folder of the region's site" },
    last: {},
    smallest: {},
  });
  const smallest = values.smallest ?? String(ENOUGH), enough = Number(smallest);
  if (!/^\d+$/.test(smallest) || enough < 2) throw new PlainError(`--smallest is a whole number of people from 2 on, not ${shown(smallest)}.`);
  const roster = await readRoster(values.roster);
  const catalogueText = await readText(values.catalogue, "The catalogue");
  const catalogue = parseCatalogue(catalogueText);
  if ((await catalogueHash(catalogue)) !== roster.catalogue) {
    throw new PlainError("This is not the catalogue in the roster. Use the file the region agreed on.");
  }

  const desks = await readDesks(roster, values.site);
  await refusePrivateFiles(values.site);
  const earlier = await readLast(values, roster); // before its files are replaced
  const list = path.join(values.site, "region.json");
  await rm(list, { force: true }); // the one of an earlier try would not fit
  const bundles = {};
  for (const { id } of catalogue.questions) bundles[id] = await writeBundle(values.site, id, desks);
  await removeStrayBundles(path.join(values.site, "bundles"), catalogue);
  await writeWhole(path.join(values.site, "catalogue.json"), toBytes(catalogueText));
  const region = rosterOf(roster);
  region.desks = region.desks.map((desk, i) => ({ ...desk, sha256: desks[i].hash }));
  const listBytes = jsonBytes({ ...region, bundles });

  // Look at the result as a stranger will: every signature, every table and every sum. Only then does
  // the region get its list, without which nobody can use it.
  const inSite = folderReader(values.site);
  const { findings } = await checkRegion(async (file) => (file === "region.json" ? listBytes : inSite(file)));
  const wrong = findings.filter(({ ok }) => !ok);
  if (wrong.length > 0) {
    throw new PlainError(`${roster.name} does not add up, so it was not packed:\n${wrong.map(({ text }) => `  ${printable(text)}`).join("\n")}\nA desk that is named here has to publish again, with this roster and this catalogue, and send its whole folder.`);
  }
  await writeWhole(list, listBytes);
  const notes = findings.filter(({ note }) => note).map(({ text }) => `${printable(text)}\n`).join("");
  console.log(`${roster.name}: packed ${desks.length} desks and ${howMany(catalogue.questions.length, "question")} into ${values.site}, and checked that they add up.
${notes}${await aboutTotals(inSite, earlier, enough)}
Upload the folder to any web host. If pages on other sites should read it, the host must send
"Access-Control-Allow-Origin: *" with the .json and .bin files.
Anyone can then check it: node desk.mjs verify <folder or web address>

Tell the desks that everything fits. Each of them can now delete its private key file.`);
}

/** What each desk published. All those that are missing are named at once. */
async function readDesks(roster, site) {
  const missing = [];
  const desks = [];
  for (const { code, name } of roster.desks) {
    const folder = path.join(site, folderOf(code));
    try {
      desks.push({ code, name, folder, hash: await sha256(await readBytes(path.join(folder, "desk.json"), "desk.json")) });
    } catch {
      missing.push(`  ${name} (${code}), expected in ${folder}`);
    }
  }
  if (missing.length === 0) return desks;
  throw new PlainError(`Not every desk has published yet. Missing:\n${missing.join("\n")}\nThe random numbers cancel only when all desks are in, so wait for them. If one won't come, ask that desk itself whether it ever ran "publish" with this roster. Only if it never did, and deletes its private key file, can the others go on without it: with new keys and a new roster, and every desk publishes again. If it did, they must not. Whoever has its folder and the others of this round could add them up and take the new total away, and what is left is the table of that desk.`);
}

/** One question of the whole region in one file, plus a list to tell which desk's part is wrong. */
async function writeBundle(site, question, desks) {
  const parts = await Promise.all(desks.map(({ folder, name }) => readBytes(path.join(folder, "tables", `${question}.bin`), `The table "${question}" of ${name}`)));
  const hashes = await Promise.all(parts.map(sha256));
  const bundle = new Uint8Array(await new Blob(parts).arrayBuffer());
  const list = jsonBytes(Object.fromEntries(desks.map(({ code }, i) => [code, hashes[i]])));
  await writeWhole(path.join(site, "bundles", `${question}.bin`), bundle);
  await writeWhole(path.join(site, "bundles", `${question}.json`), list);
  return { bin: await sha256(bundle), json: await sha256(list) };
}

async function removeStrayBundles(folder, catalogue) {
  const wanted = new Set(catalogue.questions.flatMap(({ id }) => [`${id}.bin`, `${id}.json`]));
  const strays = (await readdir(folder)).filter((file) => /\.(bin|json)$/.test(file) && !wanted.has(file));
  await Promise.all(strays.map((file) => rm(path.join(folder, file))));
}
