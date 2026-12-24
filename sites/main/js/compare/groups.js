// Whom a figure can be counted again for. The tables of a question hold a few facts about everybody in them, such as how
// it was before the operation and whether it was a woman. So all these groups are counted here in the browser, and
// nobody is asked for anything. Only the ages come from a file of their own: see Count.ages().
//
// A reference names a group by who is in it, and not by a row on the screen. So a message still says the same when it is
// read again later:
//
//   [everyone:knee-kneel:woman]   all women
//   [count:knee-kneel:woman]      the women who were like the visitor otherwise
//   [everyone:knee-kneel:woman:80-or-over]   all women of that age, once somebody has asked about them
//
// No figure is ever about fewer than 100 people.

import { ENOUGH_PEOPLE, ofHundred } from "../../kit/lib/answer.js";
import { AGES } from "../../count/ages.js";
import { CLOSE } from "../../count/sentences.js";

/** What a question can be counted by: the traits of the catalogue and the age. Each value has its name in a reference, in the order in which they are told. */
export const GROUPS = {
  now: { 0: "before-0", 1: "before-1", 2: "before-2", 3: "before-3", 4: "before-4" },
  disability: { yes: "disability", no: "no-disability" },
  conditions: { 0: "illnesses-0", 1: "illnesses-1", "2+": "illnesses-2" },
  sex: { woman: "woman", man: "man" },
  long: { no: "not-long", yes: "long" },
  anxious: { no: "not-anxious", yes: "anxious" },
  age: Object.fromEntries(AGES.map(({ id }) => [id, id.replaceAll(" ", "-")])),
};
export const AGE = "age";
/** The comparison that no fact stands for: why the figure of people like the visitor is another one than everyone's. */
export const WHY = "why";
/** The facts that some words can ask for, in the order in which the page offers them. */
export const FACTS = Object.keys(GROUPS);

export const inHundred = ({ share }) => ofHundred(share);
export const isClose = (one, other) => Math.abs(inHundred(one) - inHundred(other)) <= CLOSE;

const isEnough = (step) => step?.people >= ENOUGH_PEOPLE;
/** Several things that people have in common, always in the same order. */
const inOrder = (match) => Object.fromEntries(FACTS.filter((fact) => match[fact]).map((fact) => [fact, match[fact]]));

export class Groups {
  #visit;
  #ages = new Map(); // "knee-kneel {}" > how it went at each age for the people of a step
  #named = new Map(); // "knee-kneel woman:80-or-over" > { sex: "woman", age: "80 or over" }, for groups that somebody asked about
  #figures = new WeakMap(); // a count > the figures of all its groups, as long as they are about the same step

  constructor(visit) {
    this.#visit = visit;
  }

