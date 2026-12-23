import { readdir, rm } from "node:fs/promises";
import path from "node:path";
import { sha256, toBytes, toText } from "../lib/bytes.js";
import { catalogueHash, parseCatalogue } from "../lib/catalogue.js";
import { checkRegion } from "../lib/check.js";
import { signatureFits } from "../lib/keys.js";
import { PlainError } from "../lib/plain-error.js";
import { checkStatement, folderOf, parseFile, rosterHash, rosterOf } from "../lib/region.js";
import { printable } from "../lib/text.js";
import { jsonBytes, readBytes, readRoster, readText, refusePrivateFiles, writeWhole } from "./files.mjs";
import { readOptions } from "./options.mjs";
import { folderReader } from "./places.mjs";

export const HELP = `Packs the published desks of a region into one site, once every desk has published.

  node desk.mjs bundle --roster roster.json --catalogue catalogue.json --site site

  --roster     the region's list of desks
  --catalogue  the questions
  --site       the folder that holds one folder for each desk

Adds region.json, catalogue.json and bundles/ to the folder. A page can then read a question of
the whole region with one request. Upload the folder to any web host.`;

export async function run(args) {
  const { values } = readOptions(args, {
    roster: { needed: "the region's list of desks" },
    catalogue: { needed: "the file with the questions" },
    site: { needed: "the folder of the region's site" },
  });
  const roster = await readRoster(values.roster);
  const catalogueText = await readText(values.catalogue, "The catalogue");
  const catalogue = parseCatalogue(catalogueText);
  if ((await catalogueHash(catalogue)) !== roster.catalogue) {
    throw new PlainError("This is not the catalogue in the roster. Use the file the region agreed on.");
  }

  const desks = await readDesks(roster, values.site);
  await refusePrivateFiles(values.site);
  const bundles = {};
  for (const { id } of catalogue.questions) bundles[id] = await writeBundle(values.site, id, desks);
  await removeStrayBundles(path.join(values.site, "bundles"), catalogue);
  await writeWhole(path.join(values.site, "catalogue.json"), toBytes(catalogueText));
  const region = rosterOf(roster);
  region.desks = region.desks.map((desk, i) => ({ ...desk, sha256: desks[i].hash }));
  await writeWhole(path.join(values.site, "region.json"), jsonBytes({ ...region, bundles }));

  // Look at the result as a stranger will, before any stranger does.
  const { findings } = await checkRegion(folderReader(values.site));
  const wrong = findings.filter(({ ok }) => !ok);
  if (wrong.length > 0) {
    throw new PlainError(`The region was packed, but it does not add up. Do not publish it.\n${wrong.map(({ text }) => `  ${printable(text)}`).join("\n")}`);
  }
  console.log(`${roster.name}: packed ${desks.length} desks and ${catalogue.questions.length} questions into ${values.site}, and checked that they add up.

Upload the folder to any web host. If pages on other sites should read it, the host must send
"Access-Control-Allow-Origin: *" with the .json and .bin files.
Anyone can then check it: node desk.mjs verify <folder or web address>

Tell the desks that everything fits. Each of them can now delete its private key file.`);
}

/** Reads and checks what each desk published. All problems are named at once. */
async function readDesks(roster, site) {
  const agreed = await rosterHash(roster);
  const missing = [];
  const problems = [];
  const desks = [];
  for (const listed of roster.desks) {
    const folder = path.join(site, folderOf(listed.code));
    let bytes;
    try {
      bytes = await readBytes(path.join(folder, "desk.json"), "desk.json");
    } catch {
      missing.push(`  ${listed.name} (${listed.code}), expected in ${folder}`);
      continue;
    }
    const statement = parseFile(toText(bytes), `desk.json of ${listed.name}`);
    if (!(await signatureFits(statement, listed.sign))) problems.push(`  ${listed.name}: the signature does not fit the key in the roster.`);
    else if (statement.roster !== agreed) problems.push(`  ${listed.name}: published under another roster. It has to publish again under this one.`);
    else await checkStatement(statement).catch(({ message }) => problems.push(`  ${listed.name}: ${message}`));
    desks.push({ code: listed.code, name: listed.name, folder, tables: statement.tables, hash: await sha256(bytes) });
  }
  if (missing.length > 0) {
    throw new PlainError(`Not every desk has published yet. Missing:\n${missing.join("\n")}\nThe random numbers cancel only when all desks are in. Wait for them, or make a new roster without them and have every desk publish again.`);
  }
  if (problems.length > 0) throw new PlainError(`These desks can't be packed:\n${problems.join("\n")}`);
  return desks;
}

/** One question of the whole region in one file, plus a list to tell which desk's part is wrong. */
async function writeBundle(site, question, desks) {
  const parts = [];
  for (const { folder, name, tables } of desks) {
    const table = await readBytes(path.join(folder, "tables", `${question}.bin`), `The table "${question}" of ${name}`);
    if ((await sha256(table)) !== tables[question]) {
      throw new PlainError(`The table "${question}" of ${name} is not the one the desk signed. Ask the desk to send its folder again.`);
    }
    parts.push(table);
  }
  const bundle = new Uint8Array(await new Blob(parts).arrayBuffer());
  const list = jsonBytes(Object.fromEntries(desks.map(({ code, tables }) => [code, tables[question]])));
  await writeWhole(path.join(site, "bundles", `${question}.bin`), bundle);
  await writeWhole(path.join(site, "bundles", `${question}.json`), list);
  return { bin: await sha256(bundle), json: await sha256(list) };
}

async function removeStrayBundles(folder, catalogue) {
  const wanted = new Set(catalogue.questions.flatMap(({ id }) => [`${id}.bin`, `${id}.json`]));
  const strays = (await readdir(folder)).filter((file) => /\.(bin|json)$/.test(file) && !wanted.has(file));
  await Promise.all(strays.map((file) => rm(path.join(folder, file))));
}
