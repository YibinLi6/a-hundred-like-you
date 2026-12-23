// The evidence desk and the recovery desk: a shelf of cards and an agent that picks from it.
// The same search serves the desk's own page and, through the bridge, every other site.

import { Agents } from "./agents.js";
import { findCards } from "./cards.js";
import { Words } from "./words.js";

async function readJson(path) {
  const reply = await fetch(new URL(path, import.meta.url), { credentials: "omit" });
  if (!reply.ok) throw new Error("The desk's cards could not be loaded. Please reload the page.");
  return reply.json();
}

let shelf = null;

/** Loads the desk's shelf once: { cards, words }. */
export function openShelf() {
  shelf ??= load().catch((error) => {
    shelf = null; // so that the next request tries again
    throw error;
  });
  return shelf;
}

async function load() {
  const [file, catalogue] = await Promise.all([readJson("../cards.json"), readJson("../catalogue/catalogue.json")]);
  return { cards: Array.isArray(file) ? file : file.cards, words: new Words(catalogue) };
}

const IN_REPORT = 3; // cards

/**
 * The search as an action for agents. For other sites it ends with a report, so that on our own
 * main page no second call to a model is needed: that page only takes the references. Other
 * sites' agents find everything about the cards next to it.
 *
 * :param name: "find_evidence" or "first_weeks"
 * :param description: what the search is for
 * :param about: what goes into the field "about"
 * :param facts(card): what the agent should know about a card besides its title
 * :param found(cards): called with what was found, for the desk's own page
 * :param share: true for the bridge, where any site may use it
 */
export function searchAction({ name, description, about, facts, found = () => {}, share = false }) {
  return {
    name,
    description,
    effect: "read",
    ...(share ? { availability: "bridge", callerOrigins: ["*"] } : {}),
    inputSchema: {
      type: "object",
      properties: {
        joint: { type: "string", enum: ["knee", "hip", "not said"], description: "knee or hip. If it is about both, or nobody said: not said." },
        about: { type: "string", description: about, maxLength: 200 },
      },
      required: ["about"],
      additionalProperties: false,
    },
    execute: async ({ joint, about: request }) => {
      const { cards, words } = await openShelf();
      const fitting = findCards(cards, words, { joint: joint === "not said" ? undefined : joint, about: request });
      found(fitting);
      const report = (text) => (share ? { report: text } : {});
      if (!fitting.length) return { ...report("There is no card on this."), cards: [], next: "There is no card on this. Say so." };
      return {
        ...report(fitting.slice(0, IN_REPORT).map(({ ref, title }) => `${title} [${ref}].`).join(" ")),
        cards: fitting.map((card) => ({ reference: `[${card.ref}]`, title: card.title, ...facts(card), link: new URL(`../#${card.ref}`, import.meta.url).href })),
        next: "Choose one to three. Answer with their references in square brackets, one or two short sentences, and the links.",
      };
    },
  };
}

/**
 * The agents of such a desk, for its own page. Besides everything Agents offers:
 * cards   all cards of the desk
 * shown   the cards the last answer is about, best first; event "shown" when that changes
 */
export class CardDesk extends Agents {
  #shelf;

  /** base is the desk's address, search the desk's own part of searchAction. */
  static async open({ base, search }) {
    let desk = null;
    const actions = [searchAction({ ...search, found: (cards) => desk.show(cards.map((card) => card.ref)) })];
    desk = new CardDesk({
      base,
      actions,
      guardData: () => ({ cards: desk.cards.map((card) => card.ref), visitorText: desk.typed, names: desk.cards.map((card) => card.title) }),
    });
    desk.#shelf = await openShelf();
    return desk;
  }

  shown = [];

  get cards() {
    return this.#shelf.cards;
  }

  /** Everything the visitor typed here. */
  get typed() {
    return this.transcript.filter((line) => line.who === "visitor").map((line) => line.text).join("\n");
  }

  show(refs) {
    this.shown = [...new Set(refs)].map((ref) => this.cards.find((card) => card.ref === ref)).filter(Boolean);
    this.emit("shown", { cards: this.shown });
  }

  /** Sends the visitor's words, and shows the cards the answer names. */
  async send(text, options) {
    const turn = await super.send(text, options);
    const named = turn.parts.filter((part) => part.type === "card").map((part) => part.ref);
    if (named.length) this.show(named);
    return turn;
  }

  /** Without an AI the same search still finds cards by key words. */
  withoutAi(words, code) {
    const { cards, words: finder } = this.#shelf;
    const fitting = findCards(cards, finder, { joint: finder.jointIn(words) || undefined, about: words });
    this.show(fitting.map((card) => card.ref));
    if (!fitting.length) return "I found no card for these words. All cards are on this page.";
    return `${code === "no-ai" ? "No AI is set up, so" : "Meanwhile"} I looked for your words in the cards. These come closest.`;
  }
}
