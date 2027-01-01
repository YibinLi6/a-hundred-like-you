// The goals of a visit: what was heard, kept or dropped, and what the page takes in place of something that nobody was
// asked about. All of them are about one joint.
//
// A goal is { id, quote, question|null, closest, state: "heard"|"kept"|"dropped", by, from?, nearest?, other? }.
//   from     the goal that this one is the closest question to
//   nearest  the one of its closest questions that the visitor chose
//   other    its question about the other joint, while nobody was asked that about this one

import { sentencesOf } from "../../agents/caption.js";
import { fold } from "../../agents/quotes.js";
import { isInAWorry } from "../../agents/worries.js";
import { fromItsStart, toItsEnd } from "../proposal.js";

const MAX_GOALS = 6;

const list = (value) => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]);

// A picture that somebody tapped for one joint says nothing about the other when nobody was asked about it there.
const hasWords = ({ quote, question }) => Boolean(quote || question);

/**
 * What only compares something with what the page has just said is a remark, and no wish of its own: "Is that the same as
 * riding, though?" "Getting on a horse is a lot harder than that." In ten languages, without the marks above their letters.
 */
const REMARK = new RegExp(
  [
    "\\b(?:than|as) (?:that|this|those|these)$|^(?:(?:but|so|and|well) )?(?:is|isnt|are|arent)?(?: ?that| ?this| ?it|thats|its)(?: is| was|nt)?(?: not| never)?(?: really| quite| even)? (?:the same|different|something else|another thing|comparable|like(?! to))\\b",
    "\\bque (?:eso|esto)$|\\beso (?:no )?es (?:lo mismo|diferente|distinto|otra cosa|igual)\\b|\\bes (?:eso )?lo mismo que\\b",
    "\\bque (?:ca|cela)$|\\b[cn] ?est (?:pas )?(?:la meme chose|pareil|different|autre chose)\\b|\\bla meme chose que\\b",
    "\\bals (?:das|dies)$|\\b(?:ist )?das (?:ist )?(?:nicht |doch )?(?:dasselbe|das gleiche|das selbe|anders|etwas anderes|was anderes)\\b",
    "\\bdi (?:quello|questo|cio)$|\\be (?:quello )?la stessa cosa\\b|\\b(?:quello )?e (?:diverso|un altra cosa)\\b",
    "\\bdo que isso$|\\be a mesma coisa\\b|\\bisso e (?:diferente|outra coisa)\\b",
    "\\bniz to$|\\bto (?:nie )?(?:jest )?(?:to samo|cos innego|inne)\\b",
    "\\bdecat (?:asta|atat)$|\\be (?:acelasi lucru|la fel|altceva|diferit)\\b",
    "\\bbundan (?:cok )?daha\\b|\\b(?:bu )?ayni sey\\b|\\bbu (?:cok )?farkli\\b",
    "比(?:这|那|這)(?:个|個)?|(?:这|那|這)(?:个|個)?(?:和|跟|与|與).{1,12}(?:一样|一樣|相同|不同)|不一样|不一樣|是一回事",
  ].join("|"),
);

/** Whether a text only compares something with what the page has said. But "I want to dance better than this" is a wish. */
export const isARemark = (text, finder) => REMARK.test(fold(text).text) && finder.wordsFor("wish", text) === "";

// Up to the next comma or full stop: we cut "Montar a cavalo é muito" before "mais difícil do que isso".
function upToTheNextMark(quote, text) {
  const at = quote ? text.indexOf(quote) : -1;
  return at < 0 ? (quote ?? "") : quote + /^[^,;.:!?，。；：！？]*/u.exec(text.slice(at + quote.length))[0];
}

/** Whether a goal is only the closest question to something that nobody was asked about. In the visitor's own words, or tapped as a picture, it is one of theirs. */
export const standsIn = ({ from, quote }) => Boolean(from) && !quote;

export class Goals {
  #finder;
  #changed;
  #questions;
  #all = [];
  #next = 1;

  /** "knee", "hip", or null while nobody has said. */
  joint = null;

  /**
   * :param finder: the Words of ../../agents/words.js
   * :param changed: called with "goals" after everything that the visitor does to the list, and after add(). What is found for them
   *   comes in one go, so whoever calls take() says so when all of it is there
   */
  constructor({ finder, changed }) {
    this.#finder = finder;
    this.#changed = changed;
    this.#questions = finder.byId;
  }

  // --- The list ----------------------------------------------------------------------

  /** All of them, also those that wait for their joint. */
  get all() {
    return this.#all;
  }

  /** Those that the page shows, as copies. */
  get shown() {
    return this.#all.filter(hasWords).map((goal) => ({ ...goal, closest: [...goal.closest] }));
  }

  /** The questions of those that they said yes to. */
  get kept() {
    return this.#all.filter(({ state, question }) => state === "kept" && question).map(({ question }) => question);
  }

