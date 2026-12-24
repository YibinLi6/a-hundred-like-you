// Builds the partner sites for these tests, and reads their pages or serves them to a browser.

import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";
import { build } from "../../../tools/build.mjs";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { sitesOf, withFreeAi } from "../../../tools/origins.mjs";
import { REGIONS } from "../../../tools/regions.mjs";
import { addressOf, serveSite } from "../../../tools/serve.mjs";
import { serveRelay } from "../../../worker/dev.mjs";
import { NEEDS_DATA } from "../../needs.mjs";
import { startModel } from "../../page/helpers/model.mjs";

/** Why there are no hospital desks here, or false. The evidence desk and the recovery desk need no records. */
export { NEEDS_DATA };

/** For what has to be ready before the tests. That takes seconds, but minutes on a computer that is busy with other things. */
export const PATIENCE = { timeout: 1_200_000 };

/** The name of the folder that the site of a region is built into. */
export const folderOf = (region) => `desks-${region}`;

/** Pages that are only read are built here, without our relay. It is kept, so that the next run writes only what changed. */
const OUT = inRoot("dist", "partner-pages-test");
/** Where our source code is in the pages that a browser opens. Those that are only read name no such place, because it isn't public yet. */
export const SOURCE = "https://example.com/someone/our-code";
/** The addresses in those pages. Nobody opens them. */
export const NOWHERE = originsFrom((name) => `https://${name}.example`);

function originsFrom(address) {
  const [main, evidence, recovery] = ["main", "evidence", "recovery"].map(address);
  return { main, evidence, recovery, desks: Object.fromEntries(REGIONS.map(({ id }) => [id, address(folderOf(id))])) };
}

async function buildInto(out, origins) {
  const { problems } = await build({ origins, out }), wrong = problems.filter((problem) => !(NEEDS_DATA && problem.startsWith("the desks:")));
  if (wrong.length > 0) throw new Error(`The sites could not be built.\n${wrong.join("\n")}`);
}

export const buildSites = () => buildInto(OUT, NOWHERE);

/**
 * Builds a copy of its own and serves it at ports that are free, so that it is in nobody's way.
 *
 * :return: { addresses, model, close }, with the address of each site by the name of its folder. "stranger"
 *     is a site that is not ours: an empty page with the official runtime. model stands in for the one
 *     behind our relay
 */
export async function openSites() {
  const home = await mkdtemp(path.join(tmpdir(), "partner-pages-")), out = path.join(home, "sites"), servers = new Map();
  const model = await startModel();
  const close = async () => {
    await model.close();
    for (const server of servers.values()) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
    await rm(home, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  };
  try {
    // A server starts before there is anything to serve: its address belongs into the pages.
    for (const name of [...Object.keys(sitesOf(NOWHERE)), "stranger"]) servers.set(name, await serveSite(path.join(out, name), 0));
    const origins = originsFrom((name) => addressOf(servers.get(name)));
    servers.set("relay", await serveRelay({ port: 0, origin: withFreeAi(origins).join(), modelUrl: model.url }));
    await buildInto(out, { ...origins, source: SOURCE, relay: `${addressOf(servers.get("relay"))}/v1` });
    await cp(path.join(out, "recovery", "runtime"), path.join(out, "stranger", "runtime"), { recursive: true });
    await writeFile(path.join(out, "stranger", "index.html"), "<!doctype html><title>A site that is not ours</title><link rel=icon href=data:,>");
  } catch (error) {
    await close();
    throw error;
  }
  return { addresses: Object.fromEntries([...servers].map(([name, server]) => [name, addressOf(server)])), model, close };
}

export const readPage = (...parts) => readFile(path.join(OUT, ...parts), "utf8");
export const readBuilt = (...parts) => readJson(path.join(OUT, ...parts));

/** Everything the pages are made from. */
export async function readSources() {
  const [evidenceNotes, recoveryNotes] = await Promise.all(["evidence", "recovery"].map((site) => readFile(inRoot("sites", site, "SOURCES.md"), "utf8")));
  const [catalogue, facts, desks, evidence, recovery, limits] = await Promise.all([
    "shared/catalogue/catalogue.json", "shared/catalogue/facts.json", "data/desks.json",
    "sites/evidence/cards.json", "sites/recovery/cards.json", "research/results/hospital_limits.json",
  ].map((file) => readJson(inRoot(...file.split("/")))));
  return { catalogue, facts, desks, evidence, recovery, limits, regions: REGIONS.map(({ id }) => id), notes: { evidence: evidenceNotes, recovery: recoveryNotes } };
}

/** The installed Chrome, without a window. */
export const openBrowser = () => chromium.launch({ channel: "chrome", headless: true });

/**
 * Reads pages without opening them. `read(document, text, texts)` runs in the browser for each one,
 * and what it returns comes back. text() gives the words of a node, texts() those of a selector.
 */
export async function readAll(browser, pages, read) {
  const page = await browser.newPage(), found = [];
  try {
    for (const html of pages) {
      found.push(await page.evaluate(([html, read]) => {
        const parsed = new DOMParser().parseFromString(html, "text/html");
        const text = (node) => node?.textContent.replace(/\s+/g, " ").trim() ?? null;
        const texts = (root, selector) => [...root.querySelectorAll(selector)].map(text);
        return new Function("document", "text", "texts", `return (${read})(document, text, texts)`)(parsed, text, texts);
      }, [html, read.toString()]));
    }
  } finally {
    await page.close();
  }
  return found;
}
