// Runs the outcome desk kit for our 249 desks and nine regions. The result goes to dist/desks/, one
// folder for each region.
//
//   node tools/build-desks.mjs
//
// In real life every hospital would do its part on its own computer. Here one computer plays all of
// them, so each desk's steps run in a process of their own. Node's permission model lets it read
// that desk's files and nothing of any other desk. Keys stay in .private/, which git ignores.

import { execFile } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { availableParallelism } from "node:os";
import { catalogueHash, parseCatalogue } from "../kit/lib/catalogue.js";
import { inParallel } from "../kit/lib/parallel.js";
import { listNumber, rosterHash } from "../kit/lib/region.js";
import { alone, folderHash, inRoot, isStarted, readJson, sha256, writeJson } from "./files.mjs";
import { readRecords } from "./records.mjs";
import { REGIONS } from "./regions.mjs";

const KIT = inRoot("kit");
const CATALOGUE = inRoot("shared", "catalogue", "catalogue.json");
const AT_ONCE = Math.max(2, Math.min(12, availableParallelism() - 2));
const PERMISSION = process.allowedNodeEnvironmentFlags.has("--permission") ? "--permission" : "--experimental-permission";
const STATEMENT = "This desk was built from records NHS England publishes. The hospital does not run it and has not checked it.";

const homeOf = (code) => inRoot(".private", "desks", code);
const agreementOf = (region) => inRoot(".private", "regions", region);

/** Builds what is not up to date yet, and returns the folder with the nine regions. */
export async function buildDesks({ out = inRoot("dist", "desks") } = {}) {
  return alone(inRoot(".private", "build-desks.lock"), async () => {
    const catalogue = parseCatalogue(await readFile(CATALOGUE, "utf8"));
    const desks = await readJson(inRoot("data", "desks.json"));
    const answers = await splitAnswers(desks, catalogue);
    const kit = await folderHash(path.join(KIT, "lib")) + await folderHash(path.join(KIT, "commands"));
    for (const region of REGIONS) {
      const members = desks.filter((desk) => desk.region === region.id).map((desk) => ({ ...desk, answers: answers.get(desk.code) }));
      await buildRegion({ region, desks: members, catalogue, kit, site: path.join(out, region.id) });
    }
    return out;
  });
}

/** NHS England publishes all answers together. This gives each desk its own rows, as a hospital has them. */
async function splitAnswers(desks, catalogue) {
  const { files } = await readJson(inRoot("tools", "sources.json"));
  const answers = new Map(desks.map(({ code }) => [code, []]));
  for (const { file, joint, year, sha256: expected } of files) {
    const text = await readRecords(file, expected);
    const [headings, ...rows] = text.split(/\r?\n/).filter(Boolean);
    const at = headings.split(",").indexOf(catalogue.rows.deskColumn);
    const byDesk = Map.groupBy(rows, (row) => row.split(",")[at]);
    for (const [code, own] of byDesk) {
      if (!answers.has(code)) throw new Error(`data/desks.json has no desk ${code}, but data/raw/${file} has answers from it. Run "node tools/desk-names.mjs".`);
      answers.get(code).push({ joint, name: `${joint}-${year}.csv`, text: [headings, ...own, ""].join("\n") });
    }
  }
  return answers;
}

async function buildRegion({ region, desks, catalogue, kit, site }) {
  await inParallel(desks, AT_ONCE, prepareDesk);
  const sharedFiles = desks.map(({ code }) => path.join(homeOf(code), "desk.public.json"));
  const shared = await Promise.all(sharedFiles.map((file) => readFile(file, "utf8")));

  // Everything the region's tables depend on. A new edition starts only when some of it changes.
  const content = sha256(JSON.stringify([await catalogueHash(catalogue), shared, desks.map((desk) => desk.answers.map(({ text }) => sha256(text)))]));
  const agreement = agreementOf(region.id);
  const roster = path.join(agreement, "roster.json");
  const agreedFor = await readFile(path.join(agreement, "made-for.txt"), "utf8").catch(() => null);
  if (agreedFor !== content) {
    await mkdir(agreement, { recursive: true });
    await runKit(["roster", "--region", region.id, "--name", region.name, "--catalogue", CATALOGUE, "--out", roster,
      "--edition", "proms-2022-24", ...sharedFiles], { reads: sharedFiles, writes: [agreement] });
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

/** The desk's folder with its answers, and its keys the first time. */
async function prepareDesk({ code, name, answers }) {
  const home = homeOf(code);
  await mkdir(home, { recursive: true });
  await Promise.all(answers.map((file) => writeFile(path.join(home, file.name), file.text)));
  const made = await readJson(path.join(home, "desk.private.json")).catch(() => null);
  if (made?.name === name) return;
  // Under another name the desk needs a new shared file, and nothing depends on its old keys.
  await rm(path.join(home, "desk.private.json"), { force: true });
  await runKit(["keys", "--code", code, "--name", name, "--out", home], { writes: [home] });
}

async function publish({ code, answers }, { roster, list, site }) {
  const home = homeOf(code);
  const folder = path.join(site, code.toLowerCase());
  await mkdir(folder, { recursive: true });
  await runKit(["publish", "--private", path.join(home, "desk.private.json"), "--roster", roster, "--catalogue", CATALOGUE, "--site", site,
    "--list", list, "--statement", STATEMENT, ...answers.flatMap(({ joint, name }) => ["--answers", `${joint}=${path.join(home, name)}`])],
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
