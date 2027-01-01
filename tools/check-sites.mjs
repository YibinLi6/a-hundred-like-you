// Puts our agentic websites through the challenge's own check, vendor/conformance/check_site.mjs,
// which the organisers run, too. It builds a fresh copy into a temporary folder and serves it on free
// ports, so it never gets in the way of "npm run serve" or of another build. Afterwards nothing is
// left of it.
//
//   npm run check              one at each web address: the main site, both partner desks, and one
//                              hospital's desk in each region. This takes about 15 minutes with 4
//                              processors. Most of that time the check waits.
//   npm run check -- --all     every agentic website, with the desks of all hospitals. This takes
//                              hours, and writes docs/checks/official-check.json.
//   npm run check -- --live    the websites as they are online, not a fresh copy. Also with --all.
//   npm run check -- --example garden-club   an example that has a web address of its own, and nothing else.
//                              Also with --live.
//
// It needs Chrome. If yours isn't in the usual place, put its path into the variable CHROME. It also needs
// the internet: at the end it asks api.otari.ai whether our pages may talk to it. Without an answer no
// website passes, and the check says why.
// The check asks a real model only if you give it a key for that: see "Keys" in
// vendor/conformance/README.md.

import { spawn } from "node:child_process";
import { once } from "node:events";
import { rmSync } from "node:fs";
import { mkdtemp, readFile } from "node:fs/promises";
import { availableParallelism, tmpdir } from "node:os";
import path from "node:path";
import { parseArgs } from "node:util";
import { inParallel } from "../kit/lib/parallel.js";
import { websiteOf } from "../shared/count/websites.js";
import { ChromeSession } from "../vendor/conformance/chrome_session.mjs";
import { build, buildExamples } from "./build.mjs";
import { inRoot, isStarted, readJson, writeJson } from "./files.mjs";
import { originsOf, sitesOf } from "./origins.mjs";
import { REGIONS } from "./regions.mjs";
import { addressOf, serveSite } from "./serve.mjs";

const CHECK = inRoot("vendor", "conformance", "check_site.mjs");
/** Every website needs a Chrome of its own. Four at once leave a computer with 16 processors some room. */
const AT_ONCE = Math.min(4, Math.max(2, Math.floor(availableParallelism() / 4)));
const SIGNALS = ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"];

/**
 * The agentic websites to check, as { name, url }: the main site, the two partner desks, and one
 * hospital's desk in each region. With `all`, the desks of all hospitals.
 */
export function sitesToCheck(origins, desks, all) {
  const hospitals = REGIONS.flatMap(({ id }) => {
    const there = desks.filter(({ region }) => region === id);
    return (all ? there : there.slice(0, 1)).map(({ code, name }) => ({
      name,
      url: websiteOf({ origin: origins.desks[id], websites: origins.hospital && { at: origins.hospital } }, code),
    }));
  });
  return [
    { name: "The main site", url: `${origins.main}/` },
    { name: "The evidence desk", url: `${origins.evidence}/` },
    { name: "The recovery desk", url: `${origins.recovery}/` },
    ...hospitals,
  ];
}

/** Runs the official check, and can stop it at any moment. */
export class Checks {
  #running = new Set();
  #isStopped = false;

  /**
   * :param home: a folder for everything the check and its Chrome write
   * :param isLive: whether the websites are online, and not on this computer
   * :param check: the script to run
   */
  constructor(home, { isLive = false, check = CHECK } = {}) {
    Object.assign(this, { home, isLive, check });
  }

