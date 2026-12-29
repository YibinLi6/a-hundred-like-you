// The partner sites, as the page uses them. An agent only ever gives us a reference. What it
// stands for is fetched here, from the site that owns it, and checked against the hashes in
// epoch.json before anybody sees it.

import { readReference } from "../guard/references.js";
import { countPlaces, hospitalsIn, mentions, nameWords, placeIn, shortName } from "../agents/hospital-names.js";
import { byCodeAt, neighboursAt } from "./neighbour-list.js";
import { NAME as SOW_CLOCK } from "./sow-clock.js";

const DESKS = {
  evidence: { letter: "E", name: "The evidence desk" },
  recovery: { letter: "H", name: "The recovery desk" },
};
const PATIENCE = 8000;

/** Which of our two desks a card belongs to, by a reference such as "E07", or null. */
export function deskOf(ref) {
  const { kind, ref: own } = readReference(ref) ?? {};
  return (kind === "card" && Object.keys(DESKS).find((desk) => own.startsWith(DESKS[desk].letter))) || null;
}

const hex = (bytes) => Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");

async function get(url, options = {}) {
  const reply = await fetch(url, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(PATIENCE),
    ...options,
  });
  if (!reply.ok) throw new Error(`${url} answered ${reply.status}`);
  return reply.arrayBuffer();
}

export class Partners {
  #count;
  #base;
  #epoch;
  #desks = new Map();
  #names = new Map(); // code > the words of a hospital's name and town
  #files = {};

  /** `count` is an open Count. It knows the hospitals and checks their figures. */
  static async open({ base = "./", count }) {
    const partners = new Partners();
    partners.#count = count;
    partners.#base = new URL(base, document.baseURI);
    await partners.#readEpoch();
    for (const desk of await count.desks()) {
      partners.#desks.set(desk.code, { ...desk, short: shortName(desk.name) });
      partners.#names.set(desk.code, nameWords(desk));
    }
    return partners;
  }

  // --- Cards ------------------------------------------------------------------------------

  /** The card a reference such as "E07" stands for, from the desk that owns it, or null. */
  async card(ref) {
    const desk = deskOf(ref);
    if (!desk) return null;
    const cards = await this.cards(desk),
      { ref: own } = readReference(ref);
    const card = cards.find((one) => one.ref === own);
    return card ? { ...card, desk } : null;
  }

  /** All cards of the "evidence" or the "recovery" desk. */
  cards(desk) {
    return this.#file("cards", desk);
  }

  /** What one of them says to do in the months around the operation: the lines of its plan.json. */
  plan(desk) {
    return this.#file("plans", desk);
  }

  /** The numbers of the studies that the cards of one of them name, by their links: { "https://pubmed…": "10.2522/ptj…" }. */
  studies(desk) {
    return this.#file("studies", desk);
  }

