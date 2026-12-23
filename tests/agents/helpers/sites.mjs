// Builds all our websites for the tests, at twelve web addresses of their own, and serves them the way
// the real host does. The two partner desks get the sample cards of tests/agents/fixtures.

import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import { build } from "../../../tools/build.mjs";
import { inRoot } from "../../../tools/files.mjs";
import { sitesOf } from "../../../tools/origins.mjs";
import { serveSite } from "../../../tools/serve.mjs";

const local = (port) => `http://localhost:${port}`;

export const ORIGINS = {
  main: local(8260),
  evidence: local(8261),
  recovery: local(8262),
  desks: Object.fromEntries(["north-east", "north-west", "yorkshire", "east-midlands", "west-midlands", "east", "london", "south-east", "south-west"].map((region, i) => [region, local(8271 + i)])),
};

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const fixture = (name) => readFile(new URL(`../fixtures/${name}`, import.meta.url));

// Kept between runs, so that only what changed is copied again: there are 15,000 files.
const OUT = inRoot("dist", "agents-test");

/**
 * Builds everything into dist/agents-test.
 *
 * :param sampleCards: false to use the cards in sites/ as they are
 * :param relay: the address of a relay, for a main page with a free allowance
 * :return: what could not be built, as sentences
 */
export async function buildSites({ sampleCards = true, relay } = {}) {
  const { problems } = await build({ env: "local", origins: relay ? { ...ORIGINS, relay } : ORIGINS, out: OUT });
  if (sampleCards) await useSampleCards(OUT);
  return problems;
}

/**
 * Builds and serves everything.
 *
 * :param sampleCards, relay: see buildSites
 * :param only: names of the sites to serve, such as ["main", "evidence"]. All of them without it
 * :return: { out, origins, problems, close() }
 */
export async function openSites({ sampleCards = true, relay, only = null } = {}) {
  const problems = await buildSites({ sampleCards, relay });
  const servers = [];
  const close = async () => {
    for (const server of servers) {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
  };
  try {
    for (const [name, origin] of Object.entries(sitesOf(ORIGINS))) {
      if (!only || only.includes(name)) servers.push(await serveSite(path.join(OUT, name), Number(new URL(origin).port)));
    }
  } catch (error) {
    await close();
    throw error;
  }
  return { out: OUT, origins: ORIGINS, problems, close };
}

async function useSampleCards(folder) {
  const epochPath = path.join(folder, "main", "epoch.json");
  const epoch = JSON.parse(await readFile(epochPath, "utf8"));
  for (const desk of ["evidence", "recovery"]) {
    const cards = await fixture(`${desk}-cards.json`);
    await writeFile(path.join(folder, desk, "cards.json"), cards);
    epoch.cards[desk] = { url: `${ORIGINS[desk]}/cards.json`, sha256: sha256(cards) };
  }
  await writeFile(epochPath, JSON.stringify(epoch));
}

/** The installed Chrome, without a window. */
export const openBrowser = (options = {}) => chromium.launch({ channel: "chrome", headless: true, ...options });