  /**
   * Checks agentic websites, a few at a time, and prints a line for each as soon as it is done.
   *
   * :return: how many passed. After stop() there is no answer, so that nobody takes half a count for a whole one.
   */
  async run(sites, { atOnce = AT_ONCE, print = console.log } = {}) {
    const results = await inParallel(sites, atOnce, async ({ name, url }) => {
      const { passed, words } = await this.#one(url);
      if (!this.#isStopped) print([`${passed ? "PASS" : "FAIL"}  ${url}  ${name}`, ...words].join("\n      "));
      return passed;
    });
    if (this.#isStopped) return new Promise(() => {});
    return results.filter(Boolean).length;
  }

  /** Ends every check that is running and starts no other. */
  async stop() {
    this.#isStopped = true;
    await Promise.all(
      [...this.#running].map((child) => {
        const end = once(child, "close");
        child.kill("SIGINT"); // the check then closes its Chrome
        return end;
      }),
    );
  }

  /** The check says itself when it couldn't finish, as on a very busy computer. Then it gets a second try. */
  async #one(url) {
    const report = await this.#report(url);
    return tell(report.retry ? await this.#report(url) : report, this.isLive);
  }

  async #report(url) {
    if (this.#isStopped) return {};
    // Behind a proxy, Node has a warning of its own to say, and it would stand before the check's words.
    const env = { ...process.env, NODE_NO_WARNINGS: "1", TMPDIR: this.home, TEMP: this.home, TMP: this.home };
    const child = spawn(process.execPath, [this.check, url, ...(this.isLive ? [] : ["--local-site"]), "--json"], {
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    this.#running.add(child);
    const said = { stdout: "", stderr: "" };
    for (const stream of ["stdout", "stderr"])
      child[stream].setEncoding("utf8").on("data", (text) => {
        said[stream] += text;
      });
    await once(child, "close");
    this.#running.delete(child);
    try {
      return JSON.parse(said.stdout);
    } catch {
      return {
        result: "FAIL",
        summary: `${said.stdout}${said.stderr}`.trim() || "The check ended without a word.",
        checks: [],
      };
    }
  }
}

/** Whether a website passed without a warning, and if not, why, in the check's own words. */
function tell({ result, summary, checks }, isLive) {
  const bad = (list) => (list ?? []).filter(({ status }) => status === "fail" || status === "warn");
  // On this computer every address is http, which is fine here.
  const reasons = (checks ?? [])
    .filter(({ code }) => isLive || code !== "S2")
    .flatMap(({ code, id, findings }) => bad(findings).map(({ message }) => `${code} ${id}: ${message}`));
  return result === "PASS" && !reasons.length
    ? { passed: true, words: [] }
    : { passed: false, words: [summary, ...reasons] };
}

/** Starts a server for each web address on a port that is free. The folders may still be empty. */
async function serveOnFreePorts(out) {
  const local = originsOf("local"),
    address = {};
  for (const name of Object.keys({ ...sitesOf(local), ...local.examples })) {
    address[name] = addressOf(await serveSite(path.join(out, name), 0));
  }
  const { main, evidence, recovery } = address,
    examples = Object.fromEntries(Object.keys(local.examples).map((name) => [name, address[name]]));
  return {
    main,
    evidence,
    recovery,
    desks: Object.fromEntries(REGIONS.map(({ id }) => [id, address[`desks-${id}`]])),
    examples,
  };
}

/** Says what to do if this computer has no Chrome that the check can use. */
export function needChrome(env = process.env) {
  const { binary, note } = ChromeSession.findChrome(null, env);
  if (binary) return;
  const why = note
    ? "it can't use Chromium from a snap"
    : env.CHROME
      ? `there is none at ${env.CHROME}, where the variable CHROME says it is`
      : "there is none in the usual places";
  throw new Error(
    `The check needs Chrome, and ${why}. Install Google Chrome, or put the path of another Chrome or Chromium into the variable CHROME.`,
  );
}

/** Removes a folder that a Chrome may still hold on to for a moment. */
function remove(folder) {
  try {
    rmSync(folder, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  } catch {
    console.error(`${folder} could not be removed. You can delete it.`);
  }
}

/** Builds a fresh copy of everything, serves it, and returns its addresses. */
async function serveCopy(out) {
  console.log("Building a fresh copy of everything.");
  const origins = await serveOnFreePorts(out);
  const problems = [...(await build({ origins, out })).problems, ...(await buildExamples({ origins, out })).problems];
  if (problems.length > 0) throw new Error(`The build is not complete:\n  ${problems.join("\n  ")}`);
  return origins;
}

async function main() {
  const {
    values: { all, live, example },
  } = parseArgs({
    options: {
      all: { type: "boolean", default: false },
      live: { type: "boolean", default: false },
      example: { type: "string" },
    },
  });
  const { examples } = originsOf("prod");
  if (example && !examples[example])
    throw new Error(
      `There is no example called "${example}" with a web address of its own. There are: ${Object.keys(examples).join(", ")}.`,
    );
  needChrome();

  // The name is short because Chrome puts a socket below this folder. On a Mac its whole path can have 103 characters.
  const home = await mkdtemp(path.join(tmpdir(), "c-"));
  const checks = new Checks(home, { isLive: live });
  for (const signal of SIGNALS) {
    process.once(signal, async () => {
      console.log("\nStopping.");
      await checks.stop();
      remove(home);
      process.exit(130);
    });
  }

  try {
    const origins = live ? originsOf("prod") : await serveCopy(path.join(home, "sites"));
    if (example) {
      console.log(`\nChecking the example ${example}, which is not counted among our websites.\n`);
      return (await checks.run([{ name: example, url: `${origins.examples[example]}/` }])) === 1;
    }
    const desks = await readJson(inRoot("data", "desks.json"));
    const sites = sitesToCheck(origins, desks, all);
    const which = all
      ? "the main site, both partner desks and the desks of all hospitals"
      : "the main site, both partner desks, and one hospital's desk in each region";
    console.log(`\nChecking ${sites.length} agentic websites, ${AT_ONCE} at a time: ${which}.\n`);
    const passed = await checks.run(sites);
    console.log(`\n${passed} of ${sites.length} agentic websites pass.`);
    if (!all)
      console.log(
        `That was the three others and one hospital in each region. "npm run check -- ${live ? "--live " : ""}--all" checks all ${sitesToCheck(origins, desks, true).length}.`,
      );
    if (all) {
      const commit = (await readFile(inRoot("vendor", "COMMIT"), "utf8")).trim();
      await writeJson(inRoot("docs", "checks", "official-check.json"), {
        sites: sites.length,
        passed,
        live,
        date: new Date().toISOString().slice(0, 10),
        commit,
      });
    }
    return passed === sites.length;
  } finally {
    remove(home);
  }
}

if (isStarted(import.meta)) {
  const passed = await main().catch((error) => {
    console.error(error.message);
    return false;
  });
  process.exit(passed ? 0 : 1); // the servers would keep it alive
}
