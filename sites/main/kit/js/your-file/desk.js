// The visitor's own desk, made in the page: it counts the file, hides the counts and writes the files
// that a real desk starts from.

import {
  addUp,
  answerFrom,
  catalogueHash,
  cleanName,
  editionOf,
  hide,
  inTheirWords,
  jsonText,
  layoutOf,
  makeDesk,
  makeRoster,
  noRoomFor,
  PlainError,
  rowsToCount,
  secretsWith,
  tally,
} from "../kit.js";
import { sheetOf } from "./table.js";

/**
 * A table can only be hidden together with others. Two practice desks stand in for the clinics that
 * would do this for real. They count nobody, so all three tables together must give back exactly
 * what the visitor's desk counted. That is checked each time.
 */
const NEIGHBOURS = ["PRACTICE-1", "PRACTICE-2"];
/** Codes that the visitor's desk can't have. A region has a folder called "bundles" next to its desks. */
const TAKEN = [...NEIGHBOURS, "BUNDLES"];

export class YourDesk {
  #yours;
  #neighbours;

  /** :param name: what people call the clinic. Its code is made from that. */
  static async open(name) {
    const desk = new YourDesk();
    [desk.#yours, ...desk.#neighbours] = await Promise.all(
      [codeFrom(name), ...NEIGHBOURS].map((code) => makeDesk({ code, name: code })),
    );
    desk.rename(name);
    return desk;
  }

  /** Another name goes into both files. The keys stay the same ones. */
  rename(name) {
    const called = { code: codeFrom(name), name: cleanName(name) || "My clinic" };
    for (const file of Object.values(this.#yours)) Object.assign(file, called);
  }

  get code() {
    return this.#yours.shared.code;
  }

  get name() {
    return this.#yours.shared.name;
  }

  /**
   * Counts the visitor's rows and hides the counts.
   *
   * :param table: what tableOf returns
   * :param words: what the visitor's own words mean, as inTheirWords takes them
   * :param question: one of the catalogue's questions. Without it, the first one
   * :return: { hidden, everyone, layout }: the table that would leave, and what only the visitor sees
   */
  async count(catalogue, table, { words = { columns: {}, answers: {} }, question = catalogue.questions[0] } = {}) {
    // The visitor may go on typing the name meanwhile, so this keeps to what the desks are called now.
    const desks = structuredClone([this.#yours, ...this.#neighbours]);
    const layout = layoutOf(catalogue, question),
      own = desks[0].secret.code;
    const counts = tally(catalogue, question, [rowsToCount(catalogue, inTheirWords(sheetOf(table), words), own)]);
    // Nobody gets to see this list. So the codes do for names: a visitor may type the name of a neighbour.
    const listed = desks.map(({ shared }) => ({ ...shared, name: shared.code }));
    const roster = await makeRoster({
      id: "practice",
      name: "Practice",
      label: "practice",
      catalogue: await catalogueHash(catalogue),
      desks: listed,
    });
    const problem = noRoomFor(question, counts, roster); // the kit would stop here as well
    if (problem) throw new PlainError(problem);
    const edition = await editionOf(roster);
    const [hidden, ...others] = await Promise.all(
      desks.map(async ({ secret: { code, agree } }) => {
        const secrets = await secretsWith({ code, private: agree.private }, roster.desks);
        return hide(code === own ? counts : new Uint32Array(layout.size), code, secrets, edition, question.id);
      }),
    );
    if (!addUp([hidden, ...others]).every((sum, cell) => sum === counts[cell])) {
      throw new PlainError(
        "The three tables did not add up to your counts. That should never happen. Please don't use these files, and tell us.",
      );
    }
    return { hidden, layout, everyone: answerFrom(layout, counts).everyone };
  }

  /** The two key files, the same as `node desk.mjs keys` writes them. */
  files() {
    return { private: jsonText(this.#yours.secret), public: jsonText(this.#yours.shared) };
  }
}

/** "St. Anna, eyes" > "ST-ANNA-EYES": a desk's code becomes a folder and part of a web address. */
function codeFrom(name) {
  const code = name
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 24)
    .replace(/-$/, "");
  return code && !TAKEN.includes(code) ? code : "MY-CLINIC";
}
