// Runs the outcome desk kit for all our desks and nine regions. The result goes to dist/desks/, one
// folder for each region.
//
//   node tools/build-desks.mjs
//
// In real life every hospital would do its part on its own computer. Here one computer plays all of
// them, so each desk's steps run in a process of their own. Node's permission model lets it read
// that desk's files and nothing of any other desk. Keys stay in .private/, which git ignores.
//
// Every edition gets new keys, as the kit's README advises. It also says to delete them once a region
// is checked. Here they stay until the next edition: tests/second-look opens tables with them, and the
// records behind our tables are public anyway.

import { execFile } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { availableParallelism } from "node:os";
import { catalogueHash, parseCatalogue } from "../kit/lib/catalogue.js";
import { inParallel } from "../kit/lib/parallel.js";
import { listNumber, rosterHash } from "../kit/lib/region.js";
import { alone, exists, folderHash, inRoot, isStarted, readJson, sha256, writeJson } from "./files.mjs";
import { readRecords, sources } from "./records.mjs";
import { REGIONS } from "./regions.mjs";

const KIT = inRoot("kit");
const CATALOGUE = inRoot("shared", "catalogue", "catalogue.json");
const AT_ONCE = Math.max(2, Math.min(12, availableParallelism() - 2));
const PERMISSION = process.allowedNodeEnvironmentFlags.has("--permission") ? "--permission" : "--experimental-permission";
const STATEMENT = "This desk was built from records NHS England publishes. The hospital does not run it and has not checked it.";

const homeOf = (code) => inRoot(".private", "desks", code);
const privateFileOf = (code) => path.join(homeOf(code), "desk.private.json");
const agreementOf = (region) => inRoot(".private", "regions", region);

/** Builds what is not up to date yet, and returns the folder with the nine regions. */
export async function buildDesks({ out = inRoot("dist", "desks") } = {}) {
  return alone(inRoot(".private", "build-desks.lock"), async () => {
    const catalogue = parseCatalogue(await readFile(CATALOGUE, "utf8"));
    const desks = await readJson(inRoot("data", "desks.json"));
    const { files, years } = await sources();
    const edition = `proms-${years[0].slice(0, 4)}-${years.at(-1).slice(5)}`;
    const answers = await splitAnswers(files, desks, catalogue);
    const kit = await folderHash(path.join(KIT, "lib")) + await folderHash(path.join(KIT, "commands"));
    for (const region of REGIONS) {
      const members = desks.filter((desk) => desk.region === region.id).map((desk) => ({ ...desk, answers: answers.get(desk.code) }));
      await buildRegion({ region, edition, desks: members, catalogue, kit, site: path.join(out, region.id) });
    }
    return out;
  });
}

/** NHS England publishes all answers together. This gives each desk its own rows, as a hospital has them. */
async function splitAnswers(files, desks, catalogue) {
  const answers = new Map(desks.map(({ code }) => [code, []]));
  for (const { file, joint, year, sha256: expected } of files) {
    const text = await readRecords(file, expected);
    const [headings, ...rows] = text.split(/\r?\n/).filter(Boolean);
    const at = headings.split(",").indexOf(catalogue.rows.deskColumn);
    const byDesk = Map.groupBy(rows, (row) => row.split(",")[at]);
    for (const [code, own] of byDesk) {
      if (!answers.has(code)) throw new Error(`data/desks.json has no desk ${code}, but data/raw/${file} has answers from it. Add the hospital to data/hospitals.json, then run "node tools/desk-names.mjs".`);
      answers.get(code).push({ joint, name: `${joint}-${year}.csv`, text: [headings, ...own, ""].join("\n") });
    }
  }
  return answers;
}

