// One visit: what the visitor said, which goals they kept, what they tapped, what the page
// shows. It has no DOM. The page draws it, and the agents' actions go through the same
// methods, so an agent can do nothing that a tap can't.
//
// Each part of it has a file of its own in visit/. What it needs of the others is
// handed to it. This holds them together, and tells the page what has changed:
//   goals.js      what was heard, kept or dropped
//   findings.js   puts on that list what an agent proposes, or what the key words find
//   taps.js       what the visitor tapped about themselves. Nothing here hands it to an agent
//   answers.js    the people like them, and everybody
//   cards.js      the cards of our desks, and what they say in another language
//   hospital.js   the hospital they picked, and its figures
//   studies.js    which of the studies behind our cards have been withdrawn
//   sheet.js      the questions for the appointment
// What one of them does by itself is only named here, and explained there.

import { Emitter } from "../agents/emitter.js";
import { Words } from "../agents/words.js";
import { findsKey } from "../guard/keys.js";
import { learn } from "./sentences.js";
import { since } from "./since.js";
import { Answers } from "./visit/answers.js";
import { Cards } from "./visit/cards.js";
import { Findings } from "./visit/findings.js";
import { Goals } from "./visit/goals.js";
import { Hospital } from "./visit/hospital.js";
import { Sheet } from "./visit/sheet.js";
import { Studies } from "./visit/studies.js";
import { Taps } from "./visit/taps.js";

export const SCENES = ["arrive", "heard", "about", "answer", "sheet"];
/** Everything after these is about one question, and so about one joint. */
const BEFORE_THE_QUESTIONS = ["arrive", "heard"];

export class Visit extends Emitter {
  #goals;
  #findings;
  #taps;
  #answers;
  #cards;
  #hospital;
  #studies = new Studies();
  #sheet;
  #jointByTap = false;
  /** Words of which they have said that they are still about the same person and the same joint: page/again.js. */
  saidOfTheSame = "";
  #before = null; // how it was before the last message: { joint, jointByTap, goals, question, isStill }
  #partners = null;

