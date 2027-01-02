// Our go-between makes one website's answer the next one's question. A website of another team knows its own subject and
// nothing of hips and knees. Our two desks are the other way round. So as soon as such a website has answered, an agent of
// ours reads the answer, works out what the visitor's body has to do for it, and writes the question for the one of our
// desks that can tell when people can do that again. What it is told stands in ../agents/hundred.hocon. The visitor reads
// the question below the answer (page/between.js), and only their tap sends it.
//
// Without an AI, and when it comes too late or anything that it wrote is wrong (written-question.js), nobody hears of it, and
// the page says there what it can say by itself.

import { briefly } from "../agents/listener.js";
import { ENGLISH, spokenNow } from "../ui/translate.js";

/** Its name in the network, in the log, and in the story of the visit. */
export const GO_BETWEEN = "go_between";
/** So long the page waits for it, in milliseconds. */
const PATIENCE = 4_000;
/** Its three lines are short. This is twice as much as they need, in tokens. */
const ENOUGH = 80;
/** What it gets to read of the visitor's own words, in characters: as much as an offer quotes of them. */
const QUOTE = 120;

/** All that it gets to read. What the visitor has tapped is not among it, and neither is the rest of what they wrote. */
export const toRead = ({ joint, wish, name, answer }) =>
  `The visitor has been offered a new ${joint}.${wish ? ` What they want to do again, in their own words: "${shortened(wish)}"` : ""}\n\n${name} says:\n"""\n${answer}\n"""`;
const shortened = (quote) => (quote.length > QUOTE ? quote.slice(0, QUOTE).replace(/\s+\S*$/u, " …") : quote);

/**
 * All of it stands in the log of who was asked. The entry of the other team's website there gets `next`:
 * { state, needs, desk, question, refs, isSilent, isRefused, isTold }.
 *
 * state      "reading"   the go-between is at it
 *            "open"      the visitor can read its question
 *            "sent"      it is on its way to the desk
 *            "answered"  the desk has answered, with the cards `refs`. Without one it has nothing on this
 *            "none"      there is no question
 * needs      what the visitor's body has to do for it: "kneel"
 * desk       which of our desks can tell: "recovery" or "evidence"
 * question   the words for it
 * isSilent   the desk could not be reached with them
 * isRefused  it has written something that our code did not let stand
 * isTold     whoever listens has heard of the question
 *
 * The desk's own entry gets `after`, the name of the website whose answer its question came from.
 */
export class GoBetween {
  #visit;
  #offers;
  #agents;
  #over = null; // ends its reading
  #sending = null; // the entry whose question is going out

  constructor({ visit, offers, agents }) {
    this.#visit = visit;
    this.#offers = offers;
    this.#agents = agents;
    // Somebody who may need help, or who has written that they want to die, is asked nothing else.
    agents.on("heard", () => this.#takeBack());
    visit.on("change", ({ what }) => {
      if (what === "joint") this.#takeBack(); // it is the other one after all
    });
    agents.on("sent", (entry) => {
      if (entry.kind === "partner" && entry.what === this.#sending?.next.question) entry.after = this.#sending.site;
    });
  }

  #takeBack() {
    this.#over?.abort();
    for (const entry of this.#agents.log) if (entry.next?.state === "open") this.#now(entry, { state: "none" });
  }

  #now(entry, news) {
    entry.next = { ...entry.next, ...news };
    this.#agents.emit("go-between", { entry });
  }

  /** A website has answered. The go-between reads what another team's says, in English and once, as soon as the joint is known. */
  async notice(entry) {
    const { log, heard } = this.#agents,
      { joint, finder } = this.#visit;
    const isTheirs = entry.whose === "partner" && entry.reply && !entry.failed,
      isCalm = [null, "NO"].includes(heard);
    if (!isTheirs || !isCalm || !joint || !finder.english || spokenNow() !== ENGLISH) return;
    const same = log.find(({ next, to, reply }) => next && to === entry.to && reply?.text === entry.reply.text);
    if (same) return this.#now(entry, resumed(same).next);
    this.#now(entry, { state: "reading" });
    this.#now(entry, await this.#read(entry).catch(() => ({ state: "none" })));
  }

  async #read({ site: name, reply }) {
    const { joint } = this.#visit,
      { stopping } = this.#agents;
    this.#over = new AbortController();
    const said = await this.#agents.aside({
      agent: GO_BETWEEN,
      words: toRead({ joint, wish: this.#offers.wish, name, answer: reply.text }),
      within: PATIENCE,
      signal: AbortSignal.any([this.#over.signal, stopping].filter(Boolean)),
      through: (llm) => briefly(llm, ENOUGH),
      job: null,
    });
    if (!said || /^\W*NOTHING\b/.test(said)) return { state: "none" };
    const { questionIn } = await import("./written-question.js"); // only few visits need it
    const read = questionIn(said, { joint, name });
    if (!read) return { state: "none", isRefused: true };
    return this.#offers.isAnswered(read.desk, read.question) ? { state: "none" } : { state: "open", ...read };
  }

  /** The visitor has sent its question, in the words that stood there. `ask` is VisitAgents.ask, as the page has it: see voice.js. */
  async send(entry, ask) {
    const { state, desk, question } = entry.next;
    if (state !== "open") return; // one yes sends it once
    this.#offers.add(desk, question, GO_BETWEEN); // after a reload nobody else remembers it
    this.#sending = entry;
    this.#now(entry, { state: "sent", isSilent: false });
    const { replies, stopped } = await ask([question]).catch(() => ({ replies: [] }));
    const answer = replies.find(({ request, failed }) => request === question && !failed);
    this.#sending = null;
    this.#now(entry, answer ? { state: "answered", refs: answer.refs } : { state: "open", isSilent: !stopped });
  }
}

/** An entry of the log as it goes on after the page was loaded again. Nobody is reading or waiting any more, and the question was told. */
export function resumed(entry) {
  const { next } = entry;
  if (!next) return entry;
  const state = { reading: "none", sent: "open" }[next.state] ?? next.state;
  return { ...entry, next: { ...next, state, isTold: true } };
}
