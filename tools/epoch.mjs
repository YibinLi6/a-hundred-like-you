import { readFile } from "node:fs/promises";
import path from "node:path";
import { catalogueHash } from "../kit/lib/catalogue.js";
import { checkRegionFile, FORMAT, parseFile } from "../kit/lib/region.js";
import { inRoot, sha256 } from "./files.mjs";
import { REGIONS } from "./regions.mjs";

/**
 * epoch.json, the start of the chain of hashes. The page trusts what comes with it, and this file
 * says exactly which files to accept from our other eleven web addresses.
 *
 * :param data: the folder with the nine regions, from build-desks.mjs
 * :param out: the folder with what is built so far. In a region's site, our build has named the files
 *   it added in the list of desks, so that list counts before the one in `data`. The cards and the plans of
 *   the two partner desks are there, too
 * :param ages: the text of ages.json, from ages.mjs
 */
export async function epochFile({ data, origins, out, catalogue, ages }) {
  const built = (...file) => readFile(path.join(out, ...file)).catch(() => null);
  const regions = await Promise.all(REGIONS.map(async ({ id, name }) => {
    const file = await built(`desks-${id}`, "region.json") ?? await readFile(path.join(data, id, "region.json"));
    const region = parseFile(file.toString("utf8"), "region.json");
    await checkRegionFile(region);
    const { epoch, noise, desks, bundles } = region;
    const pins = Object.fromEntries(Object.entries(bundles).map(([question, { bin }]) => [question, bin]));
    return { id, name, origin: origins.desks[id], epoch, noise, desks: desks.length, sha256: sha256(file), bundles: pins };
  }));
  const cards = {}, plans = {};
  for (const partner of ["evidence", "recovery"]) for (const [pins, name] of [[cards, "cards.json"], [plans, "plan.json"]]) {
    const file = await built(partner, name);
    if (file) pins[partner] = { url: `${origins[partner]}/${name}`, sha256: sha256(file) };
  }
  const epoch = {
    format: FORMAT,
    source: origins.source ?? null, // Check our work links to the code once this is there
    catalogue: await catalogueHash(catalogue),
    desks: sha256(await readFile(inRoot("data", "desks.json"))),
    ages: sha256(ages),
    regions,
    cards,
    plans,
  };
  return `${JSON.stringify(epoch, null, 1)}\n`;
}