  /**
   * What the cards of a desk say in another language, as bySentence() gives it. Each desk translates its own. Null when it
   * has nothing in that language.
   */
  async translated(desk, code) {
    if (!this.#epoch[`cards.${code}`]?.[desk]) return null;
    const [lines, { bySentence }] = await Promise.all([
      this.#file(`cards.${code}`, desk),
      import("../agents/by-sentence.js"),
    ]);
    return bySentence(lines);
  }

  #file(kind, desk) {
    const name = `${kind} ${desk}`;
    this.#files[name] ??= this.#load(kind, desk).catch((error) => {
      delete this.#files[name]; // so that the next request tries again
      throw error;
    });
    return this.#files[name];
  }

  async #load(kind, desk) {
    const pinned = () => this.#epoch[kind]?.[desk];
    if (!pinned()) throw new Error(`This desk has no ${kind} yet.`);
    const bytes = await get(pinned().url),
      hash = hex(await crypto.subtle.digest("SHA-256", bytes));
    // We may put new ones online while a page is open. Then epoch.json is another one, too.
    if (hash !== pinned().sha256) await this.#readEpoch({ cache: "reload" });
    if (hash !== pinned()?.sha256) throw new Error(`The ${kind} are not the ones the desk published.`);
    const file = JSON.parse(new TextDecoder().decode(bytes)),
      within = { plans: "lines", cards: "cards" }[kind];
    return within && !Array.isArray(file) ? file[within] : file;
  }

  async #readEpoch(options) {
    this.#epoch = JSON.parse(new TextDecoder().decode(await get(new URL("epoch.json", this.#base), options)));
  }

  // --- Hospitals ----------------------------------------------------------------------------

  /** One hospital: { code, name, short, town, region, url, ... }, or undefined. */
  hospital(code) {
    return this.#desks.get(code);
  }

  /** The hospitals whose name or town holds all the words, best first. All of them without words. */
  hospitals(search = "") {
    const plain = (words) => words.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/['’.]/g, "");
    const wanted = plain(search)
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    const place = (desk) => {
      const words = `${plain(desk.name)} ${plain(desk.town)}`.split(/[^a-z0-9]+/);
      if (!wanted.every((word) => words.some((one) => one.startsWith(word)))) return -1;
      return wanted.length && plain(desk.town).startsWith(wanted[0]) ? 0 : 1;
    };
    return [...this.#desks.values()]
      .map((desk) => ({ desk, rank: place(desk) }))
      .filter(({ rank }) => rank >= 0)
      .sort((one, other) => one.rank - other.rank || one.desk.name.localeCompare(other.desk.name))
      .map(({ desk }) => desk);
  }

  /** The hospital or town a text names, as it stands there: "Epsom". Null when it names none of ours. */
  placeIn(text) {
    return placeIn(text, [...this.#names.values()]);
  }

  /** How many of them a text names. */
  countPlaces(text) {
    return countPlaces(text, [...this.#names.values()]);
  }

  /** The hospitals a text can mean. One alone is the one it names. */
  named(text) {
    return hospitalsIn(text, this.#names).map((code) => this.hospital(code));
  }

  /** Whether words such as "Epsom" can mean this hospital. */
  fits(code, words) {
    return placeIn(words, [this.#names.get(code) ?? new Set()]) !== null;
  }

  /** Whether a text has the name of this hospital in it, for whoever has picked it. */
  mentions(code, text) {
    return mentions(text, this.#names.get(code) ?? new Set());
  }

  /** What one hospital's desk says about a question, checked: see Count.own. */
  figure(code, question) {
    return this.#count.own(code, question);
  }

  /**
   * What would be usual at a hospital, and what chance alone can do there: { usual, low, high, where,
   * maybeTheForm? }. Null when nobody can say: see Count.usual.
   */
  async usual(code, question) {
    return (await this.#count.usual(code, question)).figure ?? null;
  }

  // --- Other teams ------------------------------------------------------------------------------

  /**
   * The websites of other teams that a visitor can ask, from neighbours.json, or none while it can't be read:
   * [{ id, quote, request, site, name, url, page, for, goals, question }]. The first four are as in
   * VisitAgents.offers, and VisitAgents.ask([id]) sends the question.
   */
  neighbours() {
    return neighboursAt(this.#base);
  }

  /** CiteGuard, which can tell whether a study has been withdrawn: { site, … }. No AI has a part in it. Null while neighbours.json can't be read. */
  citeGuard() {
    return byCodeAt(this.#base, "CiteGuard");
  }

  /** Sow Clock, which has a list of what can be sown when: { site, … }. No AI has a part in it, either. */
  async sowClock() {
    return (await this.neighbours()).find(({ name }) => name === SOW_CLOCK) ?? null;
  }

  // --- For the agents -------------------------------------------------------------------------

  /** The address of the agent network at a hospital's desk. */
  deskNetwork({ url }) {
    return new URL("desk", url).href;
  }

  /**
   * The "evidence" or the "recovery" desk, as siteOf() tells it, with its host and with the `languages` in which all of
   * its cards can be read. Null while nobody knows where it is.
   */
  desk(kind) {
    const url = this.#epoch.cards?.[kind]?.url;
    const { name } = DESKS[kind];
    const others = Object.entries(this.#epoch).flatMap(([file, pins]) =>
      pins?.[kind]?.whole ? (/^cards\.(\w+)$/.exec(file)?.[1] ?? []) : [],
    );
    return url
      ? { host: new URL(url).host, kind, name, short: name, url: new URL("./", url).href, languages: ["en", ...others] }
      : null;
  }

  /**
   * Who sits at an address: { kind, name, short, url }, where short is how a caption calls them and
   * url is their own page. A hospital's desk has its code, too, and `place`, the short name of the hospital.
   */
  siteOf(host, hospital) {
    for (const kind of Object.keys(DESKS)) {
      const desk = this.desk(kind);
      if (desk?.host === host) return desk;
    }
    if (hospital && new URL(hospital.url).host === host) {
      return {
        kind: "hospital",
        name: `The desk for answers from people operated on at ${hospital.name}`,
        short: `The desk for ${hospital.short}`,
        place: hospital.short,
        code: hospital.code,
        url: hospital.url,
      };
    }
    return { kind: "partner", name: host, short: host };
  }
}
