// Two words, and what we mean by them. An agentic website has a page, a manifest and an agent of its
// own: the main site, the evidence desk, the recovery desk, and the desk of every hospital. A web
// address is where they are served from. Online each website has one of its own. On this computer there
// are far fewer of them, because the desks of a region share one.

import path from "node:path";
import { filesIn } from "./files.mjs";

/**
 * What is built, in these words: "259 agentic websites at 12 web addresses", or "259 agentic websites, each at a web
 * address of its own". An address for which nothing was built doesn't count, as when the files from NHS England are missing.
 *
 * :param out: the folder that holds a folder for each web address
 * :param names: those folders
 */
export async function sayWebsites(out, names) {
  const found = await Promise.all(names.map((name) => countIn(path.join(out, name))));
  const all = found.reduce((sum, number) => sum + number, 0),
    addresses = found.filter((number) => number > 0).length,
    websites = count(all, "agentic website");
  return all > 1 && all === addresses
    ? `${websites}, each at a web address of its own`
    : `${websites} at ${count(addresses, "web address", "es")}`;
}

/** How many there are in one folder. A manifest without a page beside it is only a copy for the bridge. */
async function countIn(folder) {
  const files = new Set(await filesIn(folder).catch(() => []));
  return [...files].filter(
    (file) =>
      path.basename(file) === "agent-manifest.json" && files.has(file.replace("agent-manifest.json", "index.html")),
  ).length;
}

const count = (number, what, plural = "s") => `${number} ${what}${number === 1 ? "" : plural}`;
