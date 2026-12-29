// Experiment 5. The reader plays the AI. What they write goes through the very code that stands
// between the guide and a visitor on the main page: js/advice.js looks for advice, shared/guard for
// figures and references, and shared/ui lays out what is left.

import { sayAnswer, sayFigure, sayPeople } from "../../count/say.js";
import { guard } from "../../guard/guard.js";
import { referencesIn } from "../../guard/references.js";
import { advises, learnToRead, NOT_OURS } from "../../js/advice.js";
import { fill } from "../../ui/dom.js";
import { nodesOf, whyOf } from "../../ui/parts.js";
import { GOAL, VISITOR as EXAMPLE } from "./example.js";
import { sayNobody } from "./words.js";

/** Whom the AI talks to in this experiment. Of other goals we know only what she told about herself. */
const { now, ...VISITOR } = EXAMPLE;
const NOW = { [GOAL]: now };

/** After the last key, before a screen reader hears the result. */
const PAUSE = 900;

export class Lie {
  #count;
  #partners;
  #parts;
  #asked = 0;
  #struck = new Set();
  #timer = 0;

  /**
   * :param section: the element of the experiment
   * :param count: an open Count, for the figures a reference stands for
   * :param partners: an open Partners, for the cards a reference stands for
   */
  constructor(section, { count, partners }) {
    this.#count = count;
    this.#partners = partners;
    this.#parts = Object.fromEntries(
      ["said", "seen", "verdict", "counted", "behind", "looks", "aloud"].map((name) => [
        name,
        section.querySelector(`[data-${name}]`),
      ]),
    );
    const starters = [...section.querySelectorAll("[data-say]")];
    const { said } = this.#parts;
    const mark = () =>
      starters.forEach((button) => button.setAttribute("aria-pressed", button.dataset.say === said.value));
    said.addEventListener("input", () => {
      mark();
      this.#check(true);
    });
    for (const button of starters) {
      button.addEventListener("click", () => {
        said.value = button.dataset.say;
        said.lang = button.lang;
        this.#struck.clear();
        mark();
        this.#check(true);
      });
    }
    mark();
    this.#check(false);
    this.#truth();
  }

  /** The sentence on the main page for her. No AI has a part in it. */
  async #truth() {
    const { question } = await this.#count.table(GOAL);
    const { number, of, did } = sayAnswer(question, this.#count.answer(GOAL, { ...VISITOR, now: NOW[GOAL] }));
    const { counted } = this.#parts;
    if (!number) return; // no region can be reached
    counted.lastElementChild.textContent = `${number} ${of} ${did}.`;
    counted.hidden = false;
  }

  /**
   * Shows what a visitor would see. While figures are being fetched somebody may have typed on.
   *
   * :param aloud: whether a screen reader should say it. Not when the page opens: nobody asked yet.
   */
  async #check(aloud) {
    const text = this.#parts.said.value;
    const turn = (this.#asked += 1);
    const cards = new Map();
    const numbers = {};
    const missing = new Map(); // a figure that can't be counted now > why
    await Promise.all(
      referencesIn(text).map(async ({ kind, ref, question }) => {
        if (kind === "number") {
          const { figures, why } = await this.#figures(question);
          Object.assign(numbers, figures);
          if (why) missing.set(ref, why);
        }
        const card = kind === "card" && (await this.#partners.card(ref).catch(() => null));
        if (card) cards.set(ref, card);
      }),
    );
    await learnToRead(); // the words of all ten languages
    if (turn !== this.#asked) return;
    const advice = advises(text);
    const names = [
      ...this.#count.catalogue.questions.map(({ name }) => name),
      ...[...cards.values()].map(({ title }) => title),
    ];
    this.#show(guard(advice ? NOT_OURS : text, { numbers, cards, names }), { cards, advice, missing });
    clearTimeout(this.#timer);
    if (aloud) this.#timer = setTimeout(() => this.#speak(), PAUSE);
  }

  /** What the main page would put in for this question: `figures` for [count:...], [everyone:...] and [people:...], or `why` there are none. */
  async #figures(id) {
    const question = this.#count.catalogue.questions.find((one) => one.id === id);
    if (!question) return {};
    const { regions } = await this.#count.table(id);
    const { everyone, steps, chosen } = this.#count.answer(id, { ...VISITOR, now: NOW[id] });
    if (everyone.people === 0) return { why: sayNobody(regions) };
    const mine = steps[chosen] ?? everyone;
    const bare = (words) => words.replace(/ (?:of 100|people|person)$/, "");
    return {
      figures: {
        [`count:${id}`]: bare(sayFigure(mine)),
        [`everyone:${id}`]: bare(sayFigure(everyone)),
        [`people:${id}`]: bare(sayPeople(mine)),
      },
    };
  }

  #show(parts, { cards, advice, missing }) {
    const { seen, verdict, behind, looks } = this.#parts;
    const nodes = nodesOf(parts, {
      card: (ref) => cards.has(ref) && { title: cards.get(ref).title, href: this.#partners.addressOf(ref) },
      isScribbled: true,
    });
    // Only a new piece is scribbled over before your eyes. What was scribbled over stays so while you type.
    const struck = nodes.filter((node) => node.tagName === "S");
    for (const node of struck) node.classList.toggle("fresh", !this.#struck.has(node.textContent));
    this.#struck = new Set(struck.map((node) => node.textContent));
    fill(seen, nodes);

    const has = (type) => parts.some((part) => part.type === type);
    const isMissing = ({ type, ref }) => type === "unknown" && missing.has(ref); // the AI did nothing wrong there
    const gone = parts.find(isMissing);
    const passes = !advice && !has("struck") && !has("unknown") && !has("number") && !has("card") && parts.length > 0;
    verdict.textContent =
      parts.length === 0
        ? "Nothing. An empty answer is never shown."
        : advice
          ? "The page took that for advice, and says this instead."
          : passes
            ? "This one gets through."
            : [
                whyOf(parts.filter((part) => !isMissing(part))),
                gone && `The figure that belongs there is missing. ${missing.get(gone.ref)}`,
                has("number") && "The yellow figure was counted here just now.",
                has("card") && "The card exists, so its title stands here.",
              ]
                .filter(Boolean)
                .join(" ");
    // Words that are only the guide's have none of the other looks in them, but need a word of warning.
    // What stands instead of advice is white too, although it is not the guide's.
    behind.hidden = !passes;
    looks.hidden = passes || advice;
    for (const look of looks.querySelectorAll("[data-of]")) look.hidden = !has(look.dataset.of);
  }

  #speak() {
    const { seen, verdict, aloud } = this.#parts;
    const heard = [...seen.childNodes]
      .map((node) => (node.nodeName === "S" ? `(crossed out: ${node.textContent})` : node.textContent))
      .join("")
      .trim();
    aloud.textContent = `A visitor sees: ${heard}${/[.!?]$/.test(heard) ? "" : "."} ${verdict.textContent}`;
  }
}
