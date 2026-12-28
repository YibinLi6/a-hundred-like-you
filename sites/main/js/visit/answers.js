// The counts of a visit: the people like the visitor for each question, and everybody. Which group is on stage is in
// here, too. The counting itself is in ../../count/.

import { sayFigure } from "../../count/say.js";
import { outOfHundred } from "../../kit/lib/answer.js";

// The bare figures of the sentences in shared/count/say.js, such as "12" or "fewer than 1", for
// somebody who writes in a language: "<1", "10.068".
const inHundred = ({ share }, language) => {
  const figure = sayFigure({ share }).replace(/ of 100$/, "");
  return (language ?? "en") === "en" ? figure : figure.replace("fewer than ", "<").replace("more than ", ">");
};
const howMany = ({ people }, language) => people.toLocaleString((language ?? "en") === "en" ? "en-GB" : language);

const namesOf = ({ leftOut }) => leftOut.map(({ name }) => name);

export class Answers {
  #finder;
  #count;
  #taps;
  #questions;
  #changed;
  #answers = new Map(); // question id > { answer, step, asked, group }
  #choices = new Map(); // question id > the group the visitor chose, kept over a new count
  #everyones = new Map(); // question id > the count of everybody's answers, without the visitor's own. leftOut names the regions that are not in it

  /**
   * :param finder: the Words of the visit, which know the language of the guide
   * :param count: returns the open Count, or null until there is one
   * :param taps: the Taps of taps.js
   * :param questions: id > the question
   * :param changed: called with "answer" when there is another answer on stage
   */
  constructor({ finder, count, taps, questions, changed }) {
    this.#finder = finder;
    this.#count = count;
    this.#taps = taps;
    this.#questions = questions;
    this.#changed = changed;
  }

  /** The visitor has told something else about themselves. */
  forget() {
    this.#answers.clear();
    this.#choices.clear();
  }

  // --- The people like the visitor ---------------------------------------------------

