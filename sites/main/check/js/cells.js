// Gives every cell of a question's table a place in the picture, and says in plain words who the
// people in it are.
//
// A table is one long row of numbers. To show it, the answers before the operation become blocks of
// columns. Inside a block each column is an answer after it, and each row is a group of people who
// have something in common. So the five squares of one row in one block are people who started out
// alike, and the answer the main page gives is the share of them that did well.

import { describeGroup } from "../../count/groups.js";
import { list, number } from "../../ui/dom.js";

const LATER = "about six months after the operation";
const NO_ANSWER = {
  disability: "did not say whether they have a disability",
  anxious: "did not say how they felt",
  sex: "are not recorded as women or men",
  long: "did not say how long they had had the problem",
};
const ONE = { women: "woman", men: "man", people: "person" };

export class Cells {
  #catalogue;
  #at = [];

  /**
   * :param question: the question and its layout, from Published.question
   * :param decks: 1 for a wide screen, 2 to put the second half of the blocks under the first
   */
  constructor(catalogue, { question, layout }, decks = 1) {
    this.#catalogue = catalogue;
    this.question = question;
    this.layout = layout;
    const names = layout.traits.map(({ name }) => name);
    this.block = names.includes("now") ? "now" : names.at(-1);
    this.blocks = layout.traits.find(({ name }) => name === this.block)?.bins ?? [""];
    this.levels = layout.levels.length;
    this.decks = Math.min(decks, this.blocks.length);
    this.perDeck = Math.ceil(this.blocks.length / this.decks);
    this.columns = this.perDeck * this.levels;
    this.groups = layout.size / this.levels / this.blocks.length;
    this.rows = this.groups * this.decks;
    for (let cell = 0; cell < layout.size; cell += 1) {
      const { column, row } = this.place(cell);
      this.#at[row * this.columns + column] = cell;
    }
  }

  /** Which bin of each trait a cell stands for, and which answer afterwards. */
  read(cell) {
    const bins = {};
    let rest = Math.floor(cell / this.levels);
    for (const { name, bins: all } of [...this.layout.traits].reverse()) {
      bins[name] = all[rest % all.length];
      rest = Math.floor(rest / all.length);
    }
    return { bins, level: cell % this.levels };
  }

  place(cell) {
    const { bins, level } = this.read(cell);
    const block = Math.max(0, this.blocks.indexOf(bins[this.block]));
    let group = 0;
    for (const { name, bins: all } of this.layout.traits) {
      if (name !== this.block) group = group * all.length + all.indexOf(bins[name]);
    }
    return {
      column: (block % this.perDeck) * this.levels + level,
      row: Math.floor(block / this.perDeck) * this.groups + group,
    };
  }

  /** The cell at a place, or undefined where there is none. */
  at(column, row) {
    return column < 0 || column >= this.columns ? undefined : this.#at[row * this.columns + column];
  }

  /** Whether the answer afterwards is one that counts as "could do it". */
  counts(cell) {
    return this.layout.counted.includes(cell % this.levels);
  }

  /** The cells of everyone who started out like the people in this one, this one included. */
  alike(cell) {
    const first = cell - (cell % this.levels);
    return Array.from({ length: this.levels }, (_, level) => first + level);
  }

  /** What stands above each block: { text, column, span, row }. A lone block names its columns. */
  get heads() {
    if (this.blocks.length === 1)
      return this.question.answers.map((text, level) => ({ text, column: level, span: 1, row: 0 }));
    return this.blocks.map((bin, i) => ({
      text: i === 0 && this.block === "now" ? `Before: ${this.#blockName(bin)}` : this.#blockName(bin),
      column: (i % this.perDeck) * this.levels,
      span: this.levels,
      row: Math.floor(i / this.perDeck) * this.groups,
    }));
  }

  #blockName(bin) {
    if (bin === "?") return "Not answered";
    if (this.block === "now") return this.question.answers[this.question.levels.indexOf(bin)];
    const name = this.#catalogue.traits[this.block].short[bin];
    return name.charAt(0).toUpperCase() + name.slice(1);
  }

  /**
   * Says who the people in a cell are: { who, story, kind }, as in "29 women with a disability",
   * "who could not kneel down and get up again before the operation, and could easily ... after it"
   * and "women with a disability".
   */
  tell(cell, count) {
    const {
      bins: { now, ...others },
      level,
    } = this.read(cell);
    const known = Object.fromEntries(Object.entries(others).filter(([, bin]) => bin !== "?"));
    const group = describeGroup(this.question, { match: known });
    const [people, before] = group.replace(/ before the operation$/, "").split(" who ");
    const silent = Object.entries(others)
      .filter(([, bin]) => bin === "?")
      .map(([name]) => NO_ANSWER[name]);
    const start = now === undefined ? [] : [now === "?" ? "did not answer this" : this.#could(now)];
    const earlier = [...silent, ...[before].filter(Boolean), ...start];
    const after =
      this.question.kind === "goal"
        ? this.#could(this.question.levels[level])
        : `answered "${this.question.answers[level]}"`;
    const story =
      earlier.length === 0
        ? `who ${after} ${LATER}.`
        : `who ${list(earlier)}${start.length + (before ? 1 : 0) > 0 ? " before the operation" : ""}, and ${after} ${start.length > 0 ? "after it" : LATER}.`;
    const noun = count === 1 ? people.replace(/^\w+/, (word) => ONE[word]) : people;
    return {
      who: `${count === 0 ? "No" : number(count)} ${noun}`,
      story: count === 1 ? story.replace(/\b(who|and) were\b/g, "$1 was") : story,
      kind: people,
    };
  }

  /** "could not kneel down and get up again": the shared wording, without the people around it. */
  #could(level) {
    return describeGroup(this.question, { match: { now: level } }).replace(
      /^people who (.*) before the operation$/,
      "$1",
    );
  }
}
