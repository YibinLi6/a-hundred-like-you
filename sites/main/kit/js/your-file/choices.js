// The dark side of "Your own file": what was found in it, and what the visitor wants to count.

import { el, fill, list, number } from "../../../ui/dom.js";
import { askInList, askWith, doubtAbout, peopleIn, tell } from "./asking.js";
import { catalogueFrom } from "./catalogue.js";
import { answersAfter, areWhole, columnsOf, isNoAnswer, isSameQuestion, meaningOf, problemWith } from "./columns.js";
import { doubtsIn } from "./doubts.js";

const NOTHING = "";
/** The places where a column can be chosen. */
const SLOTS = ["after", "before", "first", "second"];
/** An answer that so few of so many people have may well mean the same as another one. */
const RARE = 2,
  MANY = 50;

export class Choices {
  #place;
  #changed;
  #table;
  #columns;
  #parts;
  #value; // for each slot the name of a column or null, and `counted`, a set of answers
  #meanings; // what the visitor said about single words: a Map from a column's name to what meaningOf takes
  #order; // the answers afterwards from best to worst, once somebody has put them in order
  #next = null; // the same while somebody is about to

  /**
   * :param place: the element to build in
   * :param changed: called after every choice
   */
  constructor(place, changed) {
    this.#place = place;
    this.#changed = changed;
  }