  /**
   * Counts the people like the visitor for one question. Returns the Answer of
   * shared/count, or { missing: [names] } while taps are open. The count for everyone
   * (group "everyone") needs no taps. As long as some are open there is nobody like the
   * visitor in it, whatever they said at another goal: they may have gone on to "My mum is
   * 82. Can she still climb stairs?" Without a group it shows the one the visitor chose
   * last, or "like_me". onRegion hears from each region as it answers. `again` asks the
   * regions once more that did not. Without it nobody waits for them a second time.
   */
  async answer(questionId, { onRegion, group = null, again = false } = {}) {
    const question = this.#questions.get(questionId);
    if (!question) throw new RangeError(`There is no question ${questionId}.`);
    const missing = this.#taps.toAsk([question]).map((ask) => ask.name);
    if (missing.length && group !== "everyone") return { missing };
    if (!this.#count()) throw new Error("The desks' tables are not open yet. Please wait a moment and try again.");
    await this.#count().table(questionId, { onRegion, again });
    const answer = this.#count().answer(questionId, missing.length ? {} : this.#taps.aboutMe(question));
    const choice = this.#choices.get(questionId),
      theirs = answer.steps[choice?.step];
    // A narrower group than ours stays while the same people are in it. When a region is missing, there are fewer, or none.
    const step =
      theirs && (choice.step <= answer.chosen || theirs.people === choice.people) ? choice.step : answer.chosen;
    const asked = group || choice?.group || "like_me";
    this.#answers.set(questionId, { answer, step, asked, group: step === "everyone" ? "everyone" : asked });
    this.#changed("answer");
    return answer;
  }

  /** Steps the group wider or narrower, or shows everyone. */
  choose(questionId, step) {
    const shown = this.#answers.get(questionId);
    if (!shown) throw new RangeError("Count this question first.");
    if (step === "everyone") Object.assign(shown, { group: "everyone", asked: "everyone" });
    else if (shown.answer.steps[step]) Object.assign(shown, { step, group: "like_me", asked: "like_me" });
    else throw new RangeError(`There is no step ${step}.`);
    this.#choices.set(questionId, {
      step: shown.step,
      group: shown.group,
      people: shown.answer.steps[shown.step]?.people,
    });
    this.#changed("answer");
  }

  /** The questions that were counted for the visitor. */
  counted() {
    return [...this.#answers.keys()].map((id) => this.#questions.get(id));
  }

  /**
   * What is on stage for a question, or null: { answer, step, group, asked, tooFew }. group is
   * "like_me" or "everyone". asked is the group somebody asked for. The two differ when the visitor
   * said nothing about themselves, or when too few people started out like them. The latter is
   * tooFew. An agent may only know what was asked for.
   */
  shown(questionId) {
    const shown = this.#answers.get(questionId);
    return shown
      ? { ...shown, tooFew: shown.asked === "like_me" && shown.step === "everyone" && shown.answer.steps.length > 0 }
      : null;
  }

  /**
   * What the headline of the group on stage leaves out: { partly?, rest, better?, same?, worse? }.
   * partly are those who came close, rest is everybody else. The last three compare each answer with
   * the same person's before the operation. Each is { people, of100 }. For the page only.
   */
  beyond(questionId) {
    const { answer, step } = this.#answers.get(questionId);
    const mine = answer.steps[step] ?? answer.everyone;
    const others = mine.others.map((some, i) => [i === mine.others.length - 1 ? "rest" : "partly", some]);
    return { ...Object.fromEntries(others), ...this.#changeIn(questionId, mine) };
  }

  // The count starts from the visitor's answers. With those of a wider group only, it is about that group.
  #changeIn(questionId, { match, people }) {
    const { steps, chosen, everyone } = this.#count().answer(questionId, match);
    if ((steps[chosen] ?? everyone).people !== people) return null;
    const change = this.#count().change(questionId, match);
    if (!change?.people) return null;
    const names = ["better", "same", "worse"];
    const hundred = outOfHundred(
      names.map((what) => change[what]),
      [0],
      [[1], [2]],
    );
    return Object.fromEntries(names.map((what, i) => [what, { people: change[what], of100: hundred[i] }]));
  }

  // --- Everybody -----------------------------------------------------------------------

  /** Counts everybody's answers to a question. What lacks a region has to do for now, and with `again` that region is asked once more. */
  async everyone(questionId, { again = false } = {}) {
    const known = this.#everyones.get(questionId) ?? null;
    if (known && !(again && known.leftOut.length)) return known;
    try {
      await this.#count().table(questionId, { again });
      const { everyone, regions } = this.#count().answer(questionId);
      if (!everyone.people) return known;
      const all = { ...everyone, leftOut: namesOf(regions) },
        shown = this.#answers.get(questionId);
      this.#everyones.set(questionId, all);
      // A region has come in since. All figures of a question on the page are about the same people, so the one on the stage is counted again.
      if (shown && String(namesOf(shown.answer.regions)) !== String(all.leftOut))
        await this.answer(questionId, { group: shown.asked });
      return all;
    } catch {
      return known; // the page says what it can without it
    }
  }

  /** The same for some questions, for the references [everyone:...]. Returns whether all could be counted. */
  async countEveryone(ids) {
    return (await Promise.all(ids.map((id) => this.everyone(id, { again: true })))).every(Boolean);
  }

  /** The names of the regions that are not in everybody's figures for some questions, as numbers() has them. */
  leftOutOf(ids) {
    const inAnswer = (id) => {
      const answer = this.#answers.get(id)?.answer;
      return answer?.everyone.people && namesOf(answer.regions);
    };
    return [...new Set(ids.flatMap((id) => inAnswer(id) || this.#everyones.get(id)?.leftOut || []))];
  }

  // --- For the guard ---------------------------------------------------------------------

  /**
   * The numbers behind the references, as the guide's language writes them. For the page only.
   *
   * :param figures: those of the chosen hospital
   * :param comparison: the Comparison of ../compare/comparison.js, once somebody has asked for one
   */
  numbers(figures, comparison) {
    const { language } = this.#finder;
    const numbers = {};
    const put = (ref, step) => {
      numbers[ref] = inHundred(step, language);
    };
    for (const [id, everyone] of this.#everyones) {
      put(`everyone:${id}`, everyone);
      everyone.others.forEach(({ of100 }, i, { length }) =>
        put(`everyone:${id}:${i === length - 1 ? "rest" : "partly"}`, { share: of100 / 100 }),
      );
    }
    for (const { ref, figure, usual } of figures) {
      if (figure) put(ref, { share: figure.of100 / 100 });
      if (usual)
        Object.assign(numbers, {
          [`${ref}:usual`]: inHundred({ share: usual.usual / 100 }, language),
          [`${ref}:low`]: String(usual.low),
          [`${ref}:high`]: String(usual.high),
        });
    }
    for (const [id, { answer, step }] of this.#answers) {
      if (!answer.everyone.people) continue; // no region could be reached
      const mine = answer.steps[step] ?? answer.everyone;
      put(`count:${id}`, mine);
      put(`everyone:${id}`, answer.everyone);
      numbers[`people:${id}`] = howMany(mine, language);
      for (const [what, { of100 }] of Object.entries(this.beyond(id))) put(`${what}:${id}`, { share: of100 / 100 });
    }
    for (const [ref, step] of comparison?.figures(this.#everyones) ?? []) put(ref, step);
    return numbers;
  }

  // --- Over a reload -----------------------------------------------------------------

  /** Only what they chose. The count itself is made again. */
  snapshot() {
    return [...this.#choices];
  }

  restore(choices = []) {
    this.#answers.clear();
    this.#choices = new Map(choices);
  }
}
