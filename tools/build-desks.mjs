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
import { folderReader } from "../kit/commands/places.mjs";
import { catalogueHash, parseCatalogue } from "../kit/lib/catalogue.js";
import { checkRegion } from "../kit/lib/check.js";
import { inParallel } from "../kit/lib/parallel.js";
import { listNumber, rosterHash } from "../kit/lib/region.js";
import { roomInTotal } from "../kit/lib/tally.js";
import { alone, exists, folderHash, inRoot, isStarted, readJson, sha256, writeJson } from "./files.mjs";
import { readRecords, sources } from "./records.mjs";
import { REGIONS } from "./regions.mjs";

const KIT = inRoot("kit");
const CATALOGUE = inRoot("shared", "catalogue", "catalogue.json");
const AT_ONCE = Math.max(2, Math.min(12, availableParallelism() - 2));
const PERMISSION = process.allowedNodeEnvironmentFlags.has("--permission")
  ? "--permission"
  : "--experimental-permission";
const STATEMENT =
  "This desk was built from records NHS England publishes. The hospital does not run it and has not checked it.";

const privateFileOf = ({ home }) => path.join(home, "desk.private.json");

/**
 * Builds what is not up to date yet, and returns the folder with the nine regions. With `strict` it
 * also looks at every table of those that are, the way a stranger can.
 */
