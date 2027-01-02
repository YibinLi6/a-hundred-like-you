// Websites of other teams. The guide asks one of them what is not for us to say, such as what can be sown in
// June. errands.js finds such a question in the visitor's words. This runs it, and says what came back.

import { joined } from "../agents/caption.js";
import { Errands } from "./errands.js";
import { kneelingFrom, monthName } from "./months.js";
import { neighboursAt, slotOf } from "./neighbour-list.js";
import { asksOfOurRange } from "./our-range.js";
import { sentencesIn } from "./sentences.js";
import { isBeforeFrost, NAME as SOW_CLOCK, sownIn } from "./sow-clock.js";
import { saysYes } from "./yes.js";

export class Neighbours {
  #visit;
  #load;
  #errands;
  #list = [];
  #errand = null; // what the last message asks one of them
  #offered = null; // the errand for our code that the guide has just offered
  #plants;
  #cards;

  /** base is the address of the page's folder. `cards` fetches those of one of our desks. `plants` returns Sow Clock's list, or null as long as nobody has asked for it. `load` and `today` are for tests. */
  constructor(
    visit,
    {
      base,
      cards = async (desk) => visit.partners.cards(desk),
      plants = () => null,
      load = () => neighboursAt(base),
      today = () => new Date(),
    },
  ) {
    this.#visit = visit;
    this.#plants = plants;
    this.#cards = cards;
    this.#load = load;
    this.#errands = new Errands(visit, today);
  }

  // --- Who they are ------------------------------------------------------------------------------

  /** The neighbours' names as tools of the guide, with what each is for: { sow_clock: "Sow Clock, …" }. */
  get tools() {
    return Object.fromEntries(
      this.#list.map((one) => [slotOf(one), `${one.name}, a website of another team. Ask it ${one.for}.`]),
    );
  }

  /** Fetches the list, if it isn't here yet. It never fails. */
  async load() {
    this.#list = await this.#load();
  }

