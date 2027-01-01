// The agents of one hospital's desk, for its own page. The page lives in the desk's folder, such as /rrf/,
// and online also at an address of its own.
//
// Code answers most of what people ask, with an AI and without one: see answers.js. Where another site
// of ours knows more, code asks it, once the visitor has read the words and said yes.

import { Agents } from "../agents/agents.js";
import { isAdvice, notHarmless, notOurs } from "../agents/no-advice.js";
import { openOutcome, outcomeAction } from "./outcome.js";

const FIGURES = "website_how_did_it_go";
const NOT_LOADED =
  "The part of this desk that reads your words could not be loaded. Check your connection, then load the page again.";
/** Our other sites, by what this desk calls them. kind says whose they are, for the page. */
const SITES = {
  main: { name: "A Hundred Like You", kind: "people" },
  evidence: { name: "The evidence desk", kind: "evidence" },
  recovery: { name: "The recovery desk", kind: "recovery" },
};
/** What a model reads about them. */
const TOOL_NOTES = {
  people_like:
    "A Hundred Like You, another site, where all desks count together. It knows how one thing went for some of the people: women or men, people with a disability, people who could not do it before. Ask how many of them could do one thing.",
  evidence:
    "The evidence desk, another site. It knows the research on what helps before or after a new hip or knee. Ask about the one thing the visitor asked about.",
  recovery:
    "The recovery desk, another site. It knows what the NHS and some of its hospitals advise on getting ready and on the weeks after: stairs, living alone, driving, sleep, pain, the wound. Ask about the one thing the visitor asked about.",
};

/** What reads a question and answers it. It comes when somebody turns to the desk. */
let reading = null;
const toRead = () =>
  (reading ??= import("./answering.js").catch((error) => {
    reading = null;
    throw error;
  }));

const inSentence = (name) => name.replace(/^The /, "the ");
const withoutLinks = (text) => text.replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1");

/**
 * Besides everything Agents offers:
 * outcome   what the desk knows: see openOutcome in outcome.js, and learn in answering.js
 * shown     the ids of the questions the last answer is about; event "shown" when that changes
 *
 * A question about some of the people here comes as the event "some", with the desk's own answer as its
 * plan. When all desks together have answered it, the event comes again, with the answer and what
 * sayTogether says about it.
 */
