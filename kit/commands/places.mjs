// Where published regions are read from: a folder on this computer or an address on the web.

import { readdir } from "node:fs/promises";
import path from "node:path";
import { sha256, toText } from "../lib/bytes.js";
import { PlainError } from "../lib/plain-error.js";
import { parseFile } from "../lib/region.js";
import { readBytes } from "./files.mjs";

const PATIENCE = 20_000; // milliseconds
const isAddress = (place) => /^https?:\/\//.test(place);

/** A place and a function that reads a file in it, such as "region.json". */
export function folderReader(folder) {
  return { place: folder, read: (file) => readBytes(path.join(folder, file), file) };
}

function addressReader(address) {
  const base = address.endsWith("/") ? address : `${address}/`;
  const read = async (file) => {
    const url = new URL(file, base);
    let response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(PATIENCE) });
      if (response.ok) return new Uint8Array(await response.arrayBuffer());
    } catch {
      throw new PlainError(`${url} does not answer. Check the address and your connection.`);
    }
    throw new PlainError(`${url} is not there. The host answered with status ${response.status}.`);
  };
  return { place: address, read };
}

const readerFor = (place) => (isAddress(place) ? addressReader(place) : folderReader(place));
const has = ({ read }, file) => read(file).then(() => true, () => false);

/**
 * The regions at a place, each as { place, read, pinned }. A place is one region, a site whose
 * epoch.json lists several, or a folder that holds one folder for each region.
 */
export async function regionsAt(place) {
  const here = readerFor(place);
  if (await has(here, "region.json")) return [here];
  if (isAddress(place)) {
    if (!(await has(here, "epoch.json"))) throw new PlainError(`${place} has no region.json and no epoch.json, so no region is published there.`);
    const { regions } = parseFile(toText(await here.read("epoch.json")), "epoch.json");
    return regions.map(({ origin, sha256: pinned }) => ({ ...addressReader(origin), pinned }));
  }
  const entries = await readdir(place, { withFileTypes: true }).catch(() => {
    throw new PlainError(`There is no folder ${place}.`);
  });
  const regions = [];
  for (const entry of entries) {
    const inside = folderReader(path.join(place, entry.name));
    if (entry.isDirectory() && (await has(inside, "region.json"))) regions.push(inside);
  }
  if (regions.length === 0) throw new PlainError(`${place} has no region.json, and neither has any folder in it. Give the folder that "bundle" wrote to.`);
  return regions;
}

/** Reads a file and makes sure that it has the hash somebody else named for it. */
export async function readPinned(read, file, pinned) {
  const bytes = await read(file);
  if (pinned && (await sha256(bytes)) !== pinned) throw new PlainError(`${file} is not the one that was published.`);
  return bytes;
}
