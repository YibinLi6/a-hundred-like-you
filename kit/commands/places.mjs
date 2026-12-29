// Where published regions are read from: a folder on this computer or an address on the web.

import { readdir } from "node:fs/promises";
import path from "node:path";
import { toText } from "../lib/bytes.js";
import { catalogueHash, parseCatalogue } from "../lib/catalogue.js";
import { webReader } from "../lib/open.js";
import { PlainError } from "../lib/plain-error.js";
import { checkEpoch, parseFile } from "../lib/region.js";
import { readBytes } from "./files.mjs";

const isAddress = (place) => /^https?:\/\//.test(place);

/** A function that reads a file in a folder, such as "region.json". */
export const folderReader = (folder) => (file) => readBytes(path.join(folder, file), file);

const has = (read, file) =>
  read(file).then(
    () => true,
    () => false,
  );

/**
 * The regions at a place. A place is one region, a site whose epoch.json lists several, or a folder
 * that holds one folder for each region.
 *
 * :return: a list of { place, read, options }, the last two for openRegion or checkRegion. A site's
 *   epoch.json vouches for its regions: it names the hash that each region.json must have, and what a page
 *   needs of it, so that the page can count without reading that list
 */
export async function regionsAt(place) {
  const read = isAddress(place) ? webReader(place) : folderReader(place);
  if (await has(read, "region.json")) return [{ place, read, options: {} }];
  return isAddress(place) ? regionsOfSite(place, read) : regionsInFolder(place);
}

async function regionsOfSite(place, read) {
  const bytes = await read("epoch.json").catch(({ message }) => {
    throw new PlainError(
      `There is no region to read at ${place}, neither in region.json nor in epoch.json. ${message}`,
    );
  });
  const epoch = parseFile(toText(bytes), "epoch.json");
  await checkEpoch(epoch);
  const { catalogue } = epoch;
  // A site that counts by itself has the catalogue as well, and its page reads the tables with that one.
  if (catalogue && (await catalogueHash(parseCatalogue(toText(await read("catalogue/catalogue.json"))))) !== catalogue)
    throw new PlainError(`The catalogue at ${place} is not the one that its epoch.json names.`);
  return epoch.regions.map((region) => ({
    place: region.origin,
    read: webReader(region.origin),
    options: { pinned: region.sha256, named: { ...region, ...(catalogue && { catalogue }) } },
  }));
}

async function regionsInFolder(folder) {
  const entries = await readdir(folder, { withFileTypes: true }).catch(() => {
    throw new PlainError(`There is no folder ${folder}.`);
  });
  const regions = [];
  for (const entry of entries) {
    const place = path.join(folder, entry.name),
      read = folderReader(place);
    if (entry.isDirectory() && (await has(read, "region.json"))) regions.push({ place, read, options: {} });
  }
  if (regions.length > 0) return regions;
  throw new PlainError(
    `${folder} has no region.json, and neither has any folder in it. Give the folder that "bundle" wrote to.`,
  );
}
