// The files on our websites that belong together. epoch.json on the main site names each of them by its
// hash, so a page notices when it gets another one.
//
// We may put new files online while a page is open. Then it still has the old epoch.json, and nothing
// that the other websites send fits any more. So whoever finds a changed file reads epoch.json again.

import { sha256, toText } from "../../kit/lib/bytes.js";
import { catalogueHash, parseCatalogue } from "../../kit/lib/catalogue.js";
import { layoutOf } from "../../kit/lib/layout.js";
import { PlainError } from "../../kit/lib/plain-error.js";
import { checkEpoch, checkRegionFile, parseFile } from "../../kit/lib/region.js";

const FROM_THE_NETWORK = { cache: "reload" }; // and not from what the browser has kept

export class Edition {
  #fetch;
  #patience;
  #base;
  #epoch;
  #lists = new Map(); // hash of a region.json > promise of what it says
  #renewing; // the promise of a look at epoch.json, while there is one

  /** How many milliseconds the two lists took that everything starts with. It tells a slow line from a fast one. */
  took = 0;

  /**
   * :param base: the address of the main site
   * :param fetch: how to fetch a file
   * :param patience: how long to wait for a file, in milliseconds
   */
  static async open({ base, fetch, patience }) {
    const edition = new Edition();
    edition.#base = base;
    edition.#fetch = fetch;
    edition.#patience = patience;
    const read = async (options) => {
      const [epoch, catalogue] = await Promise.all([edition.#readEpoch(options), edition.#readCatalogue(options)]);
      return (await catalogueHash(catalogue)) === epoch.catalogue && { epoch, catalogue };
    };
    let found;
    const start = Date.now();
    try {
      found = (await read()) || (await read(FROM_THE_NETWORK)); // the first time, one of the two may have been older
    } catch (error) {
      throw new PlainError(
        "The list of desks can't be loaded, so nothing can be counted. Check your connection and load the page again.",
        { cause: error },
      );
    }
    if (!found)
      throw new PlainError(
        "The list of questions doesn't fit the list of desks. The site may be changing right now. Load the page again in a minute.",
      );
    edition.took = Date.now() - start;
    edition.#epoch = found.epoch;
    edition.catalogue = found.catalogue;
    return edition;
  }

  /** What epoch.json says. */
  get epoch() {
    return this.#epoch;
  }

  /**
   * Does some work with these files. If one of them was changed, and epoch.json is another one by now, it
   * does the work once more, with the new files.
   *
   * :param work: returns what came of it, or a list of that. Where something went wrong, it has a `reason`
   */
  async upToDate(work) {
    const before = this.#epoch,
      result = await work();
    if (![result].flat().some(({ reason }) => reason === "changed")) return result;
    if (this.#epoch === before)
      await (this.#renewing ??= this.#renew().finally(() => {
        this.#renewing = undefined;
      }));
    return this.#epoch === before ? result : work();
  }

  /** Goes on with the epoch.json that is online now. Without a connection, the old one stays. */
  async #renew() {
    const epoch = await this.#readEpoch(FROM_THE_NETWORK).catch(() => this.#epoch);
    if (JSON.stringify(epoch) === JSON.stringify(this.#epoch)) return;
    if (epoch.catalogue !== this.#epoch.catalogue) {
      // The page keeps the words it has. So they must fit the new tables, cell by cell.
      const catalogue = await this.#readCatalogue(FROM_THE_NETWORK).catch(() => null);
      if (
        !catalogue ||
        (await catalogueHash(catalogue)) !== epoch.catalogue ||
        tablesOf(catalogue) !== tablesOf(this.catalogue)
      )
        return;
    }
    this.#epoch = epoch;
  }

  /** The address of a file on the main site. */
  at(file) {
    return new URL(file, this.#base);
  }

  /** A region's list of desks. It is fetched once, unless that fails. */
  listOf({ origin, sha256: hash }) {
    const load = async () => {
      const list = await this.json(new URL("region.json", `${origin}/`), hash);
      await checkRegionFile(list);
      return list;
    };
    if (!this.#lists.has(hash))
      this.#lists.set(
        hash,
        load().catch((error) => {
          this.#lists.delete(hash);
          throw error;
        }),
      );
    return this.#lists.get(hash);
  }

  /** What a JSON file says that must be exactly the one that was published. */
  async json(url, hash) {
    return parseFile(toText(await this.bytes(url, hash)), url.pathname);
  }

  /** Fetches a file that must be exactly the one that was published. */
  async bytes(url, hash, patience = this.#patience) {
    const bytes = await this.get(url, {}, patience);
    if ((await sha256(bytes)) !== hash) throw new Unusable("changed");
    return bytes;
  }

  /** Fetches a file within the time allowed, whatever is in it. `patience` is another time than usual, in milliseconds. */
  async get(url, options = {}, patience = this.#patience) {
    const stop = new AbortController();
    let timer;
    const tooLate = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new Unusable("late"));
        stop.abort();
      }, patience);
    });
    const file = async () => {
      const response = await this.#fetch(url.href, {
        signal: stop.signal,
        credentials: "omit",
        referrerPolicy: "no-referrer",
        ...options,
      });
      if (!response.ok) throw new Unusable("missing");
      return new Uint8Array(await response.arrayBuffer());
    };
    try {
      return await Promise.race([file(), tooLate]);
    } finally {
      clearTimeout(timer);
    }
  }

  async #readEpoch(options) {
    const epoch = parseFile(toText(await this.get(this.at("epoch.json"), options)), "epoch.json");
    await checkEpoch(epoch);
    return epoch;
  }

  async #readCatalogue(options) {
    return parseCatalogue(toText(await this.get(this.at("catalogue/catalogue.json"), options)));
  }
}

/** What every cell of every table stands for, without the words for it. */
const tablesOf = (catalogue) =>
  JSON.stringify(
    catalogue.questions.map((question) => [question.id, question.leaveOut, layoutOf(catalogue, question)]),
  );

/** A file that is late, missing or changed, or numbers that make no sense. */
export class Unusable extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
}

/** A network error has no reason of its own. A file that can't be read at all counts as changed. */
export function reasonOf(error) {
  if (error instanceof Unusable) return error.reason;
  return error instanceof PlainError ? "changed" : "missing";
}
