// Every hospital's website stands at an address of its own, and has its hidden tables there. This file says
// where they are, and fetches the tables of a region from them.
//
// The region's own address has a second copy of all of them in one file. Count takes that where the websites
// are slow or silent: see #ask in count.js.

/** A website that says nothing for so many milliseconds is taken as silent. */
export const SILENT = 2500;
/** Whoever waited so long for the two lists at the start has a slow line. */
const SLOW_LINE = 1200;

/** The address of a hospital's website. Its code stands in there, not its name: no hospital takes part. */
export const addressFor = (pattern, code) => pattern.replace("{code}", code.toLowerCase());

/**
 * The website of one hospital, with a slash at the end.
 *
 * :param region: an entry of epoch.json. Its `websites` are { at, codes }: how their addresses are made, and for
 *   which hospitals, in the order of the region's file. Without them, as on your own computer, each hospital
 *   has a folder at the region's address
 */
export const websiteOf = ({ origin, websites }, code) =>
  websites ? `${addressFor(websites.at, code)}/` : `${folderAt(origin, code)}/`;

/** The folder with the second copy of a hospital's website, at the address of its region. */
export const folderAt = (origin, code) => `${origin}/${code.toLowerCase()}`;

/** Where all pages of a region can stand: its own address, and those of its hospitals. */
export const originsOf = ({ origin, websites }) => [
  origin,
  ...(websites?.codes ?? []).map((code) => addressFor(websites.at, code)),
];

export const pause = (time) => new Promise((resolve) => setTimeout(resolve, time));

/** What Chrome and Edge say about the line: `downlink` in Mbit/s, `rtt` in milliseconds. They call it 4g even if both are poor. */
const isSlowOrDear = ({ saveData = false, effectiveType = "4g", downlink = Infinity, rtt = 0 } = {}) =>
  saveData || effectiveType !== "4g" || (downlink < 2 && rtt >= 150);

/** The hidden tables as the hospitals' own websites have them. */
export class OwnTables {
  #edition;
  #patience;
  #isQuick = null; // a promise, once the first two websites were asked
  #early = new Map(); // what these two send: an address > a promise of its table

  /** :param patience: milliseconds in which the first website has to answer, so that all others are asked, too */
  constructor(edition, patience) {
    this.#edition = edition;
    this.#patience = patience;
  }

  /**
   * Whether the websites of this region are worth asking. Every new name costs a little, and on a slow line 256
   * of them cost seconds. There, or where somebody saves data, one file for each region is the better way.
   */
  canAsk({ websites }) {
    return Boolean(websites) && !isSlowOrDear(globalThis.navigator?.connection) && this.#edition.took < SLOW_LINE;
  }

  /**
   * How fast the line is shows best when it is used. So two websites are asked first, and for the rest of the visit it
   * counts whether one of them answers soon. All others can then use their connection, and don't open 255 more.
   */
  isQuick({ websites }, questionId) {
    return (this.#isQuick ??= this.#tryTwo(websites, questionId));
  }

  async #tryTwo({ at, codes }, questionId) {
    const two = [codes[0], codes.at(-1)].map((code) => {
      const address = addressOf(at, code, questionId),
        table = this.#edition.get(address, {}, SILENT);
      this.#early.set(address.href, table);
      return table.then(
        () => true,
        (error) => error.reason !== "late",
      );
    });
    return Promise.race([...two, pause(this.#patience).then(() => false)]);
  }

  /**
   * One question's hidden tables from all websites of a region, one after the other. Together they are, byte for
   * byte, the region's file, so the same hash fits both.
   */
  async of({ websites: { at, codes } }, questionId) {
    const tables = await Promise.all(
      codes.map((code) => {
        const address = addressOf(at, code, questionId);
        return this.#early.get(address.href) ?? this.#edition.get(address, {}, SILENT);
      }),
    );
    const all = new Uint8Array(tables.reduce((sum, { length }) => sum + length, 0));
    tables.reduce((at, bytes) => {
      all.set(bytes, at);
      return at + bytes.length;
    }, 0);
    return all;
  }
}

const addressOf = (at, code, questionId) => new URL(`tables/${questionId}.bin`, `${addressFor(at, code)}/`);
