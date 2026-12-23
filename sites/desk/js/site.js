// The agents of one hospital's desk, for its own page. The page lives in the desk's folder,
// such as /rrf/.

import { Agents } from "../agents/agents.js";
import { isAdvice, notHarmless, notOurs } from "../agents/no-advice.js";
import { aboutDesk, asksAboutPeople, NO_VERDICT, openOutcome, outcomeAction, questionsFor, sayNone } from "./outcome.js";

const ALL = "A Hundred Like You";
const NOT_LOADED = "The part of this desk that reads your words could not be loaded. Check your connection, then load the page again.";

// What reads a question and answers it. The page has enough to load without it, so it comes when
// somebody turns to the desk.
let reading = null;
const toRead = () => (reading ??= Promise.all([import("../agents/words.js"), import("./about-some.js"), import("./together.js")])
  .then(([words, about, together]) => ({ ...words, ...about, ...together })));

/**
 * Besides everything Agents offers:
 * outcome   what the desk knows: { code, name, statement, catalogue, figures }, and `words` once
 *           somebody has asked something
 * shown     the ids of the questions the last answer is about; event "shown" when that changes
 *
 * A question about some of the people here comes as the event "some", with what aboutSome returned as
 * its plan. When all desks together have answered it, the event comes again, with the answer and what
 * sayTogether says about it.
 */
export class OutcomeDesk extends Agents {
  /**
   * :param base: the desk's folder
   * :param main: the address of our main site, which can ask all desks together
   */
  static async open({ base = new URL("./", document.baseURI).href, main } = {}) {
    const outcome = openOutcome(base);
    let desk = null;
    const actions = [outcomeAction({ outcome: () => desk.#read().then(() => outcome), found: (ids) => desk.show(ids) })];
    let asked = "", known = null;
    desk = new OutcomeDesk({
      base,
      actions,
      prepare: async (typed) => {
        asked = typed;
        known = await desk.#byItself(typed);
      },
      known: { desk: () => known },
      // Small models say that they have no figures, and do not look.
      insist: { desk: (used, said) => (said && !used.size && asksAboutPeople(desk.outcome, asked) ? { tool: "website_how_did_it_go", input: { about: asked } } : null) },
      instead: { desk: (said, { isStruck }) => desk.#instead(said, { isStruck, asked }) },
      guardData: () => ({ cards: desk.references, visitorText: desk.typed, names: desk.outcome.catalogue.questions.map(({ name }) => name) }),
    });
    desk.#main = main;
    desk.outcome = await outcome;
    desk.references = desk.outcome.catalogue.questions.map(({ id }) => `${desk.outcome.code}:${id}`);
    return desk;
  }

  shown = [];
  #main = "";
  #said = null; // what this desk says by itself to the last message, once it knows
  #some = null; // the last question about some of the people: { plan, state, answer, said }
  #asking = null; // stops the question to all desks
  #always = false; // the visitor said yes for the rest of the visit

  /** Everything the visitor typed here. */
  get typed() {
    return this.transcript.filter((line) => line.who === "visitor").map((line) => line.text).join("\n");
  }

  start() {
    toRead().catch(() => {}); // it is said when somebody asks something
    return super.start();
  }

  show(questionIds) {
    this.shown = [...new Set(questionIds)];
    this.emit("shown", { questions: this.shown });
  }

  /**
   * Sends the visitor's words, and shows the figures the answer names. When they were about some of the
   * people here, the turn says so: `some` is { plan, state, answer, said }, with "said", "declined",
   * "failed" or "answered" as the state.
   */
  async send(text, options) {
    this.#said = this.#some = null;
    const turn = await super.send(text, options);
    const named = turn.parts.filter((part) => part.type === "card").map((part) => part.ref.slice(part.ref.indexOf(":") + 1));
    if (named.length) this.show(named);
    if (!this.#some || turn.stopped) return turn;
    const { error, ...rest } = turn;
    // The desk has said this without an AI. That none is set up is no news then.
    return { ...rest, ...(error && error.code !== "no-ai" ? { error } : {}), some: this.#some };
  }

  /** Stops the answer that is being written, and the question to all desks. */
  stop() {
    super.stop();
    this.#asking?.abort(new DOMException("Stopped by the visitor", "AbortError"));
  }

  // What the desk says instead of what it may never say, or null.
  #instead(said, { isStruck, asked }) {
    if (isStruck("calm")) return notHarmless(this.language?.code);
    if (isStruck("praise")) return NO_VERDICT;
    const isOurs = !isAdvice(said, { asked: this.outcome.words.isAboutTheChoice(asked), language: this.language?.code, visitorText: this.typed });
    return isOurs ? null : notOurs(aboutDesk(this.outcome), this.language);
  }

  // Gives the desk its words, and returns everything that needs them.
  async #read() {
    const parts = await toRead();
    this.outcome.words ??= new parts.Words(this.outcome.catalogue);
    return parts;
  }

  // What the desk says without an AI, or null. Asked twice about one message, it says the same: when an
  // AI fails halfway, nobody should have to decide again what may be sent.
  #byItself(typed) {
    this.#said ??= this.#read().then(async (parts) => {
      await this.outcome.words.learn(typed);
      return this.#aboutItself(typed) ?? this.#aboutSome(typed, parts);
    }, () => NOT_LOADED); // Without them the figure for everybody would look like the answer to anything.
    return this.#said;
  }

  // About the desk, and to somebody who asks whether to have the operation. Or null.
  #aboutItself(typed) {
    const { words } = this.outcome;
    const about = aboutDesk(this.outcome);
    return words.asksWhetherToOperate(typed) ? notOurs(about, this.language) : about[words.asksAboutThePage(typed)] ?? null;
  }

