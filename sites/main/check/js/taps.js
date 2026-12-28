// Experiment 6. The reader answers the three questions about themselves, and the page lists all that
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
  #asked = null; // the last question to the evidence desk: { state, cards }, with the state "asking", "answered" or "failed"
  #news = ""; // what the last tap or the desk has changed, for whoever only hears the page

  /**
   * :param count: a Count
   * :param partners: the partner sites, which know the evidence desk's cards
   * :param leaving: a Leaving, for what leaves this page
   */
  constructor(section, { count, partners, leaving }) {
    this.#parts = Object.fromEntries(
      ["status", "ask", "again", "asks", "figure", "list", "aloud"].map((name) => [
        name,
        section.querySelector(`[data-${name}]`),
      ]),
    );
    this.#count = count;
    this.#partners = partners;
    this.#leaving = leaving;
    this.#parts.ask.addEventListener("click", () => this.#asked?.state === "asking" || this.#ask());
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
    if (this.#asked?.state === "failed") this.#asked = null; // that was said, and the reader has gone on
    const top = () => this.#button(`${name} ${value}`).getBoundingClientRect().top,
      before = top();
    this.#showAsks();
    this.#showFigure();
    this.#showList();
    const by = top() - before;
    if (by) scrollBy({ top: by, behavior: "instant" }); // the words above need another line, and the answer stays under the finger
  }

  #button(answer) {
    return this.#parts.asks.querySelector(`[data-answer="${answer}"]`);
  }

  #restart() {
    this.#about = {};
    this.#taps = 0;
    this.#since = Infinity;
    this.#asked = null;
    this.#showAsks();
    this.#showFigure();
    this.#showList();
    this.#parts.asks.querySelector("button").focus();
  }

  async #ask() {
    const asked = (this.#asked = { state: "asking", cards: [] });
    const isOver = () => asked !== this.#asked; // the reader has started again, and an answer now would belong to nothing
    this.#since = Math.min(this.#since, performance.now());
    this.#news = "";
    this.#showList();
    try {
      asked.cards = await this.#cardsFromDesk(isOver);
      asked.state = "answered";
      if (!isOver() && asked.cards.length > 0) this.#news = `${this.#cameBack(asked.cards)}${asked.cards[0].title}.`;
    } catch {
      asked.state = "failed";
    }
    if (isOver()) return;
    this.#showList();
    if (asked.state === "answered")
      this.#parts.list.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" });
  }

  /** Asks the evidence desk for research on the goal, the way the guide does it. */
  async #cardsFromDesk(isOver) {
    const page = new URL("bridge/action-bridge.html", this.#partners.addressOf("E01")).href;
    this.#leaving.portsLeadTo(page);
    const bridge = new ActionBridgeClient(page, DESK);
    try {
      await bridge.connect();
      if (isOver()) return []; // so that nothing leaves any more
      const { cards } = await bridge.request("execute", {
        name: "find_evidence",
        args: { joint: this.#question.joint, about: this.#question.name },
        requestId: "1",
        slyData: {},
      });
      // Only the references are used. Titles come from the cards the desk published.
      return (
        await Promise.all(cards.map(({ reference }) => this.#partners.card(reference.replace(/[[\]]/g, ""))))
      ).filter(Boolean);
    } finally {
      bridge.dispose();
    }
  }

  // --- What there is to see ---------------------------------------------------------------------

  /** The three questions, as they stand on the main page. */
  #showAsks() {
    const focused = document.activeElement?.dataset.answer;
    const { catalogue } = this.#count;
    const { nowQuestion, answers, levels, traits } = this.#question;
    fill(
      this.#parts.asks,
      traits.map((name) => {
        const { ask, answers: known } = catalogue.traits[name];
        const choices = name === "now" ? levels.map((level, i) => [level, answers[i]]) : Object.entries(known);
        return el(
          "div",
          { class: `question ${name}` },
          el("h3", { class: "t-label", id: `ask-${name}` }, name === "now" ? nowQuestion : ask),
          el(
            "div",
            { class: "switch", role: "group", "aria-labelledby": `ask-${name}` },
            choices.map(([value, label]) =>
              el(
                "button",
                {
                  type: "button",
                  "aria-pressed": String(this.#about[name] === value),
                  dataset: { answer: `${name} ${value}` },
                  onClick: () => this.#tap(name, value),
                },
                label,
              ),
            ),
          ),
        );
      }),
    );
    if (focused) this.#button(focused)?.focus({ preventScroll: true });
  }

  #showFigure() {
    const answer = this.#count.answer(GOAL, this.#about),
      { number: figure, of, did, from } = sayAnswer(this.#question, answer);
    const whose = answer.chosen === "everyone" ? `${of} overall` : of; // or the first figure seems to be about people like the reader
    fill(
      this.#parts.figure,
      el("b", { class: "t-number fact" }, figure),
      el("p", { class: "t-label" }, `${whose} ${did}.`),
      el("p", {}, from),
    );
    this.#news = `${figure} ${whose} ${did}.`;
  }

  #showList() {
    const { ask, list, again, status, aloud } = this.#parts;
    const sites = this.#leaving.since(this.#since);
    // The button only looks switched off while the desk is asked. If it were, it would lose the focus.
    if (this.#asked?.state === "asking") ask.setAttribute("aria-disabled", "true");
    else ask.removeAttribute("aria-disabled");
    again.hidden = this.#since === Infinity;
    list.parentElement.classList.toggle("sent", sites.length > 0);
    fill(
      list,
      sites.length === 0 ? el("li", { class: "t-title" }, "Nothing.") : sites.map((site) => this.#sayOne(site)),
    );
    const words = this.#sayAll(sites);
    for (const [part, text] of [
      [status, words],
      [aloud, `${this.#news} ${words}`.trim()],
    ])
      if (part.textContent !== text) part.textContent = text; // every single file calls this
  }

  /** What stands above the list. It has to fit whatever is in there. */
  #sayAll(sites) {
    if (this.#asked?.state === "asking") return "Asking the evidence desk.";
    if (this.#asked?.state === "failed") return "The evidence desk can't be reached right now. Try again in a minute.";
    const [toDesk, elsewhere] = [true, false].map(
      (want) => sites.filter((site) => this.#isDesk(site) === want).flatMap(({ words }) => words).length,
    );
    if (elsewhere > 0) return "Below stands what has left this page since your first tap, word for word.";
    if (toDesk === 1)
      return "One message has left this page. It says what you want to do again. None of your answers is in it.";
    if (toDesk > 1)
      return `${number(toDesk)} messages have left this page. Each says what you want to do again. None of your answers is in them.`;
    if (this.#taps === 0)
      return "Tap your answers. The figure changes, and below stands everything that leaves this page.";
    const isOne = this.#taps === 1,
      taps = isOne ? "One tap" : `${number(this.#taps)} taps`;
    if (sites.length === 0) return `${taps}, and nothing has left this page. Now ask another website what helps.`;
    // The reader has gone on with another part of the page since then, or the desk did not answer.
    return `${taps}. Since ${isOne ? "then" : "the first one"}, this page has asked for the files below. None of your answers is in that. Now ask another website what helps.`;
  }

  #cameBack = (cards) => `Back came ${cards.length} cards. The first: `;

  #isDesk({ host }) {
    return host === new URL(this.#partners.addressOf("E01")).host;
  }

  /** One line of the list: a website, and every word it was sent. */
  #sayOne(site) {
    const { host, files, words } = site;
    const cards = this.#isDesk(site) ? (this.#asked?.cards ?? []) : [];
    return el(
      "li",
      {},
      el("p", { class: "t-sub" }, this.#isDesk(site) ? `To ${DESK}, another website at ${host}` : `To ${host}`),
      words.length > 0
        ? words.map((text) => el("p", {}, el("code", {}, breakable(text)), ` ${text.length} characters`))
        : files.map((file) => el("code", {}, file)),
      cards.length > 0 &&
        el("p", {}, this.#cameBack(cards), el("a", { href: this.#partners.addressOf(cards[0].ref) }, cards[0].title)),
    );
  }
}