class OutcomeDesk extends Agents {
  /**
   * :param base: the desk's folder
   * :param sites: the addresses of our other sites: { main, evidence, recovery }
   */
  static async open({ base = new URL("./", document.baseURI).href, sites = {} } = {}) {
    const outcome = openOutcome(base);
    let desk = null,
      asked = "",
      known = null;
    const isAboutPeople = () => desk.#parts.asksAboutPeople(desk.outcome, asked);
    desk = new OutcomeDesk({
      base,
      actions: [outcomeAction({ outcome: () => outcome, found: (answer) => desk.#take(answer) })],
      prepare: async (typed) => {
        asked = typed;
        const { text, isSure } = await desk.#byItself(typed);
        known = isSure ? text : null;
      },
      known: { desk: () => known },
      toolNotes: TOOL_NOTES,
      // One step for each message. What comes next is on the buttons.
      offer: { desk: (names, used) => (used.size ? [] : isAboutPeople() ? [FIGURES] : names) },
      // Small models say that they have no figures, and do not look.
      insist: {
        desk: (used, said) =>
          said && !used.size && isAboutPeople() ? { tool: FIGURES, input: { about: asked } } : null,
      },
      instead: { desk: (said, { isStruck }) => desk.#instead(said, { isStruck, asked }) },
      siteOf: (host) => desk.#siteOf(host),
      onPartnerReply: (reply) => desk.#replied(reply),
      guardData: () => ({
        cards: desk.references,
        visitorText: desk.typed,
        names: desk.outcome.catalogue.questions.map(({ name }) => name),
      }),
    });
    desk.#sites = sites;
    desk.outcome = Object.assign(await outcome, { aboutTheAi: () => desk.aboutTheAi() });
    desk.references = desk.outcome.catalogue.questions.map(({ id }) => `${desk.outcome.code}:${id}`);
    return desk;
  }

  shown = [];
  #sites = {};
  #parts = null; // what answering.js holds, once it is there
  #to = null; // the desk that the visitor asks with this message: "recovery" or "evidence"
  #said = null; // what this desk says by itself to the last message, once it knows
  #answer = null; // what it said, as in answers.js
  #asked = null; // which other site was asked, and what came of it: { who, request, state, url }
  #asking = null; // stops a question to another site

  /** Everything the visitor typed here. */
  get typed() {
    return this.transcript
      .filter((line) => line.who === "visitor")
      .map((line) => line.text)
      .join("\n");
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
   * Sends the visitor's words and returns what came of them, as in Agents, with more:
   *   answer  what this desk said by itself, as in answers.js, or null
   *   asked   { who, request, state, url } when it came to asking another site: who is "main",
   *           "recovery" or "evidence", state is "answered", "declined" or "failed", and url is where
   *           the answer stands, if there is one
   *
   * :param to: "recovery" or "evidence", when the words are for that desk
   */
  async send(text, { to = null, ...options } = {}) {
    const over = this.isEnding && (await this.untilFree());
    if (over) return { ...over, answer: null, asked: null };
    this.#to = to;
    this.#said = this.#answer = this.#asked = null;
    const turn = await super.send(text, options);
    const named = turn.parts
      .filter((part) => part.type === "card")
      .map((part) => part.ref.slice(part.ref.indexOf(":") + 1));
    if (named.length) this.show(named);
    const { error, ...rest } = turn;
    // Where code is sure of its answer, it is no news that no AI is set up.
    const isWhole = this.#asked || this.#answer?.isSure;
    return {
      ...rest,
      ...(error && !(isWhole && error.code === "no-ai") ? { error } : {}),
      answer: this.#answer,
      asked: this.#asked,
    };
  }

  /** Stops the answer that is being written, and the question to another site. */
  stop() {
    super.stop();
    this.#asking?.abort(new DOMException("Stopped by the visitor", "AbortError"));
  }

  /** Without an AI, code answers as well as it can. */
  async withoutAi(words) {
    const { text, answer } = await this.#byItself(words);
    if (answer) this.#take(answer);
    return text;
  }

  // What the desk says instead of what it may never say, or null.
  #instead(said, { isStruck, asked }) {
    const { NO_VERDICT, aboutDesk } = this.#parts;
    if (isStruck("calm")) return notHarmless(this.language?.code);
    if (isStruck("praise")) return NO_VERDICT;
    const isOurs = !isAdvice(said, {
      asked: this.outcome.words.isAboutTheChoice(asked),
      language: this.language?.code,
      visitorText: this.typed,
    });
    return isOurs ? null : notOurs(aboutDesk(this.outcome), this.language);
  }

  // This answer is the one that the visitor gets.
  #take(answer) {
    this.#answer = answer;
    if (answer.shown.length) this.show(answer.shown);
  }

  // What the desk says by itself: { text, isSure, answer }. Where it isn't sure, an AI may understand
  // more. Asked twice about one message, it says the same: when an AI fails halfway, nobody should have
  // to decide again what may be sent.
  #byItself(typed) {
    this.#said ??= this.#read().then(
      async (parts) => {
        const { outcome } = this;
        if (this.#to) return { text: await this.#askDesk(this.#to, typed), isSure: true };
        const answer = await parts.answerTo(outcome, typed);
        if (answer.isSure) this.#take(answer);
        if (answer.ask) return { text: await this.#askAll(answer), isSure: true };
        return { text: parts.sayAnswer(outcome, answer), isSure: answer.isSure, answer };
      },
      () => ({ text: NOT_LOADED, isSure: true }),
    ); // Without it the figure for everybody would look like the answer to anything.
    return this.#said;
  }

  async #read() {
    const parts = await toRead();
    await parts.learn(this.outcome);
    this.#parts = parts;
    return parts;
  }

  // --- Other sites of ours --------------------------------------------------------------------

  // About women, people with a disability, people who could not do it before: all desks together.
  async #askAll(plan) {
    const { WHY, askAll, sayTogether } = this.#parts,
      { outcome } = this;
    this.emit("some", { plan, state: "said" });
    const { state, reply } = await this.#askSite("main", {
      request: plan.ask.text,
      why: WHY,
      run: (about) =>
        askAll({ ...about, ask: plan.ask, traits: outcome.catalogue.traits }).then((answer) => ({
          ...answer,
          text: answer.report,
        })),
    });
    const said = reply && sayTogether(reply);
    if (reply) this.emit("some", { plan, state, answer: reply, said });
    const here = `The figure on this page is for everybody ${outcome.figures[plan.ask.question.id] ? "operated on here" : "across England"}.`;
    return reply ? said.caption : `${this.#sayNone("main", state)} ${here}`;
  }

  // About getting ready and the weeks after, or about what helps.
  async #askDesk(who, request) {
    const { ONLY_HERE, OTHER_DESKS, askDesk } = this.#parts;
    const { state, reply } = await this.#askSite(who, {
      request,
      why: `${ONLY_HERE} ${OTHER_DESKS[who].knows}`,
      run: (about) => askDesk({ ...about, who }),
    });
    return reply ? reply.text : this.#sayNone(who, state);
  }

  #sayNone(who, state) {
    return state === "declined" ? "Nothing was sent." : `${SITES[who].name} can't say it right now.`;
  }

  // Asks the visitor first, and one of our other sites then. Every word of it goes into the log, as when
  // an AI asks. Returns { state, reply }.
  async #askSite(who, { request, why, run }) {
    const site = this.#siteOf(new URL(this.#sites[who]).host),
      about = { site, request },
      name = inSentence(site.name);
    this.#asking = new AbortController();
    const { signal } = this.#asking,
      title = `Shall I ask ${name}?`;
    this.note(`${why} ${title}`);
    this.emit("ask-partner", about);
    const decision = await this.askVisitor({ kind: "partner", ...about, title, why, signal });
    signal.throwIfAborted();
    if (decision !== "allow") {
      this.emit("partner-reply", { ...about, declined: true, refs: [], parts: [], shown: [] });
      this.#asked = { who, request, state: "declined", url: null };
      return { state: "declined" };
    }
    const entry = {
      id: 1 + Math.max(0, ...this.log.map(({ id }) => id)),
      at: new Date().toISOString(),
      kind: "partner",
      to: site.host,
      site: site.name,
      whose: site.kind,
      url: site.url,
      what: request,
      size: request.length,
      byCode: "alone",
    };
    this.log.push(entry);
    let reply = null;
    try {
      reply = await run({ address: site.url, request, signal });
      entry.reply = { text: reply.text, shown: [] };
    } catch (error) {
      entry.failed = "The site did not answer.";
      signal.throwIfAborted();
      console.warn(`${site.name} did not answer. ${error.message}`);
    } finally {
      this.emit("partner-reply", { ...about, refs: [], parts: [], shown: [], failed: !reply });
    }
    const state = reply ? "answered" : "failed";
    this.#asked = { who, request, state, url: reply?.url ?? null };
    return { state, reply };
  }

  #siteOf(host) {
    const who = Object.keys(this.#sites).find((one) => new URL(this.#sites[one]).host === host);
    return who
      ? { ...SITES[who], short: SITES[who].name, who, host, url: `${this.#sites[who]}/` }
      : { kind: "partner", name: host, short: host };
  }

  // An AI has asked one of our other sites. What came back passed through a model, so of a card only
  // whole replies count, word for word.
  #replied({ site: { who, name, url }, request, text, failed, declined }) {
    if (!who) return {};
    const state = declined ? "declined" : failed ? "failed" : "answered";
    const read =
      state === "answered" &&
      (who === "main" ? { text: `${name} says: ${withoutLinks(text)}`, url } : this.#parts.readReply(who, text, url));
    this.#asked = { who, request, state, url: read ? read.url : state === "answered" ? url : null };
    return {
      tell:
        state === "answered"
          ? (read?.text ?? `${name} has an answer. You can read it there.`)
          : this.#sayNone(who, state),
    };
  }
}

export const openDesk = (options) => OutcomeDesk.open(options);