  // About women, people with a disability, people over 80. Or null.
  async #aboutSome(typed, parts) {
    const plan = await parts.aboutSome(this.outcome, typed);
    if (!plan) return null;
    this.#some = { plan, state: "said" };
    this.show(plan.shown);
    this.emit("some", this.#some);
    if (!plan.ask) return plan.say;
    this.#some = { plan, ...await this.#askAll(plan.ask, parts) };
    this.emit("some", this.#some);
    const here = `The figure on this page is for everybody ${this.outcome.figures[plan.ask.question.id] ? "operated on here" : "across England"}.`;
    return {
      answered: () => this.#some.said.caption,
      declined: () => `Nothing was sent. ${here}`,
      failed: () => `${ALL} can't say it right now. ${here}`,
    }[this.#some.state]();
  }

  // Asks the visitor first, and all desks together then. Every word of it goes into the log.
  async #askAll(ask, { WHY, askAll, sayTogether }) {
    const { host } = new URL(this.#main), site = { name: ALL, host, kind: "people" }, title = `Shall I ask ${ALL}?`;
    this.#asking = new AbortController();
    const { signal } = this.#asking, about = { site, request: ask.text };
    this.note(`${WHY} ${this.#always ? `So I ask ${ALL}.` : title}`);
    this.emit("ask-partner", { ...about, remembered: this.#always });
    const decision = this.#always ? "allow" : await this.askVisitor({ kind: "partner", ...about, title, why: WHY, signal });
    signal.throwIfAborted();
    if (decision !== "allow" && decision !== "always") {
      this.emit("partner-reply", { ...about, declined: true, refs: [], parts: [], shown: [] });
      return { state: "declined" };
    }
    this.#always ||= decision === "always";
    const entry = { id: 1 + Math.max(0, ...this.log.map(({ id }) => id)), at: new Date().toISOString(), kind: "partner", to: host, site: ALL, whose: site.kind, what: ask.text, size: ask.text.length };
    this.log.push(entry);
    let answer = null;
    try {
      answer = await askAll({ address: this.#main, ask, traits: this.outcome.catalogue.traits, signal });
      entry.reply = { text: answer.report, shown: [] };
    } catch (error) {
      entry.failed = "The site did not answer.";
      signal.throwIfAborted();
      console.warn(`${ALL} did not answer. ${error.message}`);
    } finally {
      this.emit("partner-reply", { ...about, refs: [], parts: [], shown: [], failed: !answer });
    }
    return answer ? { state: "answered", answer, said: sayTogether(answer) } : { state: "failed" };
  }

  /** Without an AI, key words still find the question. */
  async withoutAi(words, code) {
    const itself = await this.#byItself(words);
    if (itself) return itself;
    const { ids } = questionsFor(this.outcome, words);
    this.show(ids);
    if (!ids.length) return `${sayNone(words)} All questions are on this page.`;
    return `${code === "no-ai" ? "No AI is set up, so" : "Meanwhile"} I looked for key words. This comes closest.`;
  }
}

export const openDesk = (options) => OutcomeDesk.open(options);