  /**
   * catalogue  the parsed catalogue.json
   * count      an open Count of shared/count, or null until there is one
   * partners   the partner sites (js/partners.js), or null until they are open
   */
  constructor({ catalogue, count = null, partners = null }) {
    super();
    this.catalogue = catalogue;
    this.count = count;
    this.#partners = partners;
    this.finder = new Words(catalogue);
    this.questions = this.finder.byId;
    this.words = []; // everything the visitor typed, message by message
    this.scene = "arrive";
    this.question = null; // the question on stage
    this.comparison = null; // the same figures for other people, once somebody has asked for them: see compared()

    const shared = {
      finder: this.finder,
      questions: this.questions,
      partners: () => this.#partners,
      changed: (what) => this.#changed(what),
    };
    this.#goals = new Goals(shared);
    this.#findings = new Findings({
      ...shared,
      goals: this.#goals,
      text: () => this.text,
      read: (what) => this.emit("read", what),
      found: (goals) => this.#show(goals),
    });
    this.#taps = new Taps({
      ...shared,
      traits: catalogue.traits,
      changed: (what) => {
        this.#answers.forget(); // other people are like them now
        this.#changed(what);
      },
    });
    this.#answers = new Answers({ ...shared, taps: this.#taps, count: () => this.count });
    this.#cards = new Cards(shared);
    this.#hospital = new Hospital({ ...shared, everyone: (id) => this.#answers.everyone(id) });
    this.#sheet = new Sheet({
      ...shared,
      goals: this.#goals,
      studies: this.#studies,
      page: () => ({ cards: this.cards, figures: this.figures, text: this.text }),
    });
  }

  #changed(what) {
    this.emit("change", { what });
  }

  get partners() {
    return this.#partners;
  }

  set partners(partners) {
    this.#partners = partners;
    this.#changed("partners");
    if (this.#hospital.code) this.#changed("hospital");
    this.#bringBack();
  }

  // --- What the visitor says -------------------------------------------------------

  /** Everything the visitor typed, as one text. */
  get text() {
    return this.words.join("\n");
  }

  /** Keeps what the visitor typed, unless it holds an AI key. Returns whether it was kept. */
  say(text) {
    const typed = String(text ?? "").trim();
    if (!typed || findsKey(typed)) return false;
    const before = {
      joint: this.joint,
      jointByTap: this.#jointByTap,
      goals: this.#goals.snapshot(),
      question: this.question,
    };
    this.words.push(typed);
    this.finder.hear(typed);
    // What was tapped, answered or kept counts more than a knee in a story. "It's my hip" is as good as a tap.
    const joint = this.finder.jointIn(typed),
      isPlain = this.finder.isOnlyTheJoint(typed);
    const isSettled = this.joint !== null && (this.#jointByTap || this.#taps.size > 0 || this.#goals.hasKept);
    const isAnother = joint !== null && joint !== this.joint && (isPlain || !isSettled);
    if (isAnother) this.#useJoint(joint);
    this.#jointByTap ||= isPlain;
    this.#before = { ...before, isStill: since(() => this.#theirs()) };
    this.#changed("words");
    if (!isAnother) return true;
    this.#changed("joint");
    if (!BEFORE_THE_QUESTIONS.includes(this.scene)) this.go("heard"); // there they see what became of their goals
    return true;
  }

  /** What reads the visitor's own English can come after their first words. Then a joint that nobody saw in them is looked for once more. */
  lookAgain(text) {
    const joint = this.joint ?? this.finder.jointIn(text);
    if (joint === this.joint) return;
    this.#useJoint(joint);
    this.#changed("joint");
  }

  /** Keeps another text in place of what was typed last, or none. */
  reword(text) {
    if (text === this.words.at(-1)) return;
    this.words.splice(-1, 1, ...(text ? [text] : []));
    this.#changed("words");
  }

  /** What the visitor has done by themselves, beside writing: what they tapped, and what they said to each goal. */
  #theirs() {
    const goals = this.goals.filter(({ state }) => state !== "heard").map(({ id, state }) => [id, state]);
    return [this.#taps.snapshot(), goals, this.#jointByTap];
  }

  /** Whether the last message counts as said. */
  get isSaid() {
    return this.#before !== null;
  }

  /**
   * The last message counts as not said: it was stopped, or it is for people and not for an AI. Its words go, and what was
   * heard in them, unless the visitor has said yes to it. So does a joint that only this message has named, unless they
   * have gone on with it.
   */
  takeBack() {
    if (!this.isSaid) return;
    const { joint, jointByTap, goals, question, isStill } = this.#before,
      isAnother = joint !== this.joint && isStill(),
      words = this.words.at(-1) ?? "";
    this.#before = null;
    this.reword("");
    this.#goals.forget(words);
    if (!isAnother) return;
    this.#jointByTap = jointByTap;
    this.#goals.restore(goals, joint);
    this.question = question;
    this.#sheet.unwrite();
    this.#changed("joint");
  }

  // --- The joint -------------------------------------------------------------------

  /** "knee", "hip", or null while nobody has said. */
  get joint() {
    return this.#goals.joint;
  }

  /** The visitor taps a joint. Goals move to the same question for that joint. */
  setJoint(joint) {
    if (joint !== "knee" && joint !== "hip") throw new RangeError("The joint is knee or hip.");
    this.#jointByTap = true;
    this.#useJoint(joint);
    this.#changed("joint");
  }

  #useJoint(joint) {
    if (this.joint === joint) return;
    this.#goals.moveTo(joint);
    if (this.question) this.question = this.finder.forJoint(this.question, joint);
    this.#sheet.unwrite();
  }

  // --- Goals -----------------------------------------------------------------------

  /** Those on the page. visit/goals.js says what is in one. */
  get goals() {
    return this.#goals.shown;
  }

  /** The questions that they chose for the other joint and that nobody was asked for this one. */
  get onlyElsewhere() {
    return this.#goals.onlyElsewhere;
  }

  /** Takes what the goal finder proposes. Returns { accepted: [goal], refused: [{ quote, why }], fellBack }. */
  propose({ joint = null, goals = [], unasked = [], words = this.words.at(-1) ?? "" } = {}) {
    const offered = joint === "knee" || joint === "hip" ? joint : null;
    // We would have seen the joint named, except in a language we know no words of.
    if (!this.joint && offered && !this.finder.knowsLanguage) this.#useJoint(offered);
    return this.#findings.propose({ joint: offered, goals, unasked, words });
  }

  // New goals are on the page, and the visitor says whether they are right.
  #show(goals) {
    this.#changed("goals");
    if (goals.some(({ state }) => state === "heard") && this.scene !== "heard") this.go("heard");
  }

  /** Finds goals by key words, without AI. Returns { accepted, refused, understood, why, say }. */
  matchWords = (text = this.words.at(-1) || "") => this.#findings.byWords(text);

  /** The visitor says whether one is right, by its id, or yes to all that was heard. */
  keep = (id) => this.#goals.keep(id);
  drop = (id) => this.#goals.drop(id);
  agree = () => this.#goals.agree();

  /** The question that the page goes on with in place of a goal that nobody was asked about, or null. */
  closestFor = (id) => this.#goals.closestFor(id);

  /** They choose another of the closest questions in place of that one. */
  takeInstead = (before, questionId) => this.#goals.takeInstead(before, questionId);

  /** What they said that nobody was asked about, when a question among their goals is only the closest one to that. */
  standsFor = (questionId) => this.#goals.standsFor(questionId);

  /** A question that the visitor taps, or that an agent adds. `from` is a goal that it stands in for. Returns the goal. */
  add(questionId, { from = null, by = "tap" } = {}) {
    if (!this.questions.has(questionId)) throw new RangeError(`There is no question ${questionId}.`);
    if (!this.joint) this.#useJoint(this.questions.get(questionId).joint);
    return this.#goals.add(questionId, { from, by });
  }

  // --- Taps ------------------------------------------------------------------------

  /** Whether they have kept a goal, or tapped something about themselves. All of that is about one person and one joint. */
  get isUnderWay() {
    return this.#goals.hasKept || this.#taps.size > 0;
  }

  /** The taps still open, in asking order: for one question, or for every kept goal. */
  toAsk(questionId = null) {
    const ids = questionId ? [questionId] : this.#goals.kept;
    return this.#taps.toAsk(ids.map((id) => this.questions.get(id)));
  }

  tap = (name, value) => this.#taps.tap(name, value);
  skip = (name) => this.#taps.skip(name);
  untap = (name) => this.#taps.untap(name);

  /** What was tapped: a value, null when skipped, undefined when still open. For the page only. */
  tapped = (name) => this.#taps.get(name);

  // --- The answer ------------------------------------------------------------------

  /** Counts the people like the visitor for one question. The options are { onRegion, group, again }. */
  answer = (questionId, options = {}) => this.#answers.answer(questionId, options);

  /** Steps the group wider or narrower, or shows everyone. */
  choose = (questionId, step) => this.#answers.choose(questionId, step);

  /** The group on stage for a question: { answer, step, group, asked, tooFew }, or null. */
  shown = (questionId) => this.#answers.shown(questionId);

  /** What its headline leaves out: { partly?, rest, better?, same?, worse? }. For the page only. */
  beyond = (questionId) => this.#answers.beyond(questionId);

  /** The questions that were counted for the visitor. */
  counted = () => this.#answers.counted();

  /** Loads what counts a figure again for other people (compare/), and what it says in the visitor's language. */
  async compared() {
    const { Comparison } = await import("./compare/comparison.js");
    this.comparison ??= new Comparison(this);
    await this.comparison.learn(this.finder.language);
    return this.comparison;
  }

  /** Counts everybody's answers to some questions. Returns whether all could be counted. */
  countEveryone = (ids) => this.#answers.countEveryone(ids);

  /** The names of the regions that are not in everybody's figures for some questions, as numbers() has them. */
  leftOutOf = (ids) => this.#answers.leftOutOf(ids);

  /** Whether a question can be counted for each age. The file with the ages has all regions in it, so none may be left out here. */
  hasAges = (id) => this.leftOutOf([id]).length === 0;

  /** The numbers behind the references, for the guard. For the page only. */
  numbers = () => this.#answers.numbers(this.figures, this.comparison);

  // --- Cards and the hospital --------------------------------------------------------

  /** The cards on the page: [{ ref, goal, title, says, ... }]. */
  get cards() {
    return this.#cards.all.map((card) => ({ ...card, goal: this.#goals.goalFor(card.goals)?.id ?? null }));
  }

  /** Fetches cards from the desks that own them. Returns { shown, refused }. */
  showCards = (refs) => this.#cards.show(refs);

  /** What a sentence on a card is in the guide's language, or undefined while there is nothing for it. */
  translationOf = (sentence) => this.#cards.translationOf(sentence);

  /** What CiteGuard, another team's website, has said about a study, by its link, and which are withdrawn. */
  saidOf = (url) => this.#studies.saidOf(url);
  withdrawnBehind = (cards) => this.#studies.withdrawnBehind(cards);
  isWithdrawn = (card) => this.#studies.isWithdrawn(card);

  /** CiteGuard has answered: [[link, what it said]]. */
  learnOf(studies) {
    this.#studies.learn(studies);
    this.#changed("studies");
    this.#sheet.refresh();
  }

  /** The hospital the visitor picked: { code, name, town, url }, or null. */
  get hospital() {
    return this.#hospital.picked;
  }

  setHospital = (code) => this.#hospital.pick(code);

  /** What its desk said, with what would be usual for its people: [{ ref, question, figure, usual, england, … }]. */
  get figures() {
    return this.#hospital.figures;
  }

  /** Fetches one of its figures, such as "RRF:knee-kneel", and shows it. */
  showHospital = (ref) => this.#hospital.show(ref);

  /** Every card and figure the page can show, for the guard. */
  references = () => [...this.cards, ...this.figures].map(({ ref }) => ref);

  // --- The sheet -------------------------------------------------------------------

  /** { language, by: "agent"|"page", questions: [{ id, kind, goal, source, ask, askEn }], more: [the same] }, or null. */
  get sheet() {
    return this.#sheet.now;
  }

  /** The cards whose question is not on it, because a study behind them has been withdrawn. */
  get takenOff() {
    return this.#sheet.takenOff;
  }

  /** The lines an agent writes it from, and what it wrote. */
  material = () => this.#sheet.material();
  writeSheet = (proposal = {}) => this.#sheet.write(proposal);

  /** Brings it up to date with the page, without AI. */
  draftSheet = () => this.#sheet.layOut();

  /** The visitor puts one of `sheet.more` on it, or takes one of `sheet.questions` off, by its id. `byPage` is for what only has to stay as it is then. */
  addToSheet = (id, how) => this.#sheet.wish(id, true, how);
  takeOffSheet = (id, how) => this.#sheet.wish(id, false, how);

  /** A card has come for an answer of the visitor's, so its question belongs on it. */
  bringToSheet = (id) => this.#sheet.bring(id);

  // --- The stage --------------------------------------------------------------------

  /** Moves the page to a scene, and to a question when one is given. */
  go(scene, questionId = null) {
    if (!SCENES.includes(scene)) throw new RangeError(`There is no scene ${scene}.`);
    if (questionId && !this.questions.has(questionId)) throw new RangeError(`There is no question ${questionId}.`);
    this.scene = scene;
    if (questionId) this.question = questionId;
    this.#changed("scene");
  }

  /**
   * The page speaks another language now (ui/translate.js), or English again without one. Until the
   * visitor has written something, so does the guide.
   */
  async speak(language = null) {
    if (language) await learn(language.code);
    if (!this.words.length) this.finder.language = language?.code ?? null;
    this.#cards.speak(language);
    this.#sheet.speak(language);
  }

  // --- Over a reload -----------------------------------------------------------------

  /** The whole visit as plain data. It holds the taps, so it may only be kept in this browser. */
  snapshot() {
    return {
      words: [...this.words],
      joint: this.joint,
      jointByTap: this.#jointByTap,
      goals: this.#goals.snapshot(),
      taps: this.#taps.snapshot(),
      choices: this.#answers.snapshot(),
      cards: this.#cards.snapshot(),
      hospital: this.#hospital.code,
      figures: this.#hospital.snapshot(),
      studies: this.#studies.snapshot(),
      sheet: this.#sheet.snapshot(),
      scene: this.scene,
      question: this.question,
    };
  }

  /**
   * Puts a snapshot back, at once, and returns `restored`. Cards and figures are fetched and checked again. What can't be
   * had now keeps its place, so that one reload without a desk forgets nothing.
   */
  restore({ words = [], jointByTap = false, sheet = null, scene, question, ...kept }) {
    this.words = [...words];
    this.words.forEach((typed) => this.finder.hear(typed));
    this.#jointByTap = jointByTap;
    this.#goals.restore(kept.goals, kept.joint);
    this.#taps.restore(kept.taps);
    this.#answers.restore(kept.choices);
    this.#cards.restore(kept.cards);
    this.#hospital.restore(kept.hospital, kept.figures);
    this.#studies.restore(kept.studies);
    this.#sheet.restore(sheet);
    this.scene = SCENES.includes(scene) ? scene : "arrive";
    this.question = this.questions.has(question) ? question : null;
    for (const what of ["words", "goals", "taps", "hospital", "scene"]) this.#changed(what);
    this.#bringBack();
    // The questions on the sheet go by what the visitor wrote, too, and that can only be read with the words of its language.
    if (words.length || sheet)
      this.restored = Promise.all([
        this.restored,
        sheet && learn(sheet.language),
        words.length && this.finder.learn(this.text),
      ]).then(() => this.#sheet.refresh());
    return this.restored;
  }

  /** Settles when what was on the page before a reload is there again, or can't be had. */
  restored = Promise.resolve();

  #bringBack() {
    const cards = this.#cards.missing,
      figures = this.#hospital.missing;
    if (!this.partners || !(cards.length + figures.length)) return;
    this.restored = Promise.all([
      this.showCards(cards),
      ...figures.map((ref) => this.showHospital(ref).catch(() => null)),
    ]).then(() => this.#sheet.refresh()); // now with the questions from the cards
  }

  /** What an agent may know about the page. No tap shows in it, not even the hospital, and no count. */
  describe() {
    return {
      scene: this.scene,
      joint: this.joint || "not said yet",
      question: this.question,
      goals: this.#goals.describe(),
      cards: this.cards.map((card) => ({ ref: card.ref, title: card.title })),
      sheet: this.sheet ? "written" : "not written",
    };
  }
}
