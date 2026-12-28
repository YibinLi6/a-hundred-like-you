// Three made-up clinics that count, hide and add up with the kit's own code. In real life each clinic
// has only its own file and its own private keys. Here one page plays all three.

import {
  addUp,
  answerFrom,
  catalogueHash,
  editionOf,
  hide,
  layoutOf,
  makeDesk,
  makeRoster,
  parseCsv,
  questionOf,
  rowsToCount,
  secretsWith,
  tally,
  toCounts,
} from "../kit.js";

/**
 * Opens the clinics: reads their files, counts them and makes their keys.
 *
 * :param catalogue: the catalogue all three use
 * :param questionId: the question to count
 * :param clinics: a list of { code, name, text }, `text` being the clinic's CSV
 */
export async function openPractice({ catalogue, questionId, clinics }) {
  const question = questionOf(catalogue, questionId);
  const layout = layoutOf(catalogue, question);
  const desks = await Promise.all(
    clinics.map(async ({ code, name, text }) => {
      const sheet = { name: `The file of ${name}`, ...parseCsv(text) };
      return {
        code,
        name,
        rows: sheet.rows.length,
        counts: tally(catalogue, question, [rowsToCount(catalogue, sheet, code)]),
        ...(await makeDesk({ code, name })),
      };
    }),
  );
  // What the clinics tell each other: their names and public keys, nothing else. Every visit is an
  // edition of its own, so the random numbers are new each time.
  const roster = await makeRoster({
    id: "practice",
    name: "Practice",
    label: "practice",
    catalogue: await catalogueHash(catalogue),
    desks: desks.map(({ shared }) => shared),
  });
  return new Practice({ question, layout, desks, roster, edition: await editionOf(roster) });
}

class Practice {
  /** The hidden tables, in the order they were published. */
  published = new Map();

  constructor(parts) {
    Object.assign(this, parts);
  }

  /** One clinic hides its table with its own private key and the others' public ones. */
  async publish(code) {
    const { counts, secret } = this.desks.find((desk) => desk.code === code);
    const secrets = await secretsWith({ code, private: secret.agree.private }, this.roster.desks);
    const hidden = await hide(counts, code, secrets, this.edition, this.question.id);
    this.published.set(code, hidden);
    return hidden;
  }

  get isWhole() {
    return this.published.size === this.desks.length;
  }

  /** Everything published so far, added up cell by cell. */
  sum() {
    return addUp([...this.published.values()]);
  }

  /** The answer, or null while a table is missing. */
  answer() {
    return this.isWhole ? answerFrom(this.layout, toCounts(this.sum())).everyone : null;
  }
}
