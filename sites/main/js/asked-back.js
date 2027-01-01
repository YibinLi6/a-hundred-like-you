// What our recovery desk asks back, on its way to the visitor and back again. The desk knows its cards, and our guide
// has read what the visitor wrote. Neither has both, and that stays so: the desk gets none of those words, and the
// guide only sees the question. So nobody is asked anything unless both of them want to know it.

import { QUESTIONS, questionIn } from "../agents/asks-back.js";
import { askBridge, SEARCH } from "../agents/bridge.js";
import { isPersonal } from "../agents/personal.js";
import { findClose, findExact, fold } from "../agents/quotes.js";
import { referencesIn } from "../guard/references.js";
import { lifeIn, ruledOut } from "./life.js";
import { yesOrNo } from "./yes-or-no.js";

/** So long a question waits for the guide, in milliseconds. After that the page passes it on. */
const FOR_THE_GUIDE = 4_000;
/** And so long an answer waits for the desk. */
const FOR_THE_DESK = 12_000;
/** What the guide gets to read of the visitor's words, and what it may quote of them, in characters. */
const LAST_WORDS = 1_500,
  QUOTE = 120;
/** "I live alone" and "I'm 71 and live alone" say no more than that, in so few words. "I live alone in a bungalow" does. */
const SHORT = 5,
  WORD = /\p{Script=Han}|[\p{L}\p{N}'’]+/gu;

/**
 * What a visitor may have said that answers each question.
 *
 * told   what they told about their life, by its kinds in life.js, or that there is no such thing in it
 * goals  what they want to do again, by the end of a goal's id. Once they have said yes to such a goal, it says it, too
 * near   a goal that may say it, and only an AI can tell: housework is no job
 */
const ANSWERS = {
  home: { told: ["alone", "helped"] },
  stairs: { told: ["upstairs"], goals: ["stairs"] },
  job: { told: ["works"], near: ["work"] },
  driving: { told: ["drives"], near: ["transport"] },
};

const TASK = `You are the guide of the page "A Hundred Like You". Another website has answered a request, and wants to ask our visitor one thing back. Nobody should be asked what they have told already, so read what they wrote.
If their words answer the question, or show that it does not matter to them, copy only those words, letter by letter. Their age answers nothing.
If not, or if you are not sure, write only: ASK`;
const toRead = (request, question, words) =>
  `The request: "${request}"\nThe question: "${QUESTIONS[question].asks}"\n\nThe visitor wrote:\n"""\n${words.slice(-LAST_WORDS)}\n"""`;

const isIn = (one, other) => fold(other).text.includes(fold(one).text);
const isAbout =
  (ends) =>
  ({ question, closest = [] }) =>
    [question, ...closest].some((id) => ends.some((end) => id?.endsWith(`-${end}`)));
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
 *            "dropped"  it was not passed on. `why` is "enough" after another question, "no place" where it could stand, or
 *                       "stopped" by the visitor
 * by         who has decided it: "guide", or "page" when it knew the answer, or when there was no AI, none in time, or
 *            nothing that it could mean
 * isSilent   the desk could not be reached with the answer
 */
export class AskedBack {
  #visit;
  #offers;
  #agents;
  #ask;
  /** Whether the visitor has the question before them. The page knows. */
  isInSight = () => false;

  constructor({ visit, offers, agents, ask = askBridge }) {
    this.#visit = visit;
    this.#offers = offers;
    this.#agents = agents;
    this.#ask = ask;
  }

  /** The entry with the one question of this visit, or null. */
  get entry() {
    return this.#agents.log.find(({ asks }) => asks && asks.state !== "dropped") ?? null;
  }

  #now(entry, news) {
    entry.asks = { ...entry.asks, ...news };
    this.#agents.emit("asks-back", { entry });
  }

  /** A website has answered, and only our recovery desk may ask back. `hasRoom` says whether the visitor can be asked where the cards will be. */
  async notice(entry, { hasRoom }) {
    const question = entry.whose === "recovery" && entry.reply && !entry.failed && questionIn(entry.reply.text);
    if (!question) return;
    if (!hasRoom || this.entry)
      return this.#now(entry, { question, state: "dropped", why: this.entry ? "enough" : "no place" });
    this.#now(entry, { question, state: "open" });
    this.#now(entry, await this.#decide(question, entry.what).catch(() => ({ state: "dropped", why: "stopped" })));
  }

  async #decide(question, request) {
    const { words, text, goals, finder } = this.#visit,
      answers = ANSWERS[question];
    const known =
      answers.told.map((kind) => this.#offers.wordsFor(kind) ?? ruledOut(finder, text, kind)).find(Boolean) ??
      goals.filter(isAbout(answers.goals ?? [])).find(({ quote, state }) => quote && state === "kept")?.quote;
    if (known) return { state: "kept", by: "page", because: known };
    const said =
      words.length > 0
        ? await this.#agents.aside({
            agent: "guide",
            task: TASK,
            words: toRead(request, question, text),
            within: FOR_THE_GUIDE,
          })
        : null;
    if (said && /^\W*ask\b/i.test(said)) return { state: "asked", by: "guide" };
    const because = said && this.#quoteIn(said);
    return because && this.#canAnswer(question, because)
      ? { state: "kept", by: "guide", because }
      : { state: "asked", by: "page" };
  }

  // The visitor's words that the guide has copied, or null. Only what they really wrote counts.
  #quoteIn(said) {
    const { text } = this.#visit,
      copied = /["“«„]([^"”»“]+)["”»“]/.exec(said)?.[1] ?? said;
    const quote = (findExact(copied, text) ?? findClose(copied, text))?.text.trim();
    return quote && quote.length <= QUOTE && fold(quote).text.length > 3 ? quote : null;
  }

  // What they want to do again is about something else, whatever a small model makes of it. So are a few words that only
  // say what else our own words know about their life, or how old they are.
  #canAnswer(question, quote) {
    const { finder, joint, goals } = this.#visit,
      { told, goals: same = [], near = [] } = ANSWERS[question];
    const theirs = goals.filter((goal) => goal.quote && (isIn(goal.quote, quote) || isIn(quote, goal.quote)));
    const wants = [...finder.match(quote, joint ?? "knee").goals, ...theirs];
    const tells =
      [...lifeIn(finder, quote).keys()].some((kind) => !told.includes(kind)) || (/\d/.test(quote) && isPersonal(quote));
    return (!wants.length || wants.some(isAbout([...same, ...near]))) && !(tells && quote.match(WORD).length <= SHORT);
  }

  /**
   * The visitor has written or said something. A mere "yes" or "no" counts like the tap, while the question stands before
   * them and our guide has asked nothing since. Returns whether it was their answer. `signal` as in answer().
   */
  async hear(words, { signal } = {}) {
    const lastSaid = this.#agents.transcript.findLast(({ who }) => who !== "visitor")?.parts.at(-1)?.text ?? "";
    const which =
      this.entry?.asks.state === "asked" && this.isInSight() && !/[?？]\W*$/.test(lastSaid) ? yesOrNo(words) : null;
    if (which) await this.answer(which, { signal });
    return which !== null;
  }

  /**
   * The visitor has tapped "yes" or "no". Only an answer that brings a card goes to the desk, in the words that stood
   * there. No AI has a part in it: the desk's own code finds the card. With `signal` they stop that, and can be asked again.
   */
  async answer(which, { signal } = {}) {
    const { entry } = this,
      { says, card } = QUESTIONS[entry.asks.question][which] ?? {};
    if (!card) return this.#now(entry, { state: which });
    this.#now(entry, { state: "sent", isSilent: false });
    const site = this.#visit.partners.desk("recovery"),
      sent = this.#agents.notes(site, says);
    sent.isAnswer = true; // "Who did what" says that the visitor's answer was passed on, and not that the page asked
    try {
      const { report } = await this.#ask({
        address: site.url,
        label: site.name,
        action: SEARCH.recovery,
        args: { about: says },
        signal: AbortSignal.any([AbortSignal.timeout(FOR_THE_DESK), signal].filter(Boolean)),
      });
      const { shown } = referencesIn(report).some(({ ref }) => ref === card)
        ? await this.#visit.showCards([card])
        : { shown: [] };
      if (!shown.length) throw new Error("The desk has sent something else.");
      sent.reply = { text: report, shown };
      this.#offers.settle(
        site.kind,
        says,
        this.#visit.cards.filter(({ ref }) => ref === card),
      );
      this.#now(entry, { state: which, card });
    } catch {
      sent.failed = "The site did not answer.";
      this.#now(entry, { state: "asked", isSilent: !signal?.aborted });
    }
  }
}

/** The log as it can go on after the page was loaded again: nobody is waiting for anything any more. */
export const settled = (log) =>
  log.map((entry) =>
    entry.asks && isWaiting(entry.asks)
      ? { ...entry, asks: { ...entry.asks, state: "asked", by: entry.asks.by ?? "page" } }
      : entry,
  );