  /**
   * :param table: what tableOf returns
   * :param pick: gets the columns and returns what to start with: { after, before, others, counted }, columns
   *   and answers
   */
  open(table, pick) {
    [this.#table, this.#meanings, this.#order, this.#next] = [table, new Map(), [], null];
    this.#columns = columnsOf(table);
    const { after, before, others = [], counted = [] } = pick(this.#columns);
    this.#value = {
      ...Object.fromEntries([after, before, ...others].map((column, i) => [SLOTS[i], column?.name ?? null])),
      counted: new Set(counted),
    };
    if (counted.length === 0) this.#countUpperHalf();
    this.#parts = Object.fromEntries(
      SLOTS.map((slot) => [slot, { said: el("p", { class: "said" }), asked: el("div"), shown: [] }]),
    );
    Object.assign(this.#parts, { answers: el("div", { class: "answers" }), order: el("div") });
    const parts = (slot) => [this.#parts[slot].said, this.#parts[slot].asked];
    fill(
      this.#place,
      this.#row(
        "What did they say afterwards?",
        this.#select("after", "Afterwards", "Choose a column"),
        parts("after"),
      ),
      this.#row("Which answers count?", this.#parts.answers, this.#parts.order),
      this.#row("What did they say before?", this.#select("before", "Before", "Nobody asked"), parts("before")),
      this.#row(
        "What else makes two people alike?",
        el(
          "div",
          { class: "two" },
          el("div", {}, this.#select("first", "First thing that makes people alike", "Nothing else"), parts("first")),
          el(
            "div",
            {},
            this.#select("second", "Second thing that makes people alike", "Nothing else"),
            parts("second"),
          ),
        ),
      ),
    );
    SLOTS.forEach((slot) => this.#ask(slot));
    this.#explain();
  }

  /** What to count: a catalogue with one question, or null as long as something is missing. */
  get catalogue() {
    const usable = (slot) => {
      const column = this.#column(slot);
      return column && !problemWith(column) ? column : null;
    };
    const after = usable("after"),
      before = usable("before");
    if (!after) return null;
    const counted = answersAfter({ after, before })
      .map(({ text }) => text)
      .filter((text) => this.#value.counted.has(text));
    if (counted.length === 0) return null;
    const others = [...new Set([usable("first"), usable("second")])].filter(
      (column) => column && column !== after && column !== before,
    );
    return catalogueFrom({ after, before, others, counted, order: this.#order });
  }

  get question() {
    return this.catalogue?.questions[0] ?? null;
  }

  /** How many of the page's questions about the chosen columns are still open. Without an answer, the figure may be wrong. */
  get questions() {
    return this.#chosen.flatMap((name) =>
      this.#doubtsAbout(name).filter(({ text }) => !this.#meanings.get(name)?.has(text)),
    ).length;
  }

  /** What the visitor said about words in the chosen columns, in the form that the kit reads with --words. */
  get words() {
    const answers = this.#chosen.map((name) => {
      const meant = this.#meanings.get(name) ?? new Map();
      return [
        name,
        Object.fromEntries(
          [...meant.keys()].map((text) => [text, meaningOf(text, meant)]).filter(([text, answer]) => text !== answer),
        ),
      ];
    });
    return { columns: {}, answers: Object.fromEntries(answers.filter(([, meant]) => Object.keys(meant).length > 0)) };
  }

  get #chosen() {
    return [...new Set(SLOTS.map((slot) => this.#value[slot]).filter(Boolean))];
  }

  #column(slot) {
    return this.#columns.find(({ name }) => name === this.#value[slot]) ?? null;
  }

  #row(question, ...controls) {
    return el("div", { class: "choice" }, el("h3", { class: "t-label" }, question), el("div", {}, controls));
  }

  #select(slot, name, none) {
    const options = this.#columns.map((column, i) =>
      el("option", { value: i, selected: column.name === this.#value[slot] }, `${column.name} (${sizeOf(column)})`),
    );
    const pick = ({ target }) => {
      this.#value[slot] = target.value === NOTHING ? null : this.#columns[target.value].name;
      if (slot === "after") {
        [this.#order, this.#next, this.#value.counted] = [[], null, new Set()];
        this.#countUpperHalf();
      }
      // The same words may be spelled in another way in the column that belongs to it.
      for (const each of ["after", "before"].includes(slot) ? ["after", "before"] : [slot]) this.#ask(each);
      this.#explain();
      this.#changed();
    };
    return el(
      "span",
      { class: "select" },
      el("select", { "aria-label": name, onchange: pick }, el("option", { value: NOTHING }, none), options),
    );
  }

  #doubtsAbout(name) {
    return doubtsIn(
      this.#columns.find((column) => column.name === name),
      this.#partnerOf(name),
    );
  }

  /** The column with the same question at the other time, or null. */
  #partnerOf(name) {
    const [after, before] = [this.#column("after"), this.#column("before")];
    if (!after || !isSameQuestion(after, before) || after.name === before.name) return null;
    return name === after.name ? before : name === before.name ? after : null;
  }

  /** Below a column: what looks like a slip or like no answer, and a list to say what any other word means. */
  #ask(slot) {
    const { asked } = this.#parts[slot],
      column = this.#column(slot),
      shown = (this.#parts[slot].shown = []);
    if (!column?.said) return fill(asked);
    const { name } = column,
      says = (text) => this.#meanings.get(name)?.get(text),
      mean = (text, answer) => this.#mean(name, text, answer);
    const ask = ({ node, show }) => {
      shown.push(show);
      return node;
    };
    const doubts = this.#doubtsAbout(name).map((doubt) => {
      const { question, yes, no } = doubtAbout(doubt),
        { text, meant } = doubt;
      return ask(
        askWith(
          question,
          [
            [yes, meant],
            [no, text],
          ],
          { given: () => says(text), give: (answer) => mean(text, answer) },
        ),
      );
    });
    const isList = column.said.length > 1 && (!column.areNumbers || column.kind === "answers"),
      rare = this.#rareIn(column);
    fill(
      asked,
      doubts,
      isList &&
        el(
          "details",
          { class: "together", open: rare.length > 0 },
          el("summary", {}, "Put answers together, or say which one means no answer"),
          rare.length > 0 &&
            el(
              "p",
              { class: "said" },
              `Hardly anybody has ${list(rare.map((text) => `"${text}"`))}. An answer of its own would show these people in the total. If it means the same as another one, say so here.`,
            ),
          el(
            "ul",
            {},
            column.said
              .filter(({ text }) => text !== "")
              .sort((one, other) => other.people - one.people)
              .map((value) => {
                const others = column.said
                  .filter(({ text }) => text !== value.text && !isNoAnswer(text))
                  .map(({ text }) => [`Same as ${text}`, text]);
                const given = () => says(value.text) ?? (isNoAnswer(value.text) ? "" : value.text);
                return ask(
                  askInList(value, [["As it is", value.text], ["No answer", ""], ...others], {
                    given,
                    give: (answer) => mean(value.text, answer),
                  }),
                );
              }),
          ),
        ),
    );
    shown.forEach((show) => show());
  }