export async function buildDesks({ out = inRoot("dist", "desks"), strict = false } = {}) {
  return alone(inRoot(".private", "build-desks.lock"), async () => {
    const catalogue = parseCatalogue(await readFile(CATALOGUE, "utf8"));
    const desks = await readJson(inRoot("data", "desks.json"));
    const { files, years } = await sources();
    const edition = `proms-${years[0].slice(0, 4)}-${years.at(-1).slice(5)}`;
    const answers = await splitAnswers(files, desks, catalogue);
    const kit = (await folderHash(path.join(KIT, "lib"))) + (await folderHash(path.join(KIT, "commands")));
    for (const region of REGIONS) {
      const members = desks
        .filter((desk) => desk.region === region.id)
        .map((desk) => ({ ...desk, home: inRoot(".private", "desks", desk.code), answers: answers.get(desk.code) }));
      await buildRegion({
        region,
        edition,
        desks: members,
        catalogueFile: CATALOGUE,
        kit,
        agreement: inRoot(".private", "regions", region.id),
        site: path.join(out, region.id),
        strict,
      });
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
      if (!answers.has(code))
        throw new Error(
          `data/desks.json has no desk ${code}, but data/raw/${file} has answers from it. Add the hospital to data/hospitals.json, then run "node tools/desk-names.mjs".`,
        );
      answers.get(code).push({ joint, name: `${joint}-${year}.csv`, text: [headings, ...own, ""].join("\n") });
    }
  }
  return answers;
}

/**
 * Builds one region.
 *
 * :param desks: { code, name, home, answers } for each. `home` is the folder that stands for the
 *   desk's own computer
 * :param kit: a hash of the kit. Another one may write other files
 * :param agreement: the folder for the list of desks
 * :param site: the folder of the region's site
 */
export async function buildRegion({ region, edition, desks, catalogueFile, kit, agreement, site, strict = false }) {
  await inParallel(desks, AT_ONCE, putAnswers);

  // Everything the region's tables depend on. A new edition starts only when some of it changes.
  const catalogue = parseCatalogue(await readFile(catalogueFile, "utf8"));
  const content = sha256(
    JSON.stringify([
      await catalogueHash(catalogue),
      desks.map(({ code, name, answers }) => [code, name, answers.map(({ text }) => sha256(text))]),
    ]),
  );
  const roster = path.join(agreement, "roster.json");
  const agreedFor = await readFile(path.join(agreement, "made-for.txt"), "utf8").catch(() => null);
  const haveKeys = (await Promise.all(desks.map((desk) => exists(privateFileOf(desk))))).every(Boolean);
  const isNew = agreedFor !== content || !haveKeys;
  if (isNew) {
    await rm(agreement, { recursive: true, force: true }); // if this stops halfway, the next build starts here again
    await inParallel(desks, AT_ONCE, makeKeys);
    const sharedFiles = desks.map(({ home }) => path.join(home, "desk.public.json"));
    await mkdir(agreement, { recursive: true });
    await runKit(
      [
        "roster",
        "--region",
        region.id,
        "--name",
        region.name,
        "--catalogue",
        catalogueFile,
        "--out",
        roster,
        "--edition",
        edition,
        ...sharedFiles,
      ],
      { reads: [catalogueFile, ...sharedFiles], writes: [agreement] },
    );
    await writeFile(path.join(agreement, "made-for.txt"), content);
  }

  const stamp = { roster: await rosterHash(await readJson(roster)), kit };
  const stampFile = `${site}.stamp.json`;
  const built = await readJson(stampFile).catch(() => ({}));
  // region.json is written last. A build that was stopped halfway doesn't have it.
  if (built.roster === stamp.roster && built.kit === stamp.kit && (await exists(path.join(site, "region.json")))) {
    if (!strict || (await isSound(site))) {
      console.log(`${region.name}: ${desks.length} desks, up to date`);
      return;
    }
    console.log(`${region.name}: the files are not as they were built, so they are built again`);
  }
  await rm(site, { recursive: true, force: true });
  // The hospitals would compare this number among themselves. Here there is only one of us.
  const list = await listNumber(await readJson(roster));
  // Nor does a desk know how many people the others have. Here all of them can be counted.
  const people = desks
    .flatMap(({ answers }) => answers)
    .reduce((sum, { text }) => sum + text.trim().split("\n").length - 1, 0);
  const hasRoom = people <= roomInTotal(await readJson(roster));
  const failures = await inParallel(desks, AT_ONCE, (desk) =>
    publish(desk, { roster, list, site, catalogueFile, hasRoom }).then(
      () => null,
      (error) => error,
    ),
  );
  const failure = failures.find(Boolean);
  if (failure) {
    if (isNew) throw failure;
    // Another kit may count in another way. Then the desks refuse to publish under an edition that they have used, as they should.
    console.log(`${region.name}: the desks can't publish under their old edition any more, so a new edition starts`);
    await rm(agreement, { recursive: true });
    return buildRegion({ region, edition, desks, catalogueFile, kit, agreement, site, strict });
  }
  await runKit(["bundle", "--roster", roster, "--catalogue", catalogueFile, "--site", site], {
    reads: [roster, catalogueFile],
    writes: [site],
  });
  await writeJson(stampFile, stamp);
  console.log(`${region.name}: ${desks.length} desks published, packed and checked`);
}

const isSound = async (site) => (await checkRegion(folderReader(site))).findings.every(({ ok }) => ok);

/** The desk's folder with its answers. */
async function putAnswers({ home, answers }) {
  await mkdir(home, { recursive: true });
  await Promise.all(answers.map((file) => writeFile(path.join(home, file.name), file.text)));
}

/** New keys for a desk. The old ones go, because they belong to an old edition. */
async function makeKeys({ code, name, home }) {
  await rm(privateFileOf({ home }), { force: true });
  await runKit(["keys", "--code", code, "--name", name, "--out", home], { writes: [home] });
}

async function publish({ code, home, answers }, { roster, list, site, catalogueFile, hasRoom }) {
  const folder = path.join(site, code.toLowerCase());
  await mkdir(folder, { recursive: true });
  // Every desk gives its own figures, all of them, because these records are public.
  await runKit(
    [
      "publish",
      "--private",
      privateFileOf({ home }),
      "--roster",
      roster,
      "--catalogue",
      catalogueFile,
      "--site",
      site,
      "--list",
      list,
      "--own-figures",
      "--records-are-public",
      ...(hasRoom ? ["--accept-large"] : []),
      "--statement",
      STATEMENT,
      ...answers.flatMap(({ joint, name }) => ["--answers", `${joint}=${path.join(home, name)}`]),
    ],
    { reads: [roster, catalogueFile], writes: [home, folder] },
  );
}

/** Runs one command of the kit in its own process. It can touch only the given files and folders. */
export function runKit(args, { reads = [], writes }) {
  const flags = [
    PERMISSION,
    ...[KIT, ...reads, ...writes].map((place) => `--allow-fs-read=${place}`),
    ...writes.map((place) => `--allow-fs-write=${place}`),
  ];
  return new Promise((resolve, reject) => {
    execFile(
      process.execPath,
      ["--no-warnings", ...flags, path.join(KIT, "desk.mjs"), ...args],
      { maxBuffer: 1e7 },
      (error, output, problem) => {
        if (error) reject(new Error(`The kit's "${args[0]}" failed: ${problem.trim() || error.message}`));
        else resolve(output);
      },
    );
  });
}

if (isStarted(import.meta)) {
  await buildDesks().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
