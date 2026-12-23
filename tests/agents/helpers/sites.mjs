// All our websites for the tests of the agents. The two partner desks get the sample cards of
// tests/agents/fixtures, so that no test depends on what a card says.

import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import { openSites as openAll } from "../../sites.mjs";

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const fixture = (name) => readFile(new URL(`../fixtures/${name}`, import.meta.url));

/**
 * Builds and serves everything at ports that are free.
 *
 * :param sampleCards: false to use the cards in sites/ as they are
 * :param before, :return: see tests/sites.mjs
 */
export const openSites = ({ sampleCards = true, before } = {}) => openAll({ before, after: sampleCards ? useSampleCards : undefined });

async function useSampleCards(folder, origins) {
  const epochPath = path.join(folder, "main", "epoch.json");
  const epoch = JSON.parse(await readFile(epochPath, "utf8"));
  for (const desk of ["evidence", "recovery"]) {
    const cards = await fixture(`${desk}-cards.json`);
    await writeFile(path.join(folder, desk, "cards.json"), cards);
    epoch.cards[desk] = { url: `${origins[desk]}/cards.json`, sha256: sha256(cards) };
  }
  await writeFile(epochPath, JSON.stringify(epoch));
}

/** The installed Chrome, without a window. */
export const openBrowser = (options = {}) => chromium.launch({ channel: "chrome", headless: true, ...options });
