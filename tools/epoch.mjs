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
 * :param out: the folder with what is built so far, for the cards of the two partner desks
 */
export async function epochFile({ data, origins, out, catalogue }) {
  const regions = await Promise.all(REGIONS.map(async ({ id, name }) => {
    const file = await readFile(path.join(data, id, "region.json"));
    const region = parseFile(file.toString("utf8"), "region.json");
    await checkRegionFile(region);
    const { epoch, noise, desks, bundles } = region;
    const pins = Object.fromEntries(Object.entries(bundles).map(([question, { bin }]) => [question, bin]));
    return { id, name, origin: origins.desks[id], epoch, noise, desks: desks.length, sha256: sha256(file), bundles: pins };
  }));
  const cards = {};
  for (const partner of ["evidence", "recovery"]) {
    const file = await readFile(path.join(out, partner, "cards.json")).catch(() => null);
    if (file) cards[partner] = { url: `${origins[partner]}/cards.json`, sha256: sha256(file) };
  }
  const epoch = {
    format: FORMAT,
    catalogue: await catalogueHash(catalogue),
    desks: sha256(await readFile(inRoot("data", "desks.json"))),
    regions,
    cards,
  };
  return `${JSON.stringify(epoch, null, 1)}\n`;
}
