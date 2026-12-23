// The dark side of "Your own file": what was found in it, and what the visitor wants to count.

import { el, fill, list, number } from "../../../ui/dom.js";
import { answersAfter, areWhole, problemWith } from "./columns.js";

const NOTHING = "";

export class Choices {
  #place; #changed; #columns; #parts;
  #value; // { after, before, others }, columns or null, and { counted }, a set of answers

  /**
   * :param place: the element to build in
   * :param changed: called after every choice
   */
  constructor(place, changed) {
    this.#place = place; this.#changed = changed;
  }

  /** :param given: { after, before, others, counted } to start with, columns and answers */
  open(columns, given) {
    this.#columns = columns;
    this.#value = { after: given.after ?? null, before: given.before ?? null, others: [given.others?.[0] ?? null, given.others?.[1] ?? null], counted: new Set(given.counted ?? []) };
    if (this.#value.counted.size === 0) this.#countUpperHalf();
    this.#parts = { answers: el("div", { class: "answers" }), after: el("p", { class: "said" }), before: el("p", { class: "said" }), others: el("p", { class: "said" }) };
    fill(this.#place,
      this.#row("What did they say afterwards?", this.#select("after", "Afterwards", "Choose a column"), this.#parts.after),
      this.#row("Which answers count?", this.#parts.answers),
      this.#row("What did they say before?", this.#select("before", "Before", "Nobody asked"), this.#parts.before),
      this.#row("What else makes two people alike?",
        el("div", { class: "two" }, this.#select(0, "First thing that makes people alike", "Nothing else"), this.#select(1, "Second thing that makes people alike", "Nothing else")), this.#parts.others));
    this.#explain();
  }

  /** What to count, or null as long as something is missing. */
  get value() {
    const usable = (column) => (column && !problemWith(column) ? column : null);
    const after = usable(this.#value.after), before = usable(this.#value.before);
    if (!after) return null;
    const counted = answersAfter({ after, before }).map(({ text }) => text).filter((text) => this.#value.counted.has(text));
    if (counted.length === 0) return null;
    return { after, before, others: [...new Set(this.#value.others.filter(usable))].filter((column) => column !== after && column !== before), counted };
  }

  #row(question, ...controls) {
    return el("div", { class: "choice" }, el("h3", { class: "t-label" }, question), el("div", {}, controls));
  }

  #select(key, name, none) {
    const chosen = typeof key === "number" ? this.#value.others[key] : this.#value[key];
    const options = this.#columns.map((column, i) => el("option", { value: i, selected: column === chosen }, `${column.name} (${this.#about(column)})`));
    const pick = ({ target }) => {
      const column = target.value === NOTHING ? null : this.#columns[target.value];
      if (typeof key === "number") this.#value.others[key] = column;
      else this.#value[key] = column;
      if (key === "after") {
        this.#value.counted = new Set();
        this.#countUpperHalf();
      }
      this.#explain();
      this.#changed();
    };
    return el("span", { class: "select" }, el("select", { "aria-label": name, onchange: pick }, el("option", { value: NOTHING }, none), options));
  }

  #about({ kind, values }) {
    if (kind === "single") return values.length === 0 ? "empty" : "always the same";
    return `${number(values.length)} ${kind === "answers" ? "answers" : kind === "numbers" ? "different numbers" : "different values"}`;
  }

  /** A score has no answers to pick from. Whoever is in the upper half counts until the visitor says otherwise. */
  #countUpperHalf() {
    const { after } = this.#value;
    if (after?.kind !== "numbers") return;
    let passed = 0;
    const middle = after.values.find(({ people }) => (passed += people) >= after.people / 2);
    this.#countFrom(middle.text, "or more");
  }

  #countFrom(text, way) {
    const { values } = this.#value.after, at = values.findIndex((value) => value.text === text);
    this.#value.from = { text, way };
    this.#value.counted = new Set((way === "or more" ? values.slice(at) : values.slice(0, at + 1)).map((value) => value.text));
  }

  #explain() {
    const { after, before, others } = this.#value, { answers } = this.#parts;
    const problem = after && problemWith(after);
    tell(this.#parts.after, problem, after && !problem ? `${peopleIn(after)}${endsOf(answersAfter({ after, before }))}` : "");
    tell(this.#parts.before, before && problemWith(before), before ? sizesOf(before) : "");
    const wrong = others.find((column) => column && problemWith(column)), again = others.find((column) => column && (column === after || column === before));
    tell(this.#parts.others, wrong ? problemWith(wrong) : again && `"${again.name}" is already chosen above.`, others.filter(Boolean).map(sizesOf).filter(Boolean).join(" "));
    if (!after || problem) fill(answers, el("p", { class: "said" }, "First choose a column above."));
    else if (after.kind === "numbers") fill(answers, this.#threshold(after));
    else fill(answers, answersAfter({ after, before }).map(({ text, people }) => el("button", { type: "button", "aria-pressed": String(this.#value.counted.has(text)), onclick: ({ currentTarget }) => this.#toggle(currentTarget, text) }, text, " ", el("span", {}, number(people)))));
  }

  #toggle(button, text) {
    const { counted } = this.#value;
    if (!counted.delete(text)) counted.add(text);
    button.setAttribute("aria-pressed", String(counted.has(text)));
    this.#changed();
  }

  #threshold(after) {
    const { from } = this.#value;
    const value = el("select", { "aria-label": "Number" }, after.values.map(({ text }) => el("option", { selected: text === from.text }, text)));
    const way = el("select", { "aria-label": "Or more, or less" }, ["or more", "or less"].map((text) => el("option", { selected: text === from.way }, text)));
    for (const select of [value, way]) {
      select.addEventListener("change", () => {
        this.#countFrom(value.value, way.value);
        this.#changed();
      });
    }
    return el("div", { class: "two" }, el("span", { class: "select" }, value), el("span", { class: "select" }, way));
  }
}

/** A sentence that needs doing something about, or else one that is good to know. */
function tell(element, problem, known) {
  element.textContent = problem || known;
  element.classList.toggle("wrong", Boolean(problem));
}

function peopleIn({ people, blank, noAnswer }) {
  const words = noAnswer.length > 0 ? ` ${list(noAnswer.slice(0, 3).map((text) => `"${text}"`))} ${noAnswer.length > 1 ? "count" : "counts"} as no answer.` : "";
  return `${number(people)} answered${blank > 0 ? `, ${number(blank)} did not` : ""}.${words}`;
}

/** Where a scale begins and ends can't be seen in one file: perhaps nobody here has the best or the worst of it. */
function endsOf(values) {
  const texts = values.map(({ text }) => text);
  return areWhole(texts) ? ` The catalogue will have the numbers from ${texts[0]} to ${texts.at(-1)}. If the scale is longer, add the rest there.` : "";
}

/** A column of numbers is cut into groups, and the visitor should know where. */
const sizesOf = (column) => (column.kind === "numbers" ? `"${column.name}" is cut into groups: ${list(column.groups.map(({ name }) => name))}.` : "");
