// Puts all our agentic websites online at Cloudflare. Each of the twelve web addresses is a Worker
// that only serves files.
//
//   node tools/deploy.mjs --dry-run         builds and checks everything, and sends nothing
//   node tools/deploy.mjs                   builds, checks, sends, and compares what is online
//   node tools/deploy.mjs --only evidence   one web address only. Repeat it for more.
//   node tools/deploy.mjs --relay           also the relay for our free AI allowance, from worker/
//   node tools/deploy.mjs --check           only compares what is online with a fresh build
//
// You need a Cloudflare account that is signed in on this computer. Its name must be the "account"
// in tools/origins.json, because every website is built with the addresses of the others.

import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { sayWebsites } from "./agentic.mjs";
import { build } from "./build.mjs";
import { buildDesks } from "./build-desks.mjs";
import { checkLive } from "./check-live.mjs";
import { inRoot, isStarted, writeJson } from "./files.mjs";
import { leftoversIn, readPrivate } from "./leftovers.mjs";
import { missingIn } from "./missing.mjs";
import { originsOf, sitesOf } from "./origins.mjs";

const WRANGLER = "wrangler@4.177.0";
const COMPATIBILITY_DATE = "2026-12-01";
const OUT = inRoot("dist", "prod");
const NEW_ADDRESS = 180_000; // milliseconds until a new address answers everywhere

/** The main site goes last. Its epoch.json names the files of all the others, so they must be there first. */
export function inOrder(sites) {
  const { main, ...others } = sites;
  return [...Object.entries(others), ...(main ? [["main", main]] : [])];
}

/** The name of a Worker is the first part of its address. */
export const workerName = (origin) => new URL(origin).hostname.split(".")[0];

/** Settings for a Worker without any code: it hands out the files of one folder. */
export const settingsFor = (name, origin) => ({
  name: workerName(origin),
  compatibility_date: COMPATIBILITY_DATE,
  workers_dev: true,
  preview_urls: false,
  send_metrics: false,
  assets: { directory: name, not_found_handling: "404-page" },
});

async function main() {
  const { values } = parseArgs({ options: {
    "dry-run": { type: "boolean", default: false },
    check: { type: "boolean", default: false },
    only: { type: "string", multiple: true, default: [] },
    relay: { type: "boolean", default: false },
  } });
  const origins = originsOf("prod");
  const all = sitesOf(origins);
  const unknown = values.only.filter((name) => !all[name]);
  if (unknown.length > 0) throw new Error(`There is no web address called "${unknown[0]}". There are: ${Object.keys(all).join(", ")}.`);

  const chosen = Object.fromEntries(Object.entries(all).filter(([name]) => values.only.length === 0 || values.only.includes(name)));

  await buildCleanly(chosen, [...Object.values(all), origins.relay]);
  if (values.check) return report(await checkLive(chosen, OUT), origins);

  if (!values["dry-run"]) await makeSureSomebodyIsSignedIn();
  for (const [name, origin] of inOrder(chosen)) {
    console.log(`\n${name}  ${origin}`);
    await writeJson(path.join(OUT, `${name}.wrangler.json`), settingsFor(name, origin));
    await send(["--config", `${name}.wrangler.json`], OUT, origin, values["dry-run"]);
  }
  if (values.relay) {
    const { origin } = new URL(origins.relay);
    console.log(`\nrelay  ${origin}`);
    await send(["--name", workerName(origin), "--var", `ALLOWED_ORIGINS:${origins.main}`], inRoot("worker"), origin, values["dry-run"]);
    console.log("The relay also needs a secret, once: see step 4 in worker/README.md.");
  }
  if (values["dry-run"]) return console.log("\nThis was a dry run. Nothing was sent.");
  console.log("\nComparing what is online with what was built.");
  return report(await checkLive(chosen, OUT, { patience: NEW_ADDRESS }), origins);
}

