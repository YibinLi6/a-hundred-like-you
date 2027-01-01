// The files the desks publish, read the way anybody can read them: list of regions, a region's
// desks, and each desk's own hidden table. Every file is checked against the fingerprint
// (SHA-256) that was published for it. The arithmetic and the rules for the files are the kit's.

import { websiteOf } from "../../count/websites.js";
import { fromTableFile, partsOf, sha256, toText } from "../../kit/lib/bytes.js";
import { catalogueHash, parseCatalogue, questionOf } from "../../kit/lib/catalogue.js";
import { layoutOf } from "../../kit/lib/layout.js";
import { PlainError } from "../../kit/lib/plain-error.js";
import { checkEpoch, checkRegionFile, parseFile } from "../../kit/lib/region.js";

export const SITE = new URL("../../", import.meta.url);
/** For files that don't fit together: we may be putting new ones online, and that takes a moment. */
const LATER = "The site may be changing right now. Load the page again in a minute.";

export class Published {
  #fetch;
  #epoch;

  /** :param fetch: how to fetch a file, for the experiment that changes one on its way */
  static async open({ fetch = (...request) => globalThis.fetch(...request) } = {}) {
    const published = new Published();
    published.#fetch = fetch;
    try {
      const [epoch, catalogue] = await Promise.all([
        published.file("epoch.json"),
        published.file("catalogue/catalogue.json"),
      ]);
      published.#epoch = parseFile(toText(epoch), "epoch.json");
      await checkEpoch(published.#epoch);
      published.catalogue = parseCatalogue(toText(catalogue));
    } catch (error) {
      throw new PlainError("The list of desks can't be loaded. Check your connection and load the page again.", {
        cause: error,
      });
    }
    if ((await catalogueHash(published.catalogue)) !== published.#epoch.catalogue) {
      throw new PlainError(`The list of questions doesn't fit the list of desks. ${LATER}`);
    }
    return published;
  }

  /** The nine regions: { id, name, origin, desks, sha256, bundles }. `desks` says how many there are. */
  get regions() {
    return this.#epoch.regions;
  }

  /** The address of our source code, once there is one. */
  get source() {
    return this.#epoch.source;
  }

  question(id) {
    const question = questionOf(this.catalogue, id);
    return { question, layout: layoutOf(this.catalogue, question) };
  }

  /**
   * One question's hidden tables of one region, each as its desk published it.
   *
   * :return: a list of { code, name, table, address, page }, in the region's order. `address` is where the desk has the table
   *   itself, and `page` the desk's own page
   */
  async tables(regionId, questionId) {
    const region = this.regions.find(({ id }) => id === regionId);
    const {
      layout: { size },
    } = this.question(questionId);
    const [text, bundle] = await Promise.all([
      this.#pinned(region, "region.json", region.sha256),
      this.#pinned(region, `bundles/${questionId}.bin`, region.bundles?.[questionId]),
    ]);
    const list = parseFile(toText(text), "region.json");
    await checkRegionFile(list);
    if (bundle.length !== list.desks.length * size * 2) {
      throw new PlainError(
        `${region.origin}/bundles/${questionId}.bin doesn't fit the region's list of desks, so it is not used. ${LATER}`,
      );
    }
    const tables = partsOf(bundle, list.desks.length, size);
    return list.desks.map(({ code, name }, i) => ({
      code,
      name,
      table: fromTableFile(tables[i]),
      address: `${websiteOf(region, code)}tables/${questionId}.bin`,
      page: websiteOf(region, code),
    }));
  }

  /**
   * Asks a desk for its table, at its own address.
   *
   * :param desk: one of those that `tables` returned
   * :return: the table, or null when it is not byte for byte the one that the region's file has for this desk
   */
  async own({ address, table }) {
    const { origin, pathname } = new URL(address);
    const bytes = await this.file(pathname.slice(1), { origin });
    if (bytes.length !== table.length * 2) return null;
    const own = fromTableFile(bytes);
    return own.every((number, cell) => number === table[cell]) ? own : null;
  }

  /** Reads a region's file. Without a fingerprint nobody could tell whether it is the right one. */
  #pinned({ origin }, name, fingerprint) {
    if (!fingerprint)
      throw new PlainError(`No fingerprint was published for ${origin}/${name}, so it is not used. ${LATER}`);
    return this.file(name, { origin, sha256: fingerprint });
  }

  /** Reads one file. With a fingerprint it must be exactly the file that was published. */
  async file(name, { origin = SITE.href.replace(/\/$/, ""), sha256: expected } = {}) {
    let response;
    try {
      response = await this.#fetch(`${origin}/${name}`, { credentials: "omit", referrerPolicy: "no-referrer" });
    } catch (error) {
      throw new PlainError(`${new URL(origin).host} can't be reached. Check your connection and load the page again.`, {
        cause: error,
      });
    }
    if (!response.ok) throw new PlainError(`${origin}/${name} is not there. ${LATER}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (expected && (await sha256(bytes)) !== expected) {
      throw new PlainError(`${origin}/${name} is not the file that was published, so it is not used. ${LATER}`);
    }
    return bytes;
  }
}