  /**
   * Sow Clock for the guide's third letter (offers.js): { goals, tool, site, letter }. `letter` is the request with
   * {word} for the plants. Null until the list is here.
   */
  get garden() {
    const it = this.#list.find(({ name }) => name === SOW_CLOCK),
      letter = it?.errands.find((errand) => errand.letter)?.letter;
    return letter ? { goals: it.goals, tool: slotOf(it), site: it.site, letter: letter.en } : null;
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
    const list = (this.#list = await this.#load()), // so that the page can say who is asked, also before the first message
      taken = list.filter(({ id }) => ids.includes(id));
    for (const { request } of taken) this.#errands.in(request, list); // so that "And in July?" is understood after it
    return taken.map((one) => ({ tool: slotOf(one), host: one.site.host, request: one.request }));
  }

  // --- One message ---------------------------------------------------------------------------------

  /**
   * Looks for a question for one of them in what the visitor typed. After a yes on the page there are no words.
   * "Once I may kneel again" is a goal next to the question. No agent reads the message for it, so our words
   * do. It comes on stage first, and the answer after it.
   *
   * :param onlyByCode: without an AI only our code can ask
   */
  async read(words, { onlyByCode = false } = {}) {
    const visit = this.#visit;
    this.#list = await this.#load();
    const offered = this.#offered;
    this.#offered = null;
    this.#errand =
      offered && saysYes(words)
        ? { ...offered, isAgreed: true }
        : words && !asksOfOurRange(visit, words)
          ? this.#errands.in(words, this.#list, { onlyByCode })
          : null;
    if (this.#errand?.planned && !this.#errand.month) this.#errand = await this.#onceTheyKneel(this.#errand);
    const { rest = "" } = this.#errand ?? {};
    if (visit.finder.match(rest, visit.joint || "knee").goals.some(({ strong }) => strong)) visit.matchWords(rest);
  }

  /** Whether the message is an errand. */
  get isOn() {
    return this.#errand !== null;
  }

  /** What the guide says to it without asking anybody, or null: { text, site }, with the site it names, if any. */
  get says() {
    const { ask, month, why, isAgreed, say, site } = this.#errand ?? {};
    if (!month) return say ? { text: say, site } : null;
    const { askSowClock, isAskingSowClock } = sentencesIn(this.#visit.finder.language),
      { offer } = this;
    if (isAgreed) return { text: isAskingSowClock };
    return {
      text: joined([why, offer ? askSowClock : this.told({ month })].filter(Boolean)),
      site: ask.neighbour.site,
    };
  }

  /** What our code could ask Sow Clock for: { month, isAgreed }, or null. With the list it already has, nobody is asked again. */
  get offer() {
    const { month, isAgreed = false } = this.#errand ?? {};
    return month && !this.#plants() ? { month, isAgreed } : null;
  }

  /** What Sow Clock's list has for a month, as the guide says it, or that no answer came. */
  told({ month }) {
    const { language } = this.#visit.finder,
      say = sentencesIn(language),
      plants = this.#plants();
    if (!plants) return say.noAnswer(SOW_CLOCK);
    const found = sownIn(plants, month).map(({ id, days }) => say.plant(say.plants[id], ...days));
    return found.length > 0
      ? say.sown(monthName(month, language ?? "en"), isBeforeFrost(month), found)
      : say.nothingThere(SOW_CLOCK);
  }

  /** What else they wrote, for our own desks. What can be sown once they may kneel again leaves no room for more. */
  get rest() {
    const { planned, rest = "" } = this.#errand ?? {};
    return planned ? "" : rest;
  }

  /** The site to ask next, as a tool of the guide: { tool, input }. Null when there is nothing left to ask. */
  next(used) {
    const { ask, request } = this.#errand ?? {},
      tool = ask && slotOf(ask.neighbour);
    return request && !used.has(tool) ? { tool, input: { request } } : null;
  }

  /** The request to a site, as code words it, or null when it is none of the errand. */
  requestTo(tool) {
    const { ask, request } = this.#errand ?? {};
    return (ask && tool === slotOf(ask.neighbour) && request) || null;
  }

  /**
   * The message has its answer, or it was stopped. Returns whether it was an errand. A yes to what the guide has offered
   * can be the next one.
   */
  finish({ stopped = false } = {}) {
    const was = this.isOn,
      offer = stopped ? null : this.offer;
    this.#offered = offer && !offer.isAgreed ? this.#errand : null;
    this.#errand = null;
    return was;
  }

  // --- What came back --------------------------------------------------------------------------------

  /**
   * What the guide tells of a reply, as in onPartnerReply of ../agents/site-options.js.
   *
   * :param reply: what came, as there
   * :param answer: what replies.js makes of it
   */
  async tell(reply, answer) {
    const { site, failed, declined } = reply;
    return site?.kind === "partner" && !failed && !declined ? this.#tellTheirs(reply) : answer;
  }

  // In their own words and under their name. A reply without anything that may stand is no answer.
  async #tellTheirs({ site, text }) {
    const { finder } = this.#visit,
      say = sentencesIn(finder.language),
      lead = say.othersSay(site.short);
    const { whatTheySay } = await import("./their-words.js"); // only few visits need it
    const said = await whatTheySay(text, finder, this.#at(site.host, site.name));
    if (!said) return { failed: true, tell: say.noAnswer(site.short) };
    const tell = joined([lead, ...said.caption]);
    return { tell, brief: tell, lead, readable: said.readable };
  }

  // The errand for the month from which on they may kneel again. A card of our recovery desk says when that is. Without
  // such a card the visitor has to name a month.
  async #onceTheyKneel({ ask, planned, rest }) {
    const { joint, finder } = this.#visit,
      code = finder.language ?? "en",
      cards = await this.#cards("recovery").catch(() => []);
    const card = cards.find(
      (one) =>
        (one.joints ?? []).includes(joint ?? finder.jointIn(this.#visit.text) ?? "knee") && kneelingFrom(one, planned),
    );
    if (!card) return { ...this.#errands.askBack(ask, "month", "whichMonth"), rest };
    const month = kneelingFrom(card, planned),
      { later, ...errand } = this.#errands.fromMonth(ask, month);
    const why = joined(
      [sentencesIn(finder.language).byThen(monthName(planned, code), monthName(month, code)), later].filter(Boolean),
    );
    return { ...errand, planned, rest, why };
  }
}
