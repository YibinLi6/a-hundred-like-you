// Opens a published region, for a page or a program that wants to count with it.
//
// Files on the web can be cut short, out of date or swapped. So nothing is used here before it has
// been compared with what region.json says about it.

import { fromTableFile, partsOf, sha256, toText } from "./bytes.js";
import { catalogueHash, parseCatalogue, questionOf } from "./catalogue.js";
import { addUp, canBeCounts, toCounts } from "./hide.js";
import { layoutOf } from "./layout.js";
import { PlainError } from "./plain-error.js";
import { checkRegionFile, parseFile } from "./region.js";

const PATIENCE = 20_000; // milliseconds

/** Reads the files of a region from its web address. */
export function webReader(address) {
  const base = address.endsWith("/") ? address : `${address}/`;
  return async (file) => {
    const url = new URL(file, base);
    let response;
    try {
      response = await fetch(url, {
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: AbortSignal.timeout(PATIENCE),
      });
      if (response.ok) return new Uint8Array(await response.arrayBuffer());
    } catch {
      throw new PlainError(`${url} does not answer. Check the address and your connection.`);
    }
    throw new PlainError(`${url} is not there. The host answered with status ${response.status}.`);
  };
}

/**
 * Opens a region and makes sure that its files belong together. Whatever does not fit is an error
 * with a plain message.
 *
 * :param read: a function that takes a path inside the region, such as "region.json", and returns
 *   its bytes. webReader makes one
 * :param options: { pinned }, the SHA-256 that region.json must have, if you know it from somewhere
 *   else. Without it you trust whoever runs the host
 * :return: { region, catalogue, total }. `total("read")` adds up the tables of one question, and
 *   returns { question, layout, counts }
 */
export async function openRegion(read, options = {}) {
  const bytes = await read("region.json");
  if ("pinned" in options && (await sha256(bytes)) !== options.pinned) {
    throw new PlainError(
      "region.json is not the one that was published. It may have been changed since, on purpose or not.",
    );
  }
  const region = parseFile(toText(bytes), "region.json");
  await checkRegionFile(region);
  const catalogue = parseCatalogue(toText(await read("catalogue.json")));
  if ((await catalogueHash(catalogue)) !== region.catalogue) {
    throw new PlainError("catalogue.json is not the one the desks agreed on, so their tables can't be read with it.");
  }
  return { region, catalogue, total: (id) => totalOf(id, read, region, catalogue) };
}

async function totalOf(id, read, region, catalogue) {
  const question = questionOf(catalogue, id);
  const layout = layoutOf(catalogue, question);
  const file = `bundles/${id}.bin`;
  const pinned = region.bundles[id]?.bin;
  if (!pinned)
    throw new PlainError(`region.json has no hash for ${file}, so nobody can tell whether it is the right one.`);
  const bundle = await read(file);
  if ((await sha256(bundle)) !== pinned)
    throw new PlainError(`${file} is not the one that region.json names. It may be cut short, out of date or changed.`);
  const counts = toCounts(addUp(partsOf(bundle, region.desks.length, layout.size).map(fromTableFile)));
  if (!canBeCounts(counts, region.noise)) {
    throw new PlainError(
      `The sum for "${id}" makes no sense, so the random numbers did not cancel. At least one desk published something else than it should have.`,
    );
  }
  return { question, layout, counts };
}
