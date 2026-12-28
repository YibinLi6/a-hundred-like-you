// The sheet for the appointment: which questions stand on it now. ../sheet-questions.js chooses them and keeps what
// was written. This brings it the goals, cards and figures on the page.

import { learnCards } from "../../agents/topics.js";
import { Paper, pickQuestions, readyQuestions } from "../sheet-questions.js";
import { since } from "../since.js";

const list = (value) => (Array.isArray(value) ? value : value === undefined || value === null ? [] : [value]);

export class Sheet {
  #finder;
  #goals;
  #studies;
  #page;
  #changed;
  #paper = new Paper();
  #isStillAsked = () => true; // whether the list that an agent writes the sheet from is still about this joint
  #spoken = null; // the language of the page, unless it is English

  /** { language, by: "agent"|"page", questions: [{ id, kind, goal, source, ask, askEn }], more: [the same] }, or null as long as nobody has asked for one. */
  now = null;

  /**
   * :param finder: the Words of the visit
   * :param goals: the Goals of goals.js
   * :param studies: the Studies of studies.js
   * :param page: returns what is on the page: { cards, figures, text }, with all that the visitor typed
   * :param changed: called with "sheet" when there is another sheet
   */
  constructor({ finder, goals, studies, page, changed }) {
    this.#finder = finder;
    this.#goals = goals;
    this.#studies = studies;
    this.#page = page;
    this.#changed = changed;
  }

  // --- What it is about --------------------------------------------------------------

  // Not on the sheet: what belongs to a goal that was left out, and what is about the other joint only.
  #isWanted(ids) {
    const goal = this.#goals.goalFor(ids),
      { joint } = this.#goals;
    if (goal) return goal.state !== "dropped";
    return !ids.length || !joint || ids.some((id) => this.#finder.byId.get(id)?.joint === joint);
  }

  // The cards that have a question for the sheet.
  #asking() {
    const { joint } = this.#goals;
    return this.#page().cards.filter(
      ({ joints, goals, ask }) => ask && (!joint || joints.includes(joint)) && this.#isWanted(list(goals)),
    );
  }

  /** Those of them whose question is not on it, because a study behind them has been withdrawn. */
  get takenOff() {
    return this.#asking().filter((card) => this.#studies.isWithdrawn(card));
  }

  #ready() {
    const { figures, text } = this.#page();
    return readyQuestions({
      goals: this.#goals.open,
      cards: this.#asking().filter((card) => !this.#studies.isWithdrawn(card)),
      figures: figures.filter(({ question }) => this.#isWanted([question])),
      finder: this.#finder,
      told: text,
    });
  }

  // --- By an agent ---------------------------------------------------------------------

  /**
   * The lines an agent writes the sheet from, chosen by ../sheet-questions.js:
   * [{ id, kind, goal, about, asked, ask }]. ask is a question in English that fits without any AI.
   */
  material() {
    this.#isStillAsked = since(() => this.#goals.joint);
    return pickQuestions(this.#ready(), this.#goals.open, this.#paper.wishes).questions;
  }

  /**
   * Takes the questions an agent wrote for the appointment, one for each source.
   * Returns { accepted: [{ ask, askEn, source, goal }], refused: [{ ask, why }] }.
   */
  async write(proposal) {
    const [{ guard }] = await Promise.all([import("../../guard/guard.js"), learnCards()]); // an agent writes it, so the guard is here by now
    if (!this.#isStillAsked())
      return {
        accepted: [],
        refused: [{ ask: "", why: `The visitor has said meanwhile that it is their ${this.#goals.joint}.` }],
      };
    const finder = this.#finder;
    const result = this.#paper.write(proposal, this.#ready(), {
      typed: this.#page().text,
      theirs: finder.language,
      guard,
      finder,
    });
    if (result.accepted.length) this.layOut();
    return result;
  }

  /** The goals are other ones now, and an agent wrote about those before. */
  unwrite() {
    this.#paper.unwrite();
    this.refresh();
  }

  // --- By the page and the visitor -------------------------------------------------------

  /** Brings it up to date with the goals and cards on the page, without AI. What an agent wrote and what the visitor added or took off stays. */
  layOut() {
    this.now = this.#paper.layOut(this.#ready(), this.#goals.open, this.#spoken);
    this.#changed("sheet");
  }

  /** Something that it is about has changed. As long as nobody has asked for a sheet there is none. */
  refresh() {
    if (this.now) this.layOut();
  }

  /** The visitor puts one of `more` on it, by its id. */
  add(id) {
    this.#paper.wish(id, true);
    this.layOut();
  }

  /** The visitor takes one of `questions` off it, by its id. It goes to `more`. */
  takeOff(id) {
    this.#paper.wish(id, false);
    this.layOut();
  }

  /** A card has come for an answer of the visitor's, so its question belongs on it, unless they have taken it off there. */
  bring(id) {
    if (!this.#paper.wishes.has(id)) this.#paper.wish(id, true);
  }

  /** The page speaks another language now, or English again without one. */
  speak(language) {
    this.#spoken = language;
    this.refresh();
  }

  // --- Over a reload -----------------------------------------------------------------

  snapshot() {
    return this.now && this.#paper.snapshot();
  }

  restore(sheet) {
    this.#paper = new Paper(sheet ?? {});
    this.now = null;
    if (sheet) this.layOut();
  }
}