  /** Those of them that were not dropped. */
  get open() {
    return this.#all.filter((goal) => hasWords(goal) && goal.state !== "dropped");
  }

  /** The questions that they chose for the other joint and that nobody was asked for this one. */
  get onlyElsewhere() {
    return this.#all
      .filter(({ other, state }) => other && state !== "dropped")
      .map(({ other }) => this.#questions.get(other));
  }

  get hasKept() {
    return this.#all.some(({ state }) => state === "kept");
  }

  #at(id) {
    const goal = this.#all.find((item) => item.id === id);
    if (!goal) throw new RangeError(`There is no goal ${id}.`);
    return goal;
  }

  /** What an agent may know of them. */
  describe() {
    return this.open.map((goal) => ({
      id: goal.id,
      quote: goal.quote,
      question: goal.question,
      ...(goal.question ? {} : { never_asked: true, closest: goal.closest }),
      ...(standsIn(goal) && { only_closest_to: goal.from }),
      state: goal.state,
    }));
  }

  /** The goal that a card or a figure for some questions belongs to. One that was left out only when no other does. */
  goalFor(ids) {
    const isIts = ({ question }) => question && list(ids).includes(question);
    return this.open.find(isIts) ?? this.#all.find(isIts);
  }

  #put({ quote, question = null, closest = [], by, state = "heard", from = null }) {
    const goal = { id: `g${this.#next}`, quote, question, closest, state, by };
    if (from) goal.from = from;
    this.#next += 1;
    this.#all.push(goal);
    return goal;
  }

  // English only: elsewhere we don't know how a sentence goes on.
  #whole(quote, question, text) {
    const finder = this.#finder;
    if (!question || !finder.english) return quote;
    const { joint } = this.#questions.get(question);
    const isAnother = (words) =>
      finder.questionsIn(words, joint).ids.some((id) => id !== question) || finder.neverAsked(words, joint) !== null;
    return toItsEnd(quote, text, isAnother);
  }

  #isARemark(quote, text) {
    const sentence = sentencesOf(text).find((one) => quote && one.includes(quote)) ?? text;
    return isARemark(upToTheNextMark(quote, text), this.#finder) && this.#finder.wordsFor("wish", sentence) === "";
  }

  /** Puts one finding on the list. `text` is all that the visitor typed. Returns { goal }, or { why } it is not on it. */
  take({ quote: found, question = null, closest = [], by }, text) {
    if (isInAWorry(found, text)) return { why: "That is a worry, and nothing that they want." };
    const quote = this.#whole(fromItsStart(found, text), question, text);
    const { text: read } = fold(quote ?? "");
    const same = question
      ? this.#all.find((goal) => goal.question === question)
      : (this.#all.find((goal) => !goal.question && fold(goal.quote || "").text === read) ??
        (this.#isARemark(quote, text) ? this.open.findLast((goal) => !goal.question) : undefined));
    if (same?.state === "dropped") return { why: "The visitor dropped this one." };
    if (same) {
      same.quote ??= quote; // it was tapped first, now the visitor's own words are there too
      if (!question) same.closest = [...new Set([...same.closest, ...closest])].slice(0, 3);
      return { goal: same };
    }
    if (this.open.filter((goal) => !standsIn(goal)).length >= MAX_GOALS)
      return { why: `There are already ${MAX_GOALS} goals. That is enough for one page.` };
    return { goal: this.#put({ quote, question, closest: closest.slice(0, 3), by }) };
  }

  remove(goal) {
    this.#all = this.#all.filter((one) => one !== goal);
  }

  /** Forgets what was only heard in these words. What the visitor has said yes to stays. */
  forget(words) {
    const isFromThem = ({ quote }) => Boolean(quote) && words.includes(quote);
    this.#all = this.#all.filter((goal) => goal.by === "tap" || goal.state !== "heard" || !isFromThem(goal));
    for (const goal of this.#all) if (goal.by === "tap" && isFromThem(goal)) goal.quote = null; // they tapped it before, in no words of theirs
    this.#changed("goals");
  }

  /** Moves the goals to the same questions for another joint. */
  moveTo(joint) {
    this.joint = joint;
    const finder = this.#finder,
      move = (id) => finder.forJoint(id, joint);
    for (const goal of this.#all) {
      const words = goal.quote ?? "",
        before = goal.question ?? goal.other;
      // Socks are no question for a knee. For a hip they are one, and it is the visitor's own.
      goal.question = before
        ? move(before)
        : (finder.match(words, joint).goals.find(({ strong }) => strong)?.question ?? null);
      goal.closest = goal.question ? [] : goal.closest.map(move).filter(Boolean);
      if (goal.nearest) goal.nearest = move(goal.nearest);
      delete goal.other;
      // Kneeling was asked about knees only, socks about hips only. The question comes back with its joint.
      if (before && !goal.question)
        Object.assign(goal, { other: before, closest: finder.neverAsked(words, joint) || [] });
    }
    this.#all = this.#all.filter(
      (goal, i) => !goal.question || this.#all.findIndex((other) => other.question === goal.question) === i,
    );
    this.#all = this.#all.filter((goal) => goal.question || !standsIn(goal));
    for (const goal of this.#all) if (goal.question) this.takeOut(goal);
  }

  // --- What the visitor says to them ---------------------------------------------------

  keep(id) {
    this.#at(id).state = "kept";
    this.#changed("goals");
  }

  drop(id) {
    const goal = this.#at(id);
    goal.state = "dropped";
    this.takeOut(goal);
    this.#changed("goals");
  }

  /** They say yes to all that was heard. From then on the closest questions are among their goals. */
  agree() {
    for (const goal of this.open) goal.state = "kept";
    for (const wish of this.#wishes) if (this.closestFor(wish.id)) this.#putIn(wish);
    this.#changed("goals");
  }

  /**
   * The visitor taps a question. `from` is the goal nobody was asked about that this one
   * stands in for, `by` is "agent" when an agent did it for them. What an agent adds may be the closest
   * question to such a goal, too. It is always the question for the visitor's joint, which is known by now.
   */
  add(questionId, { from, by }) {
    const question = this.#finder.forJoint(questionId, this.joint);
    if (!question) throw new RangeError(`Nobody with a new ${this.joint} was asked about ${questionId}.`);
    const wish = this.#wishes.find(({ id }) =>
      from ? id === from : by === "agent" && this.closestFor(id) === question,
    );
    if (from && wish) wish.nearest = question;
    from ??= wish?.id ?? null;
    const known = this.#all.find((goal) => goal.question === question);
    if (known) known.state = "kept";
    if (known && !from && by === "tap") delete known.from;
    const goal = known || this.#put({ quote: null, question, by, state: "kept", from });
    this.#changed("goals");
    return { ...goal };
  }

  // --- What nobody was asked about ---------------------------------------------------

  // Their open goals that nobody was asked about.
  get #wishes() {
    return this.open.filter(({ question }) => !question);
  }

  #nearest({ closest, nearest }) {
    return (
      [nearest, ...closest].find(
        (id) =>
          this.#questions.has(id) && !this.#all.some(({ question, state }) => question === id && state === "dropped"),
      ) ?? null
    );
  }

  /**
   * The question that the page goes on with in place of a goal that nobody was asked about: the closest one, or the one
   * that they chose instead. Null as soon as one of their goals has a question of its own. Then that one leads on, and
   * the page takes nothing for them.
   */
  closestFor(id) {
    const wish = this.#wishes.find((one) => one.id === id);
    return wish && !this.open.some((goal) => goal.question && !standsIn(goal)) ? this.#nearest(wish) : null;
  }

  /** They choose another of the closest questions. It takes the place of the one before for every goal that had that one. */
  takeInstead(before, question) {
    const wishes = this.#wishes.filter(({ id }) => this.closestFor(id) === before),
      isIn = this.#all.some((goal) => goal.question === before);
    for (const wish of wishes) wish.nearest = question;
    for (const wish of wishes) this.takeOut(wish, before);
    if (isIn && wishes.length > 0) this.#putIn(wishes[0]);
    this.#changed("goals");
  }

  /** What they said that nobody was asked about, when a question among their goals is only the closest one to that. */
  standsFor(questionId) {
    const goal = this.open.find(({ question }) => question === questionId);
    return goal && standsIn(goal)
      ? this.#wishes
          .filter((wish) => wish.id === goal.from || this.#nearest(wish) === questionId)
          .map(({ quote }) => quote)
      : [];
  }

  // Two wishes can have the same closest question. It is counted once.
  #putIn(wish) {
    const question = this.#nearest(wish);
    if (!this.#all.some((goal) => goal.question === question))
      this.#put({ quote: null, question, by: "page", state: "kept", from: wish.id });
  }

  /** The closest questions leave with their wish, or only one of them does. What is the closest one to another wish, too, stays for that. */
  takeOut(wish, only = null) {
    for (const goal of this.#all.filter(
      (one) => standsIn(one) && one.from === wish.id && one.state !== "dropped" && (!only || one.question === only),
    )) {
      const other = this.#wishes.find((one) => one !== wish && this.#nearest(one) === goal.question);
      if (other) goal.from = other.id;
      else this.remove(goal);
    }
  }

  // --- Over a reload -----------------------------------------------------------------

  /** Also those that wait for their joint. */
  snapshot() {
    return this.#all.map((goal) => ({ ...goal }));
  }

  restore(goals = [], joint = null) {
    this.joint = joint;
    this.#all = goals
      .filter((goal) => !goal.question || this.#questions.has(goal.question))
      .map((goal) => ({ ...goal, closest: [...goal.closest] }));
    this.#next = Math.max(this.#next, ...this.#all.map((goal) => 1 + Number(goal.id.slice(1))));
  }
}
