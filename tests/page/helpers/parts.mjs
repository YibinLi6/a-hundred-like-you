// What the files page-*.test.mjs and trouble.test.mjs have in common: the main page in the installed Chrome, on sites that are
// served the way they will be online. A model that the tests write stands in for the AI, and everything between it and the page
// is real. Each file is a process of its own, with sites and a browser for itself, so a computer does several of them at once.

import { after, before, describe } from "node:test";
import { NEEDS_DATA } from "../../needs.mjs";
import { openSites } from "./sites.mjs";
import { browser } from "./window.mjs";

const skip = NEEDS_DATA || (browser ? false : "needs Google Chrome");

/** Two windows at once, but each part has its own turn. `parts` has a function from ../parts for each name. */
export function testParts(parts) {
  const world = { sites: null };
  let opening;

  before(() => (opening = open()));
  after(async () => {
    await opening.catch(() => {}); // Node doesn't wait for `before` when none of these tests is chosen, so this does.
    await browser?.close();
    await world.sites?.close();
  });

  async function open() {
    if (!skip) world.sites = await openSites();
  }

  for (const [name, tests] of Object.entries(parts)) describe(name, { concurrency: 2, skip }, () => tests(world));
}
