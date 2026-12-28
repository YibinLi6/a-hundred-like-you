import { readdir, rm } from "node:fs/promises";
import path from "node:path";
import { sha256, toBytes } from "../lib/bytes.js";
import { catalogueHash, parseCatalogue } from "../lib/catalogue.js";
import { checkRegion } from "../lib/check.js";
import { PlainError } from "../lib/plain-error.js";
import { folderOf, rosterOf } from "../lib/region.js";
import { howMany, printable, shown } from "../lib/text.js";
import { ENOUGH } from "../lib/totals.js";
import { jsonBytes, readBytes, readKitFile, readRoster, readText, refusePrivateFiles, writeWhole } from "./files.mjs";
import { readOptions } from "./options.mjs";
import { folderReader } from "./places.mjs";
import { lookAtTotals, readLast } from "./totals.mjs";

export const HELP = `Packs the published desks of a region into one site, once every desk has published.

  node desk.mjs bundle --roster roster.json --catalogue catalogue.json --site site

  --roster     the region's list of desks
  --catalogue  the questions
  --site       the folder that holds one folder for each desk
  --last       the last edition, as a folder or a web address, if there is one. Without this, the
               command takes the one that is still in --site, if any. If most of the answers seem to be
               the same in both, it stops and says why.
  --accept-same
               go on all the same: if these are other people after all, if nobody outside got the last
               edition, or if anybody can read these answers one by one anyway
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
    "accept-same": { type: "boolean", default: false },
    smallest: {},
  });
  const smallest = values.smallest ?? String(ENOUGH),
    enough = Number(smallest);
  if (!/^\d+$/.test(smallest) || enough < 2)
    throw new PlainError(`--smallest is a whole number of people from 2 on, not ${shown(smallest)}.`);
  const roster = await readRoster(values.roster);
  const catalogueText = await readText(values.catalogue, "The catalogue");
  const catalogue = parseCatalogue(catalogueText);
  if ((await catalogueHash(catalogue)) !== roster.catalogue) {
    throw new PlainError("This is not the catalogue in the roster. Use the file the region agreed on.");
  }

  const desks = await readDesks(roster, values.site);
  await refusePrivateFiles(values.site);
  const earlier = await readLast(values, roster);

  const files = new Map([["catalogue.json", toBytes(catalogueText)]]),
    bundles = {};
  for (const { id } of catalogue.questions) bundles[id] = await addBundle(files, id, desks);
  const region = rosterOf(roster);
  region.desks = region.desks.map((desk, i) => ({ ...desk, sha256: desks[i].hash }));
  files.set("region.json", jsonBytes({ ...region, bundles }));

  // Look at the result as a stranger will: every signature, every table and every sum. Only then is
  // anything written. The last edition may still be in the folder, and a second try needs it to compare.
  const inSite = folderReader(values.site),
    packed = async (file) => files.get(file) ?? inSite(file);
  const { findings } = await checkRegion(packed);
  const wrong = findings.filter(({ ok }) => !ok);
  if (wrong.length > 0) {
    await dropList(values.site, roster);
    throw new PlainError(
      `${roster.name} does not add up, so it was not packed:\n${wrong.map(({ text }) => `  ${printable(text)}`).join("\n")}\nA desk that is named here has to publish again, with this roster and this catalogue, and send its whole folder.`,
    );
  }
  const { again, about } = await lookAtTotals(packed, earlier, enough);
  if (again && !values["accept-same"]) {
    await dropList(values.site, roster);
    throw new PlainError(`Nothing is packed. ${again}

Let the last edition stand, and give nobody the folder ${values.site}. Whoever wants to join or leave does so
with the next period. If all of you want to count the same people again, use noise, such as --noise 10
for a new list, with new keys for every desk. Then one patient hardly shows any more, but the results
of a whole hospital still do.

Are these other people after all, and it is only chance? Did nobody outside get the last edition? Or can
anybody read these answers one by one anyway? Then run this again with --accept-same`);
  }

  // Without its list, nobody takes the folder for a finished region. So the old one goes first, and the new one comes last.
  await rm(path.join(values.site, "region.json"), { force: true });
  for (const [file, bytes] of files) await writeWhole(path.join(values.site, file), bytes);
  await removeStrayBundles(path.join(values.site, "bundles"), catalogue);
  const notes = findings
    .filter(({ note }) => note)
    .map(({ text }) => `${printable(text)}\n`)
    .join("");
  console.log(`${roster.name}: packed ${desks.length} desks and ${howMany(catalogue.questions.length, "question")} into ${values.site}, and checked that they add up.
${notes}${again ? `\n${again}\n` : ""}${about}
${
  earlier.length > 0
    ? ""
    : `There was no last edition to compare this one with. Were these people ever counted before? Then don't
upload the folder yet. Run this again with --last and that edition.

`
}Upload the folder to any web host. If pages on other sites should read it, the host must send
"Access-Control-Allow-Origin: *" with the .json and .bin files.
Anyone can then check it: node desk.mjs verify <folder or web address>

Tell the desks that everything fits. Each of them can now delete its private key file.`);
}

/** Takes away the list of an earlier try. It would not fit the desks' folders any more. */
async function dropList(site, { epoch }) {
  const file = path.join(site, "region.json"),
    there = await readKitFile(file, "region.json").catch(() => null);
  if (there?.epoch === epoch) await rm(file);
}

/** What each desk published. All those that are missing are named at once. */
async function readDesks(roster, site) {
  const missing = [];
  const desks = [];
  for (const { code, name } of roster.desks) {
    const folder = path.join(site, folderOf(code));
    try {
      desks.push({
        code,
        name,
        folder,
        hash: await sha256(await readBytes(path.join(folder, "desk.json"), "desk.json")),
      });
    } catch {
      missing.push(`  ${name} (${code}), expected in ${folder}`);
    }
  }
  if (missing.length === 0) return desks;
  throw new PlainError(
    `Not every desk has published yet. Missing:\n${missing.join("\n")}\nThe random numbers cancel only when all desks are in, so wait for them. If one won't come, ask that desk itself whether it ever ran "publish" with this roster. Only if it never did, and deletes its private key file, can the others go on without it: with new keys and a new roster, and every desk publishes again. If it did, they must not. Whoever has its folder and the others of this round could add them up and take the new total away, and what is left is the table of that desk.`,
  );
}

/** One question of the whole region in one file, plus a list to tell which desk's part is wrong. */
async function addBundle(files, question, desks) {
  const parts = await Promise.all(
    desks.map(({ folder, name }) =>
      readBytes(path.join(folder, "tables", `${question}.bin`), `The table "${question}" of ${name}`),
    ),
  );
  const hashes = await Promise.all(parts.map(sha256));
  const bundle = new Uint8Array(await new Blob(parts).arrayBuffer());
  const list = jsonBytes(Object.fromEntries(desks.map(({ code }, i) => [code, hashes[i]])));
  files.set(`bundles/${question}.bin`, bundle);
  files.set(`bundles/${question}.json`, list);
  return { bin: await sha256(bundle), json: await sha256(list) };
}

async function removeStrayBundles(folder, catalogue) {
  const wanted = new Set(catalogue.questions.flatMap(({ id }) => [`${id}.bin`, `${id}.json`]));
  const strays = (await readdir(folder)).filter((file) => /\.(bin|json)$/.test(file) && !wanted.has(file));
  await Promise.all(strays.map((file) => rm(path.join(folder, file))));
}