async function buildRegion({ region, edition, desks, catalogue, kit, site }) {
  await inParallel(desks, AT_ONCE, putAnswers);

  // Everything the region's tables depend on. A new edition starts only when some of it changes.
  const content = sha256(JSON.stringify([await catalogueHash(catalogue), desks.map(({ code, name, answers }) => [code, name, answers.map(({ text }) => sha256(text))])]));
  const agreement = agreementOf(region.id);
  const roster = path.join(agreement, "roster.json");
  const agreedFor = await readFile(path.join(agreement, "made-for.txt"), "utf8").catch(() => null);
  const haveKeys = (await Promise.all(desks.map(({ code }) => exists(privateFileOf(code))))).every(Boolean);
  if (agreedFor !== content || !haveKeys) {
    await rm(agreement, { recursive: true, force: true }); // if this stops halfway, the next build starts here again
    await inParallel(desks, AT_ONCE, makeKeys);
    const sharedFiles = desks.map(({ code }) => path.join(homeOf(code), "desk.public.json"));
    await mkdir(agreement, { recursive: true });
    await runKit(["roster", "--region", region.id, "--name", region.name, "--catalogue", CATALOGUE, "--out", roster,
      "--edition", edition, ...sharedFiles], { reads: sharedFiles, writes: [agreement] });
    await writeFile(path.join(agreement, "made-for.txt"), content);
  }

  const stamp = { roster: await rosterHash(await readJson(roster)), kit };
  const stampFile = `${site}.stamp.json`;
  const built = await readJson(stampFile).catch(() => ({}));
  if (built.roster === stamp.roster && built.kit === stamp.kit) {
    console.log(`${region.name}: ${desks.length} desks, up to date`);
    return;
  }
  await rm(site, { recursive: true, force: true });
  // The hospitals would compare this number among themselves. Here there is only one of us.
  const list = await listNumber(await readJson(roster));
  await inParallel(desks, AT_ONCE, (desk) => publish(desk, { roster, list, site }));
  await runKit(["bundle", "--roster", roster, "--catalogue", CATALOGUE, "--site", site], { reads: [roster], writes: [site] });
  await writeJson(stampFile, stamp);
  console.log(`${region.name}: ${desks.length} desks published, packed and checked`);
}

/** The desk's folder with its answers. */
async function putAnswers({ code, answers }) {
  await mkdir(homeOf(code), { recursive: true });
  await Promise.all(answers.map((file) => writeFile(path.join(homeOf(code), file.name), file.text)));
}

/** New keys for a desk. The old ones go, because they belong to an old edition. */
async function makeKeys({ code, name }) {
  await rm(privateFileOf(code), { force: true });
  await runKit(["keys", "--code", code, "--name", name, "--out", homeOf(code)], { writes: [homeOf(code)] });
}

async function publish({ code, answers }, { roster, list, site }) {
  const home = homeOf(code);
  const folder = path.join(site, code.toLowerCase());
  await mkdir(folder, { recursive: true });
  // Every desk gives its own figures, because these records are public.
  await runKit(["publish", "--private", privateFileOf(code), "--roster", roster, "--catalogue", CATALOGUE, "--site", site,
    "--list", list, "--own-figures", "--statement", STATEMENT, ...answers.flatMap(({ joint, name }) => ["--answers", `${joint}=${path.join(home, name)}`])],
  { reads: [roster], writes: [home, folder] });
}

/** Runs one command of the kit in its own process. It can touch only the given files and folders. */
function runKit(args, { reads = [], writes }) {
  const flags = [
    PERMISSION,
    ...[KIT, CATALOGUE, ...reads, ...writes].map((place) => `--allow-fs-read=${place}`),
    ...writes.map((place) => `--allow-fs-write=${place}`),
  ];
  return new Promise((resolve, reject) => {
    execFile(process.execPath, ["--no-warnings", ...flags, path.join(KIT, "desk.mjs"), ...args], { maxBuffer: 1e7 }, (error, output, problem) => {
      if (error) reject(new Error(`The kit's "${args[0]}" failed: ${problem.trim() || error.message}`));
      else resolve(output);
    });
  });
}

if (isStarted(import.meta)) {
  await buildDesks().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
