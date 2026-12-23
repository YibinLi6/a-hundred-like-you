// The visitor's own desk, made in the page: it counts the file, hides the counts and writes the files
// that a real desk starts from.

import { addUp, answerFrom, catalogueHash, fingerprint, FORMAT, hide, layoutOf, makeKeys, PlainError, rowsToCount, secretsWith, tally, toBase64Url, toHex } from "../kit.js";

/**
 * A table can only be hidden together with others. Two practice desks stand in for the clinics that
 * would do this for real. They count nobody, so all three tables together must give back exactly
 * what the visitor's desk counted. That is checked each time.
 */
const NEIGHBOURS = ["PRACTICE-1", "PRACTICE-2"];

export class OwnDesk {
  #desks;

  /** :param name: what people call the clinic. Its code is made from that. */
  static async open(name) {
    const desk = new OwnDesk();
    desk.#desks = await Promise.all([codeFrom(name), ...NEIGHBOURS].map(async (code) => ({ code, keys: await makeKeys() })));
    desk.noise = toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
    desk.rename(name);
    return desk;
  }

  rename(name) {
    this.name = name.trim() || "My clinic";
    this.#desks[0].code = codeFrom(name);
  }

  get code() {
    return this.#desks[0].code;
  }

  get fingerprint() {
    const { agree, sign } = this.#desks[0].keys;
    return fingerprint({ agree: agree.public, sign: sign.public });
  }

  /**
   * Counts the visitor's rows and hides the counts.
   *
   * :return: { hidden, everyone, layout }: the table that would leave, and what only the visitor sees
   */
  async count(catalogue, { headings, rows }) {
    const [question] = catalogue.questions, layout = layoutOf(catalogue, question), code = this.code;
    const sheet = { name: "Your file", columns: new Map(headings.map((heading, i) => [heading, i])), rows };
    const counts = tally(catalogue, question, [rowsToCount(catalogue, sheet, code)]);
    const edition = { epoch: `practice.${toHex(crypto.getRandomValues(new Uint8Array(16)))}`, catalogue: await catalogueHash(catalogue) };
    const list = this.#desks.map((desk) => ({ code: desk.code, agree: desk.keys.agree.public }));
    const [hidden, ...others] = await Promise.all(this.#desks.map(async ({ code: each, keys }) => {
      const secrets = await secretsWith({ code: each, private: keys.agree.private }, list);
      return hide(each === code ? counts : new Uint32Array(layout.size), each, secrets, edition, question.id);
    }));
    if (!addUp([hidden, ...others]).every((sum, cell) => sum === counts[cell])) {
      throw new PlainError("The three tables did not add up to your counts. That should never happen. Please don't use these files, and tell us.");
    }
    return { hidden, layout, everyone: answerFrom(layout, counts).everyone };
  }

  /** The two key files, in the form `node desk.mjs keys` writes them. */
  files() {
    const { agree, sign } = this.#desks[0].keys, { code, name } = this;
    return {
      private: jsonFile({
        format: FORMAT,
        keep: "Private. Never send, publish or commit this file. Whoever has it can uncover this desk's tables.",
        code, name, agree, sign, noise: this.noise, published: {},
      }),
      public: jsonFile({ format: FORMAT, code, name, agree: agree.public, sign: sign.public }),
    };
  }
}

/** JSON the way the kit writes it. */
export const jsonFile = (value) => `${JSON.stringify(value, null, 1)}\n`;

/** "St. Anna, eyes" > "ST-ANNA-EYES": a desk's code becomes a folder and part of a web address. */
function codeFrom(name) {
  const code = name.normalize("NFKD").replace(/\p{M}/gu, "").toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24).replace(/-$/, "");
  return code && !NEIGHBOURS.includes(code) ? code : "MY-CLINIC";
}
