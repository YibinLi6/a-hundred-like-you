// What the visitor tapped about themselves, for the count that runs in this page. It never leaves the page, and
// ../visit.js hands none of it to an agent.

// The order of asking. Matching follows the catalogue instead.
const ASKING_ORDER = ["disability", "conditions", "sex", "long", "anxious"];

const WHY = {
  now: "People who started out like you are the fairest comparison.",
  disability: "People with a disability had different results from people without one.",
  conditions: "Other health conditions make a difference to the result. We only need to know how many.",
  sex: "Women and men had different results for this.",
  long: "How long a joint has been a problem makes a difference to the result.",
  anxious: "How people felt before the operation went along with how they did after it.",
};
const STAYS = "Your answers about yourself never leave this page.";

export class Taps {
  #traits;
  #questions;
  #changed;
  #taps = new Map(); // a name such as "sex" or "now:knee-kneel" > the value, or null when it was skipped

  /**
   * :param traits: those of catalogue.json
   * :param questions: id > the question
   * :param changed: called with "taps" after each tap
   */
  constructor({ traits, questions, changed }) {
    this.#traits = traits;
    this.#questions = questions;
    this.#changed = changed;
  }

  get size() {
    return this.#taps.size;
  }

  /**
   * The taps still open for some questions, in asking order:
   * [{ name, ask, answers: [{ value, label }], list?, note?, why }].
   */
  toAsk(questions) {
    const now = questions
      .filter(({ traits }) => traits.includes("now"))
      .map((question) => ({
        name: `now:${question.id}`,
        ask: question.nowQuestion,
        answers: question.answers.map((label, level) => ({ value: question.levels[level], label })),
        why: `${WHY.now} ${STAYS}`,
      }));
    const others = ASKING_ORDER.filter((trait) => questions.some(({ traits }) => traits.includes(trait))).map(
      (trait) => {
        const { ask, answers, list, note, bins } = this.#traits[trait];
        const values = bins.filter((bin) => bin !== "?" && Object.hasOwn(answers, bin));
        return {
          name: trait,
          ask,
          answers: values.map((value) => ({ value, label: answers[value] })),
          ...(list ? { list: [...list] } : {}),
          ...(note ? { note } : {}),
          why: `${WHY[trait]} ${STAYS}`,
        };
      },
    );
    return [...now, ...others].filter(({ name }) => !this.#taps.has(name));
  }

  // What can be tapped under a name, or null when there is no such name.
  #valuesOf(name) {
    const [trait, questionId] = String(name).split(":");
    if (trait === "now") {
      const question = this.#questions.get(questionId);
      return question?.nowQuestion ? question.levels : null;
    }
    const known = Object.hasOwn(this.#traits, trait) ? this.#traits[trait] : null;
    return known?.answers ? known.bins.filter((bin) => bin !== "?") : null;
  }

  tap(name, value) {
    const values = this.#valuesOf(name);
    if (!values) throw new RangeError(`There is nothing to tap called ${name}.`);
    if (!values.includes(value)) throw new RangeError(`${value} is not an answer to ${name}.`);
    this.#taps.set(name, value);
    this.#changed("taps");
  }

  /** Skips a question about the visitor. It is then left out of the match. */
  skip(name) {
    if (!this.#valuesOf(name)) throw new RangeError(`There is nothing to skip called ${name}.`);
    this.#taps.set(name, null);
    this.#changed("taps");
  }

  /** Opens a tap again, so that the visitor can change it. */
  untap(name) {
    this.#taps.delete(name);
    this.#changed("taps");
  }

  /** A value, null when skipped, undefined when still open. */
  get(name) {
    return this.#taps.get(name);
  }

  /** The visitor's own answers for one question. What they skipped is not in them. */
  aboutMe({ id, traits }) {
    const me = {};
    for (const trait of traits) {
      const value = this.#taps.get(trait === "now" ? `now:${id}` : trait);
      if (value !== undefined && value !== null) me[trait] = value;
    }
    return me;
  }

  snapshot() {
    return [...this.#taps];
  }

  restore(taps = []) {
    this.#taps = new Map(taps.filter(([name, value]) => value === null || this.#valuesOf(name)?.includes(value)));
  }
}