/** Builds everything, because our websites name each other's files, and looks through what is to be sent. */
async function buildCleanly(sites, addresses) {
  await buildDesks({ strict: true });
  const { problems } = await build({ env: "prod" });
  if (problems.length > 0) throw new Error(`The build is not complete:\n${indented(problems)}`);
  const secret = await readPrivate();
  const leftovers = [];
  for (const name of Object.keys(sites)) leftovers.push(...await leftoversIn(path.join(OUT, name), secret, addresses));
  const missing = await missingIn(sites, OUT);
  const wrong = [
    ...(leftovers.length > 0 ? [`These files must not go online as they are:\n${indented(leftovers)}`] : []),
    ...(missing.length > 0 ? [`Something is still missing:\n${indented(missing)}`] : []),
  ];
  if (wrong.length > 0) throw new Error(wrong.join("\n\n"));
  console.log(`Built: ${await sayWebsites(OUT, Object.keys(sites))}. Nothing that goes online is private, and every link between their pages leads somewhere.`);
}

const indented = (lines) => [...lines.slice(0, 20), ...(lines.length > 20 ? [`and ${lines.length - 20} more`] : [])].map((line) => `  ${line}`).join("\n");

function report({ checked, problems }, origins) {
  if (problems.length > 0) throw new Error(`What is online is not what was built:\n${indented(problems)}`);
  console.log(`${checked} files were fetched. Every one is the file we built, with the headers we asked for.\n\nNow check it as a stranger: node kit/desk.mjs verify ${origins.main}`);
}

/** Without this, wrangler would open a sign-in page by itself in the middle of the work. */
async function makeSureSomebodyIsSignedIn() {
  const { output } = await wrangler(["whoami", "--json"], { quiet: true });
  if (/"loggedIn":\s*true/.test(output)) return;
  throw new Error(`Nobody is signed in to Cloudflare on this computer. Run "npx ${WRANGLER} login" yourself, then start this again. To try everything without an account, add --dry-run.`);
}

/** Sends one Worker, and makes sure that it ended up at the web address the others know. */
async function send(args, folder, origin, dryRun) {
  const notes = await mkdtemp(path.join(tmpdir(), "deploy-"));
  const file = path.join(notes, "output.ndjson");
  try {
    const { status } = await wrangler(["deploy", ...args, ...(dryRun ? ["--dry-run"] : [])], { folder, env: { WRANGLER_OUTPUT_FILE_PATH: file } });
    if (status !== 0) throw new Error(`${origin} could not be sent. The lines above say why.`);
    if (dryRun) return;
    const lines = (await readFile(file, "utf8").catch(() => "")).split("\n").filter(Boolean).map((line) => JSON.parse(line));
    const targets = lines.flatMap(({ targets: addresses }) => addresses ?? []);
    if (targets.length > 0 && !targets.some((target) => target.includes(new URL(origin).host))) {
      throw new Error(`Cloudflare put this at ${targets[0]}, but it was built for ${origin}. Change "account" in tools/origins.json to the name in Cloudflare's address, and start again.`);
    }
  } finally {
    await rm(notes, { recursive: true, force: true });
  }
}

/** Runs Cloudflare's own tool at a fixed version, without its usage statistics and advertisements. */
function wrangler(args, { folder = inRoot(), env = {}, quiet = false } = {}) {
  return new Promise((resolve, reject) => {
    // On Windows npx is a script that only a shell can start. Nothing in args needs quoting.
    const child = spawn(["npx", "--yes", WRANGLER, ...args].join(" "), {
      cwd: folder,
      env: { ...process.env, WRANGLER_SEND_METRICS: "false", WRANGLER_HIDE_BANNER: "true", ...env },
      shell: true,
      stdio: quiet ? ["ignore", "pipe", "pipe"] : "inherit",
    });
    let output = "";
    for (const stream of [child.stdout, child.stderr]) stream?.on("data", (data) => { output += data; });
    child.on("error", reject);
    child.on("close", (status) => resolve({ status, output }));
  });
}

if (isStarted(import.meta)) {
  await main().catch((error) => {
    console.error(`\n${error.message}`);
    process.exitCode = 1;
  });
}
