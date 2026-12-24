// Websites of other teams. The guide asks one of them what is not for us to say, such as what can be sown in
// June. errands.js finds such a question in the visitor's words. This runs it, and says what came back.

import { joined, sentencesOf } from "../agents/caption.js";
import { sayDesk } from "../agents/told.js";
import { Errands } from "./errands.js";
import { monthAfter, monthName } from "./months.js";
import { neighboursAt, slotOf } from "./neighbour-list.js";
import { sentencesIn } from "./sentences.js";

// "… after 3 months", as the cards of the recovery desk say it.
const AFTER = /\bafter (?:about |at least )?(?:\d+ to )?(\d+) (week|month)s?\b/i;
const ABOUT_KNEELING = /kneel|garden/i;

export class Neighbours {
  #visit;
  #load;
  #errands;
  #list = [];
  #errand = null; // what the last message asks one of them

  /** base is the address of the page's folder. `load` and `today` are for tests. */
  constructor(visit, { base, load = () => neighboursAt(base), today = () => new Date() }) {
    this.#visit = visit;
    this.#load = load;
    this.#errands = new Errands(visit, today);
  }

  // --- Who they are ------------------------------------------------------------------------------

  /** The neighbours' names as tools of the guide, with what each is for: { sow_clock: "Sow Clock, …" }. */
  get tools() {
    return Object.fromEntries(this.#list.map((one) => [slotOf(one), `${one.name}, a website of another team. Ask it ${one.for}.`]));
  }

  /** The address of a neighbour's network, or null for any other name. */
  networkOf(slot) {
    return this.#list.find((one) => slotOf(one) === slot)?.url ?? null;
  }

  // Two can share a host. hint is a name as a tool, or the address of a network.
  #at(host, hint) {
    const there = this.#list.filter(({ site }) => site.host === host);
    return there.find((one) => [one.name, one.url, slotOf(one)].includes(hint)) ?? there[0] ?? null;
  }

  /** Who sits at a host, for the page: { kind, name, short, url }, or null. */
  siteOf(host, hint) {
    return this.#at(host, hint)?.site ?? null;
  }

  /** What a yes on the page sends for these ids, as far as they are questions of the list: [{ tool, host, request }]. */
  async agreed(ids) {
    const list = await this.#load(), taken = list.filter(({ id }) => ids.includes(id));
    for (const { request } of taken) this.#errands.in(request, list); // so that "And in July?" is understood after it
    return taken.map((one) => ({ tool: slotOf(one), host: one.site.host, request: one.request }));
  }

  // --- One message ---------------------------------------------------------------------------------

  /** Looks for a question for one of them in what the visitor typed. After a yes on the page there are no words. */
  async read(words) {
    this.#list = await this.#load();
    this.#errand = words ? this.#errands.in(words, this.#list) : null;
  }

  /** Whether the message is an errand. */
  get isOn() {
    return this.#errand !== null;
  }

  /** What the guide says to it without asking anybody, or null: { text, site }, with the site it names, if any. */
  get says() {
    const { say, site } = this.#errand ?? {};
    return say ? { text: say, site } : null;
  }

  /** What else they wrote, for our own desks. An errand of two steps leaves no room for a third. */
  get rest() {
    const { first, rest = "" } = this.#errand ?? {};
    return first ? "" : rest;
  }

  /** The site to ask next, as a tool of the guide: { tool, input }. Null when there is nothing left to ask. */
  next(used) {
    const { ask, first, request } = this.#errand ?? {};
    if (first && !used.has("recovery")) return { tool: "recovery", input: { request: first } };
    const tool = ask && slotOf(ask.neighbour);
    return request && !used.has(tool) ? { tool, input: { request } } : null;
  }

  /** The request to a site, as code words it, or null when it is none of the errand. */
  requestTo(tool) {
    const { ask, first, request } = this.#errand ?? {};
    return (tool === "recovery" ? first : ask && tool === slotOf(ask.neighbour) && request) || null;
  }

  /**
   * The message has its answer. Returns whether it was an errand. "Once I may kneel again" is a goal next to
   * the question. No agent reads the message for them, so our words do.
   */
  finish() {
    const errand = this.#errand, visit = this.#visit;
    this.#errand = null;
    if (!errand) return false;
    const { rest = "" } = errand;
    if (visit.finder.match(rest, visit.joint || "knee").goals.some(({ strong }) => strong)) visit.matchWords(rest);
    return true;
  }

  // --- What came back --------------------------------------------------------------------------------

  /**
   * What the guide tells of a reply, as in onPartnerReply of ../agents/agents.js.
   *
   * :param reply: what came, as there
   * :param answer: what replies.js makes of it
   */
  async tell(reply, answer) {
    const { site, failed, declined } = reply;
    if (!site || failed || declined) return answer;
    if (site.kind === "partner") return this.#tellTheirs(reply);
    return site.kind === "recovery" && this.#errand?.first ? this.#tellWhen(reply, answer) : answer;
  }

  // In their own words and under their name. A reply without anything that may stand is no answer.
  async #tellTheirs({ site, text }) {
    const { finder } = this.#visit, say = sentencesIn(finder.language), lead = say.othersSay(site.short);
    const { whatTheySay } = await import("./their-words.js"); // only few visits need it
    const said = await whatTheySay(text, finder, this.#at(site.host, site.name)?.itsWords);
    if (!said) return { failed: true, tell: say.noAnswer(site.short) };
    const tell = joined([lead, ...said.caption]);
    return { tell, brief: tell, lead, readable: said.readable };
  }

  // From when on they may kneel again, as the desk's card says it, and which month that is. Then the
  // neighbour can be asked about the time from then on. Without such a card the visitor has to name a month.
  #tellWhen({ site }, { shown = [], says, lead, nothing }) {
    const { ask, planned } = this.#errand, { cards, finder } = this.#visit, say = sentencesIn(finder.language);
    const tell = (lines) => sayDesk(site.short, { shown, says: lines, lead, nothing }).text;
    for (const { ref } of shown) {
      const card = cards.find((one) => one.ref === ref), sentences = sentencesOf(card?.says ?? "");
      const at = sentences.findIndex((sentence) => AFTER.test(sentence));
      if (at < 0 || !card.topics?.some((topic) => ABOUT_KNEELING.test(topic))) continue;
      const [, count, unit] = AFTER.exec(sentences[at]);
      const month = monthAfter(planned, /month/i.test(unit) ? Number(count) : Math.ceil(Number(count) / 4));
      const { later } = Object.assign(this.#errand, this.#errands.fromMonth(ask, month));
      const why = joined([say.byThen(...[planned, month].map((one) => monthName(one, finder.language ?? "en"))), later].filter(Boolean));
      const text = joined([tell([{ ref, text: joined(sentences.slice(0, at + 1)) }]), why]);
      return { shown, tell: text, brief: text, lead, why };
    }
    const text = joined([tell(says), this.#errands.askBack(ask, "month", "whichMonth").say]);
    return { shown, tell: text, brief: text, lead };
  }
}