  /** Words that hardly anybody has. In a scale that is no surprise if others gave the same answer at another time. */
  #rareIn(column) {
    if (column.areNumbers || column.people < MANY) return [];
    const doubted = this.#doubtsAbout(column.name).map(({ text }) => text),
      other = this.#partnerOf(column.name);
    return column.values
      .filter(
        ({ text, people }) =>
          people <= RARE &&
          !doubted.includes(text) &&
          !other?.values.some((value) => value.text === text && value.people > RARE),
      )
      .map(({ text }) => text);
  }

  #mean(name, text, answer) {
    this.#say(name, text, answer);
    // The same word in both columns of a question means the same, so nobody is asked twice.
    const { after, before } = this.#value,
      partner = this.#partnerOf(name);
    if (partner?.said?.some((value) => value.text === text) && !this.#meanings.get(partner.name)?.has(text))
      this.#say(partner.name, text, answer);
    this.#columns = columnsOf(this.#table, this.#meanings);
    if ([after, before].includes(name)) {
      const { from } = this.#value,
        { kind, values } = this.#column("after") ?? {};
      if (kind === "numbers" && values.some((value) => value.text === from?.text)) this.#countFrom(from.text, from.way);
      else this.#countUpperHalf();
      this.#next = null;
    }
    for (const slot of SLOTS) this.#parts[slot].shown.forEach((show) => show());
    this.#explain();
    this.#changed();
  }

  #say(name, text, answer) {
    const meant = this.#meanings.get(name) ?? new Map();
    // Two answers can't each be the same as the other one. What was said last counts.
    if (answer !== text && answer !== "" && meaningOf(answer, meant) === text) meant.set(answer, answer);
    this.#meanings.set(name, meant.set(text, answer));
  }

  /** A score has no answers to pick from. Whoever is in the upper half counts until the visitor says otherwise. */
  #countUpperHalf() {
    const after = this.#column("after");
    if (after?.kind !== "numbers") return;
    let passed = 0;
    const middle = after.values.find(({ people }) => (passed += people) >= after.people / 2);
    this.#countFrom(middle.text, "or more");
  }

  #countFrom(text, way) {
    const { values } = this.#column("after"),
      at = values.findIndex((value) => value.text === text);
    this.#value.from = { text, way };
    this.#value.counted = new Set(
      (way === "or more" ? values.slice(at) : values.slice(0, at + 1)).map((value) => value.text),
    );
  }

  #explain() {
    const [after, before, ...others] = SLOTS.map((slot) => this.#column(slot)),
      problem = after && problemWith(after);
    tell(
      this.#parts.after.said,
      problem,
      after && !problem ? `${peopleIn(after)}${endsOf(answersAfter({ after, before }))}` : "",
    );
    tell(
      this.#parts.before.said,
      before && problemWith(before),
      before ? `${peopleIn(before)} ${sizesOf(before)}` : "",
    );
    others.forEach((column, i) => {
      const isTwice = column && (column === after || column === before || column === others[1 - i]);
      tell(
        this.#parts[SLOTS[2 + i]].said,
        column && (problemWith(column) || (isTwice && `"${column.name}" is already chosen above.`)),
        column ? `${peopleIn(column)} ${sizesOf(column)}` : "",
      );
    });
    for (const select of this.#place.querySelectorAll(".select > select:has(option[value])")) {
      this.#columns.forEach((column, i) => {
        const option = select.querySelector(`option[value="${i}"]`);
        if (option) option.textContent = `${column.name} (${sizeOf(column)})`;
      });
    }
    this.#showAnswers();
  }

  #showAnswers() {
    const after = this.#column("after"),
      before = this.#column("before"),
      { answers, order } = this.#parts;
    fill(order);
    if (!after || problemWith(after)) return fill(answers, el("p", { class: "said" }, "First choose a column above."));
    if (after.kind === "numbers") return fill(answers, this.#threshold(after));
    const values = answersAfter({ after, before, order: this.#order });
    if (this.#next) return this.#showOrdering(values);
    fill(
      answers,
      values.map(({ text, people }) =>
        el(
          "button",
          {
            type: "button",
            "aria-pressed": String(this.#value.counted.has(text)),
            onclick: ({ currentTarget }) => this.#toggle(currentTarget, text),
          },
          text,
          " ",
          el("span", {}, number(people)),
        ),
      ),
    );
    if (values.length < 3 || values.every(({ text }) => /^\d/.test(text))) return; // whoever numbered them has put them in order
    fill(
      order,
      el(
        "p",
        { class: "said" },
        this.#order.length > 0
          ? "From best to worst. By this order, the kit notices when a hospital has them swapped."
          : "Do they stand from best to worst here? By their order, the kit notices when a hospital has best and worst swapped.",
      ),
      el(
        "button",
        { class: "words", type: "button", onclick: () => this.#startOrdering() },
        this.#order.length > 0 ? "Put them in another order" : "Put them in order",
      ),
    );
  }

  #startOrdering() {
    this.#next = [];
    this.#showAnswers();
    this.#parts.answers.querySelector("button").focus();
  }

  /** Whoever presses the answers one after the other, the best first, has put them in order. */
  #showOrdering(values) {
    const { answers, order } = this.#parts,
      left = values.filter(({ text }) => !this.#next.includes(text));
    const press = (text) => {
      this.#next.push(text);
      if (left.length > 2) {
        this.#showAnswers();
        return answers.querySelector("button:not([disabled])").focus();
      }
      this.#order = [...this.#next, ...left.map((value) => value.text).filter((other) => other !== text)];
      this.#next = null;
      this.#showAnswers();
      order.querySelector("button").focus();
      this.#changed();
    };
    const done = this.#next.map((text, i) => el("button", { type: "button", disabled: true }, `${i + 1}. ${text}`));
    fill(
      answers,
      done,
      left.map(({ text }) => el("button", { type: "button", onclick: () => press(text) }, text)),
    );
    fill(
      order,
      el(
        "p",
        { class: "said", role: "status" },
        this.#next.length === 0
          ? "Press the best answer first, then the next best, and so on."
          : "And the best of those that are left?",
      ),
    );
  }

  #toggle(button, text) {
    const { counted } = this.#value;
    if (!counted.delete(text)) counted.add(text);
    button.setAttribute("aria-pressed", String(counted.has(text)));
    this.#changed();
  }

  #threshold(after) {
    const { from } = this.#value;
    const value = el(
      "select",
      { "aria-label": "Number" },
      after.values.map(({ text }) => el("option", { selected: text === from.text }, text)),
    );
    const way = el(
      "select",
      { "aria-label": "Or more, or less" },
      ["or more", "or less"].map((text) => el("option", { selected: text === from.way }, text)),
    );
    for (const select of [value, way]) {
      select.addEventListener("change", () => {
        this.#countFrom(value.value, way.value);
        this.#changed();
      });
    }
    return el("div", { class: "two" }, el("span", { class: "select" }, value), el("span", { class: "select" }, way));
  }
}

function sizeOf({ kind, values }) {
  if (kind === "single") return values.length === 0 ? "empty" : "always the same";
  return `${number(values.length)} ${kind === "answers" ? "answers" : kind === "numbers" ? "different numbers" : "different values"}`;
}

/** Where a scale begins and ends can't be seen in one file: perhaps nobody here has the best or the worst of it. */
function endsOf(values) {
  const texts = values.map(({ text }) => text);
  return areWhole(texts)
    ? ` The catalogue will have the numbers from ${texts[0]} to ${texts.at(-1)}. If the scale is longer, add the rest there.`
    : "";
}

/** A column of numbers is cut into groups, and the visitor should know where. */
const sizesOf = (column) =>
  column.kind === "numbers"
    ? `"${column.name}" is cut into groups: ${list(column.groups.map(({ name }) => name))}.`
    : "";