  /** The people who have all of `match` in common, as a step of an answer, or null when they are fewer than 100. */
  #with(question, match) {
    const { everyone, steps } = this.#visit.count.answer(question.id, match), facts = Object.keys(match).length;
    const step = facts ? steps.find(({ traits }) => traits.length === facts) : everyone;
    return isEnough(step) ? step : null;
  }

  #at(question, match, age) {
    const group = this.#ages.get(keyOf(question, match))?.find(({ id }) => id === age);
    return isEnough(group) ? group : null;
  }

  /** The people who have several things in common, an age among them or not, or null when they are fewer than 100. */
  whole(question, match) {
    const { [AGE]: age, ...told } = inOrder(match);
    return age ? this.#at(question, told, age) : this.#with(question, told);
  }

  /** What such a group is called in a reference: "woman:80-or-over". Its figure is among figures() from now on. */
  name(question, match) {
    const named = inOrder(match), name = Object.entries(named).map(([fact, value]) => GROUPS[fact][value]).join(":");
    this.#named.set(`${question.id} ${name}`, named);
    return name;
  }

  /**
   * Whether a figure can be counted by a fact. "why" goes for every question. The file with the ages has all regions in
   * it. So while one of them is left out of the figure on the page, there are none: they would be about other people.
   */
  canCount(question, fact) {
    return fact === AGE ? this.#visit.leftOutOf([question.id]).length === 0 : !(fact in GROUPS) || question.traits.includes(fact);
  }

  /** Fetches how it went at each age, for everybody and for the people of a step. Returns whether that file is here. */
  async learnAges(question, mine) {
    const known = await Promise.all([{}, mine?.match ?? {}].map(async (match) => {
      const key = keyOf(question, match);
      const told = this.#ages.has(key) || await this.#visit.count.ages(question.id, match).catch(() => null);
      if (told?.ages) this.#ages.set(key, told.ages);
      return Boolean(told);
    }));
    return known.every(Boolean);
  }

  /** Everybody who said this about themselves. */
  everybody(question, fact, value) {
    return fact === AGE ? this.#at(question, {}, value) : this.#with(question, { [fact]: value });
  }

  /**
   * The groups of a fact that a sentence names: the one that somebody asked about, or else the first, and the farthest from
   * it. It names only those that have a figure: hardly anybody had no pain in the knee before the operation.
   */
  ends(question, fact, value = null) {
    const told = Object.keys(GROUPS[fact]).filter((one) => this.everybody(question, fact, one));
    const one = told.includes(value) ? value : told[0], last = told.at(-1);
    return told.length < 2 ? told : [one, one === last ? told[0] : last];
  }

  /** Those of them who were like the people of a step otherwise. */
  otherwise(question, { match }, fact, value) {
    return fact === AGE ? this.#at(question, match, value) : this.#with(question, { ...match, [fact]: value });
  }

  /**
   * The figures behind the references to groups: [["everyone:knee-kneel:woman", step], …].
   *
   * :param count: the count that they belong to. A new one brings new figures
   * :param mine: the step of the people like the visitor, or null
   */
  figures(question, count, mine = null) {
    const kept = this.#figures.get(count), learnt = this.#ages.size + this.#named.size;
    if (kept?.mine === mine && kept.learnt === learnt) return kept.all;
    const named = [...this.#named].map(([key, match]) => [...key.split(" "), match]).filter(([id]) => id === question.id);
    const all = FACTS.filter((fact) => this.canCount(question, fact)).flatMap((fact) => Object.entries(GROUPS[fact]).flatMap(([value, name]) => [
      [`everyone:${question.id}:${name}`, this.everybody(question, fact, value)],
      [`count:${question.id}:${name}`, mine && this.otherwise(question, mine, fact, value)],
    ])).concat(named.map(([, name, match]) => [`everyone:${question.id}:${name}`, this.whole(question, match)])).filter(([, step]) => step);
    this.#figures.set(count, { mine, learnt, all });
    return all;
  }

  /**
   * What the people of a step have in common, one thing at a time: [{ fact, value, step }], where step is everybody who
   * has just that in common with them.
   */
  oneByOne(question, { match }) {
    return question.traits.filter((fact) => fact in match).map((fact) => ({ fact, value: match[fact], step: this.everybody(question, fact, match[fact]) })).filter(({ step }) => step);
  }

  /**
   * How the figure of the people like the visitor lies next to everyone's, and what goes with that most.
   *
   * :param answer: what Visit.shown returned for the question
   * :return: { kind, first, second }. first and second are of oneByOne(), and null where there is nothing to name:
   *   "one"       the question has no facts, so there is one figure for everybody
   *   "untold"    the visitor has told nothing about themselves
   *   "few"       too few people are like them. first is what differs most among the things they told
   *   "same"      the figure is much the same as everyone's, and so is each fact alone
   *   "mixed"     it is much the same, but not for each fact alone: first and second are those that differ most, either way
   *   "alone"     they told one thing, so first is all there is
   *   "both"      two facts differ equally much, and nothing differs more
   *   "against"   first differs most in the direction of their figure, and second even more in the other one
   *   "largest"   first is the largest difference
   */
  explain(question, { answer, step, tooFew }) {
    const { everyone } = answer, mine = answer.steps[step];
    const all = inHundred(everyone), apart = (one) => inHundred(one.step) - all;
    const found = (kind, first = null, second = null) => ({ kind, first, second });
    if (!question.traits.length) return found("one");
    const largestOf = (facts, way) => facts.reduce((most, one) => (way(one) > way(most ?? one) ? one : most ?? one), null);
    const isAway = (one) => one && Math.abs(apart(one)) > CLOSE;
    if (!mine) {
      const told = Object.fromEntries(Object.entries(answer.about).filter(([fact, value]) => question.traits.includes(fact) && value !== "?"));
      if (!Object.keys(told).length || !tooFew) return found("untold");
      const first = largestOf(this.oneByOne(question, { match: told }), (one) => Math.abs(apart(one)));
      return found("few", isAway(first) ? first : null);
    }
    const facts = this.oneByOne(question, mine), total = inHundred(mine) - all, up = Math.sign(total);
    const highest = largestOf(facts, apart), lowest = largestOf(facts, (one) => -apart(one));
    if (Math.abs(total) <= CLOSE) {
      const [first, second] = [lowest, highest].filter(isAway);
      return first ? found("mixed", first, second === first ? null : second ?? null) : found("same");
    }
    const [first, other] = up > 0 ? [highest, lowest] : [lowest, highest];
    if (facts.length < 2) return found("alone", first);
    if (Math.abs(apart(other)) > Math.abs(apart(first))) return found("against", first, other);
    const second = facts.find((one) => one !== first && apart(one) === apart(first));
    return second ? found("both", first, second) : found("largest", first);
  }

  /**
   * The rows of a comparison, for the page alone: [{ match, step, isEveryone, isTheirs }]. A step is null when fewer than 100
   * people have all of `match` in common.
   *
   * :param by: "why" for everyone, then each single thing that people have in common with the visitor, one step after the
   *   other towards the people like them. Or a fact, but not the age: a row for each of its values
   * :param match: somebody who has several things in common, instead of `by`
   * :param ofAll: whether the rows of a fact are of everybody, and not only of the people who were like the visitor otherwise
   * :param shown: what Visit.shown returned. While it shows everyone, they are of everybody, too
   */
  rows(question, { by, match = null, ofAll = false }, { answer, step, group }) {
    const { everyone } = answer, mine = answer.steps[step] ?? null;
    const first = { match: {}, step: everyone, isEveryone: true }, last = mine ? [{ match: mine.match, step: mine, isTheirs: true }] : [];
    const each = (facts) => facts.map(([fact, value]) => ({ match: { [fact]: value }, step: this.whole(question, { [fact]: value }) }));
    if (match) {
      const isMine = mine && keyOf(question, match) === keyOf(question, mine.match);
      return [first, ...each(Object.entries(inOrder(match))), ...(isMine ? [] : [{ match, step: this.whole(question, match) }]), ...last];
    }
    if (by === WHY) {
      const way = mine ? Math.sign(mine.share - everyone.share) : 0, steps = mine ? each(Object.entries(inOrder(mine.match))).filter((one) => one.step) : [];
      return [first, ...(steps.length > 1 ? steps.sort((a, b) => way * (a.step.share - b.step.share)) : []), ...last];
    }
    const { [by]: _, ...others } = (group === "everyone" || ofAll ? null : mine?.match) ?? {};
    return Object.keys(GROUPS[by]).map((value) => {
      const all = { ...others, [by]: value };
      return { match: all, step: this.#with(question, all), isTheirs: Boolean(mine) && keyOf(question, all) === keyOf(question, mine.match) };
    });
  }
}

const keyOf = ({ id }, match) => `${id} ${JSON.stringify(inOrder(match))}`;
