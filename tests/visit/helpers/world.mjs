// A visit with everything around it that Node lacks: invented people, counted with the kit's own
// arithmetic, and partner desks whose files come from this folder instead of a network.

import { createHash } from "node:crypto";
import { catalogue, load, read } from "../../agents/helpers/source.mjs";

const { answerFrom } = await load("kit/lib/answer.js");
const { layoutOf, levelsOf } = await load("kit/lib/layout.js");
const { Partners } = await load("sites/main/js/partners.js");
const { Visit } = await load("sites/main/js/visit.js");

export const DESKS = JSON.parse(read("data/desks.json"));
const LOCAL = "http://localhost";

/** The same "random" numbers in every run: next(6) is 0 to 5. */
export function dice(seed) {
  let state = seed;
  return (most) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * most);
  };
}

/** Stands in for shared/count: every combination of answers has other people in it. */
class InventedCount {
  #counts = new Map();

  constructor(most) {
    this.most = most;
  }

  async desks() {
    return DESKS.map((desk) => ({ ...desk, url: `${LOCAL}/${desk.region}/d/${desk.code}/` }));
  }

  async table(id) {
    const { size } = layoutOf(
      catalogue,
      catalogue.questions.find((question) => question.id === id),
    );
    const next = dice(id.length * 97 + id.charCodeAt(id.length - 1));
    if (!this.#counts.has(id))
      this.#counts.set(
        id,
        Array.from({ length: size }, () => next(this.most)),
      );
  }

  answer(id, about = {}) {
    const layout = layoutOf(
      catalogue,
      catalogue.questions.find((question) => question.id === id),
    );
    return {
      ...answerFrom(layout, this.#counts.get(id), about),
      about,
      regions: { answered: 9, asked: 9, leftOut: [] },
      desks: DESKS.length,
    };
  }

  /** As in shared/count: each one's answer next to their own before the operation. */
  change(id, about = {}) {
    const layout = layoutOf(
      catalogue,
      catalogue.questions.find((question) => question.id === id),
    );
    if (!layout.traits.some(({ name }) => name === "now")) return null;
    const { everyone, steps, chosen } = this.answer(id, about);
    const { match } = steps[chosen] ?? everyone;
    const change = { people: 0, better: 0, same: 0, worse: 0 };
    layout.levels.forEach((before, from) => {
      if (match.now && match.now !== before) return;
      levelsOf(layout, this.#counts.get(id), { ...match, now: before }).forEach((people, to) => {
        change[to > from ? "better" : to < from ? "worse" : "same"] += people;
        change.people += people;
      });
    });
    return change;
  }

  /** As in shared/count: how it went at each age. Under 60 there are too few for a figure. */
  async ages(id, match = {}) {
    const next = dice(JSON.stringify([id, match]).length * 31),
      of = (age, i) => ({ id: age, ...(i && { people: 1000, can: 10 * (20 + next(60)) }) });
    return {
      ages: ["under 60", "60 to 69", "70 to 79", "80 or over"]
        .map(of)
        .map((one) => (one.people ? { ...one, share: one.can / one.people } : one)),
      unknown: 12,
    };
  }

  /** One hospital has too few answers, and one can't be read. */
  async own(code, id) {
    const { name } = DESKS.find((desk) => desk.code === code);
    if (code === "RTD") return { code, name, ok: false, reason: "late" };
    return { code, name, ok: true, figure: code === "NT423" ? null : { people: 214, of100: 20 + (id.length % 60) } };
  }

  /** Around half of the figures lie outside what chance usually does. */
  async usual(code, id) {
    const usual = 30 + (id.length % 40);
    return {
      ok: true,
      figure: { usual, low: usual - 4, high: usual + 4, where: id.length % 2 ? "outside" : "inside" },
    };
  }
}

const sha256 = (text) => createHash("sha256").update(text).digest("hex");
const files = new Map();
for (const desk of ["evidence", "recovery"])
  files.set(`${LOCAL}/${desk}/cards.json`, read(`tests/agents/fixtures/${desk}-cards.json`));
files.set(
  `${LOCAL}/epoch.json`,
  JSON.stringify({
    cards: Object.fromEntries(
      ["evidence", "recovery"].map((desk) => [
        desk,
        { url: `${LOCAL}/${desk}/cards.json`, sha256: sha256(files.get(`${LOCAL}/${desk}/cards.json`)) },
      ]),
    ),
  }),
);

/** The files the partner desks serve in these tests, by address. A test may change them. */
export const PUBLISHED = files;

globalThis.document ??= { baseURI: `${LOCAL}/` };
globalThis.fetch = async (address) => {
  const file = files.get(String(address));
  return file === undefined ? new Response("Not found", { status: 404 }) : new Response(file);
};

/**
 * Opens a visit in which somebody has typed `words`, message by message.
 *
 * :param most: about how many people there are in each cell. With few, "people like you" are too few
 */
export async function openVisit({ words = [], most = 40 } = {}) {
  const count = new InventedCount(most);
  const partners = await Partners.open({ base: "./", count });
  const visit = new Visit({ catalogue, count, partners });
  for (const text of words) visit.say(text);
  return { visit, count, partners };
}

/** Answers every open question about the visitor. pick(n) chooses one of n answers. */
export function tapAll(visit, pick = () => 0) {
  for (const { name, answers } of visit.toAsk()) visit.tap(name, answers[pick(answers.length)].value);
}

export { catalogue, load };
