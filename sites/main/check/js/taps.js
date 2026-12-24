// Experiment 5. The reader answers the three questions about themselves, and the page lists all that
// leaves it. Then it asks another website for help, and shows the message word for word.

import { sayAnswer } from "../../count/say.js";
import { ActionBridgeClient } from "../../runtime/action-transport.js";
import { calm, el, fill, number } from "../../ui/dom.js";
import { GOAL } from "./example.js";
import { works } from "./press.js";
import { breakable } from "./words.js";

const DESK = "the evidence desk";

export class Taps {
  #parts;
  #count;
  #partners;
  #leaving;
  #question;
  #about = {};
  #taps = 0;
  #since = Infinity; // the time of the first tap
  #cards = null; // what the evidence desk answered

  /**
   * :param count: a Count
   * :param partners: the partner sites, which know the evidence desk's cards
   * :param leaving: a Leaving, for what leaves this page
   */
  constructor(section, { count, partners, leaving }) {
    this.#parts = Object.fromEntries(["status", "ask", "again", "asks", "figure", "list", "aloud"].map((name) => [name, section.querySelector(`[data-${name}]`)]));
    this.#count = count;
    this.#partners = partners;
    this.#leaving = leaving;
    this.#parts.ask.addEventListener("click", () => this.#isAsking() || this.#ask());
    this.#parts.again.addEventListener("click", () => this.#restart());
  }

  async open() {
    // After this, everything a tap needs is on the page. The desk's cards come now as well, so that
    // later only the question leaves. If they can't be had, the taps still work.
    ({ question: this.#question } = await this.#count.table(GOAL));
    await this.#partners.cards("evidence").catch(() => {});
    this.#showAsks();
    this.#showFigure();
    works(this.#parts.ask);
  }

  /** Shows what left. Called whenever something did, so that nothing goes unseen. */
  refresh() {
    if (this.#question && this.#since < Infinity) this.#showList();
  }

  #tap(name, value) {
    this.#since = Math.min(this.#since, performance.now());
    this.#taps += 1;
    if (this.#about[name] === value) delete this.#about[name];
    else this.#about[name] = value;
    this.#showAsks();
    this.#showFigure();
    this.#showList();
  }

  #restart() {
    this.#about = {};
    this.#taps = 0;
    this.#since = Infinity;
    this.#cards = null;
    this.#showAsks();
    this.#showFigure();
    this.#showList();
    this.#parts.asks.querySelector("button").focus();
  }

  /** The button only looks switched off while the desk is asked. If it were, it would lose the focus. */
  #isAsking() {
    return this.#parts.ask.getAttribute("aria-disabled") === "true";
  }

  /** Asks the evidence desk for research on the goal, the way the guide does it. */
  async #ask() {
    const { ask } = this.#parts;
    this.#since = Math.min(this.#since, performance.now());
    this.#cards = null; // what came back the last time says nothing about this time
    ask.setAttribute("aria-disabled", "true");
    this.#say("Asking the evidence desk.");
    const page = new URL("bridge/action-bridge.html", this.#partners.addressOf("E01")).href;
    this.#leaving.portsLeadTo(page);
    const bridge = new ActionBridgeClient(page, DESK);
    try {
      await bridge.connect();
      const { cards } = await bridge.request("execute", {
        name: "find_evidence", args: { joint: this.#question.joint, about: this.#question.name }, requestId: "1", slyData: {},
      });
      // Only the references are used. Titles come from the cards the desk published.
      this.#cards = (await Promise.all(cards.map(({ reference }) => this.#partners.card(reference.replace(/[[\]]/g, ""))))).filter(Boolean);
      this.#showList();
      this.#parts.list.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
    } catch {
      this.#showList();
      this.#say("The evidence desk can't be reached right now. Try again in a minute.");
    } finally {
      bridge.dispose();
      ask.removeAttribute("aria-disabled");
    }
  }

  // --- What there is to see ---------------------------------------------------------------------

  /** The three questions, as they stand on the main page. */
  #showAsks() {
    const focused = document.activeElement?.dataset.answer;
    const { catalogue } = this.#count;
    const { nowQuestion, answers, levels, traits } = this.#question;
    fill(this.#parts.asks, traits.map((name) => {
      const { ask, answers: known } = catalogue.traits[name];
      const choices = name === "now" ? levels.map((level, i) => [level, answers[i]]) : Object.entries(known);
      return el("div", { class: `question ${name}` },
        el("h3", { class: "t-label", id: `ask-${name}` }, name === "now" ? nowQuestion : ask),
        el("div", { class: "switch", role: "group", "aria-labelledby": `ask-${name}` }, choices.map(([value, label]) => el("button", {
          type: "button", "aria-pressed": String(this.#about[name] === value), dataset: { answer: `${name} ${value}` }, onClick: () => this.#tap(name, value),
        }, label))));
    }));
    if (focused) this.#parts.asks.querySelector(`[data-answer="${focused}"]`)?.focus();
  }

  #showFigure() {
    const { number: figure, of, did, from } = sayAnswer(this.#question, this.#count.answer(GOAL, this.#about));
    fill(this.#parts.figure, el("b", { class: "t-number fact" }, figure), el("p", { class: "t-label" }, `${of} ${did}.`), el("p", {}, from));
  }

  #showList() {
    const { list, again } = this.#parts;
    const sites = this.#leaving.since(this.#since);
    const taps = this.#taps === 1 ? "One tap" : `${number(this.#taps)} taps`;
    again.hidden = this.#since === Infinity;
    list.parentElement.classList.toggle("sent", sites.length > 0);
    if (sites.length === 0) {
      fill(list, el("li", { class: "t-title" }, "Nothing."));
      this.#say(this.#taps === 0 ? "Tap your answers. The figure changes, and below stands everything that leaves this page."
        : `${taps}, and nothing has left this page. Now ask another website what helps with kneeling.`);
    } else {
      fill(list, sites.map((site) => this.#sayOne(site)));
      const messages = sites.flatMap(({ words }) => words).length;
      if (this.#cards) this.#say(messages === 1 ? "One message has left this page. It says what you want to do again. None of your answers is in it."
        : `${number(messages)} messages have left this page. Each says what you want to do again. None of your answers is in them.`);
    }
  }

  #say(words) {
    this.#parts.status.textContent = this.#parts.aloud.textContent = words;
  }

  /** One line of the list: a website, and every word it was sent. */
  #sayOne({ host, files, words }) {
    const isDesk = host === new URL(this.#partners.addressOf("E01")).host;
    return el("li", {},
      el("p", { class: "t-sub" }, isDesk ? `To ${DESK}, another website at ${host}` : `To ${host}`),
      words.length > 0 ? words.map((text) => el("p", {}, el("code", {}, breakable(text)), ` ${text.length} characters`)) : files.map((file) => el("code", {}, file)),
      isDesk && this.#cards?.length > 0 && el("p", {}, `Back came ${this.#cards.length} cards. The first: `, el("a", { href: this.#partners.addressOf(this.#cards[0].ref) }, this.#cards[0].title)));
  }
}
