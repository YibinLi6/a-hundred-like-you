// What our recovery desk asks back, on its way to the visitor and back again. The desk knows its cards, and our guide
// has read what the visitor wrote. Neither has both, and that stays so: the desk gets none of those words, and the
// guide only sees the question. So nobody is asked anything unless both of them want to know it.

import { QUESTIONS, questionIn } from "../agents/asks-back.js";
import { askBridge, SEARCH } from "../agents/bridge.js";
import { findClose, findExact, fold } from "../agents/quotes.js";
import { referencesIn } from "../guard/references.js";

/** So long a question waits for the guide, in milliseconds. After that the page passes it on. */
const FOR_THE_GUIDE = 4_000;
/** And so long an answer waits for the desk. */
const FOR_THE_DESK = 12_000;
/** What the guide gets to read of the visitor's words, and what it may quote of them, in characters. */
const LAST_WORDS = 1_500, QUOTE = 120;

/** What answers each question: the kinds of things that people tell (life.js), and the end of a goal's id that is about the same. */
const ABOUT = {
  home: { told: ["alone", "helped"] },
  stairs: { told: ["upstairs"], goal: "-stairs" },
  job: { told: ["works"], goal: "-work" },
  driving: { told: ["drives"], goal: "-transport" },
};

const TASK = `You are the guide of the page "A Hundred Like You". Another website wants to ask our visitor something. Nobody should be asked what they have told already, so read what they wrote.
If their words answer the question, or show that it does not matter to them, copy only those words, letter by letter.
If not, or if you are not sure, write only: ASK`;
const toRead = (question, words) => `The question: "${QUESTIONS[question].asks}"\n\nThe visitor wrote:\n"""\n${words.slice(-LAST_WORDS)}\n"""`;

const isIn = (one, other) => fold(other).text.includes(fold(one).text);
const isWaiting = ({ state }) => state === "open" || state === "sent";

/**
 * All of it stands in the log of who was asked. The desk's entry there gets `asks`: { question, state, by, because, why, card }.
 *
 * question   its id, as in ../agents/asks-back.js
 * state      "open"     the guide is reading whether the visitor has told it already
 *            "kept"     they had, and `because` is what they wrote
 *            "asked"    the visitor can read it
 *            "sent"     their answer is on its way to the desk
 *            "yes", "no"    that was the answer, and `card` came for it. Without a card nothing went out
 *            "dropped"  it was not passed on. `why` is "enough" after another question, or "no place" where it could stand
 * by         who has decided it: "guide", or "page" when there was no AI, or none in time
 * isSilent   the desk could not be reached with the answer
 */
export class AskedBack {
  #visit;
  #offers;
  #agents;

  constructor({ visit, offers, agents }) {
    this.#visit = visit;
    this.#offers = offers;
    this.#agents = agents;
  }

  /** The entry with the one question of this visit, or null. */
  get entry() {
    return this.#agents.log.find(({ asks }) => asks && asks.state !== "dropped") ?? null;
  }

  #now(entry, news) {
    entry.asks = { ...entry.asks, ...news };
    this.#agents.emit("asks-back", { entry });
  }

  /** A desk has answered. `hasRoom` says whether the visitor can be asked where the cards will be. */
  async notice(entry, { hasRoom }) {
    const question = entry.reply && !entry.failed && questionIn(entry.reply.text);
    if (!question) return;
    if (!hasRoom || this.entry) return this.#now(entry, { question, state: "dropped", why: this.entry ? "enough" : "no place" });
    this.#now(entry, { question, state: "open" });
    this.#now(entry, await this.#decide(question));
  }

  async #decide(question) {
    const { words, goals, text } = this.#visit, { told, goal = "-" } = ABOUT[question];
    const known = told.map((kind) => this.#offers.wordsFor(kind)).find(Boolean);
    if (known) return { state: "kept", by: "page", because: known };
    const said = words.length > 0 ? await this.#agents.aside({ agent: "guide", task: TASK, words: toRead(question, text), within: FOR_THE_GUIDE }) : null;
    if (said === null) return { state: "asked", by: "page" };
    const because = this.#quoteIn(said);
    // What they want to do again is no answer, unless it is about the same. And of the rest the desk knows already.
    const others = [...goals.filter((one) => one.quote && !one.question?.endsWith(goal)).map(({ quote }) => quote), ...this.#offers.told];
    return because && !others.some((one) => isIn(one, because) || isIn(because, one)) ? { state: "kept", by: "guide", because } : { state: "asked", by: "guide" };
  }

  // The visitor's words that the guide has copied, or null. Only what they really wrote counts.
  #quoteIn(said) {
    const { text } = this.#visit, copied = /["“«„]([^"”»“]+)["”»“]/.exec(said)?.[1] ?? said;
    if (/^\W*ask\b/i.test(said)) return null;
    const quote = (findExact(copied, text) ?? findClose(copied, text))?.text.trim();
    return quote && quote.length <= QUOTE && fold(quote).text.length > 3 ? quote : null;
  }

  /**
   * The visitor has tapped "yes" or "no". Only an answer that brings a card goes to the desk, in the words that stood
   * there. No AI has a part in it: the desk's own code finds the card.
   */
  async answer(which) {
    const { entry } = this, { says, card } = QUESTIONS[entry.asks.question][which] ?? {};
    if (!card) return this.#now(entry, { state: which });
    this.#now(entry, { state: "sent", isSilent: false });
    const site = this.#visit.partners.desk("recovery"), sent = this.#agents.notes(site, says);
    try {
      const { report } = await askBridge({ address: site.url, label: site.name, action: SEARCH.recovery, args: { about: says }, signal: AbortSignal.timeout(FOR_THE_DESK) });
      const { shown } = referencesIn(report).some(({ ref }) => ref === card) ? await this.#visit.showCards([card]) : { shown: [] };
      if (!shown.length) throw new Error("The desk has sent something else.");
      sent.reply = { text: report, shown };
      this.#offers.settle(site.kind, says, this.#visit.cards.filter(({ ref }) => ref === card));
      this.#now(entry, { state: which, card });
    } catch {
      sent.failed = "The site did not answer.";
      this.#now(entry, { state: "asked", isSilent: true });
    }
  }
}

/** The log as it can go on after the page was loaded again: nobody is waiting for anything any more. */
export const settled = (log) => log.map((entry) => (entry.asks && isWaiting(entry.asks) ? { ...entry, asks: { ...entry.asks, state: "asked", by: entry.asks.by ?? "page" } } : entry));
