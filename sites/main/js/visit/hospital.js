// The hospital that the visitor picked, and the figures of its desk.

import { readReference } from "../../guard/references.js";
import { since } from "../since.js";

export class Hospital {
  #partners;
  #everyone;
  #questions;
  #changed;
  #code = null; // what the hospital is called comes with the partners
  #figures = new Map(); // ref > what its desk said, or null after a reload until it has said it again

  /**
   * :param partners: returns our desks (../partners.js), or null until they are open
   * :param everyone: counts everybody's answers to a question, as everyone() of answers.js
   * :param questions: id > the question
   * :param changed: called with "hospital" or "figures"
   */
  constructor({ partners, everyone, questions, changed }) {
    this.#partners = partners;
    this.#everyone = everyone;
    this.#questions = questions;
    this.#changed = changed;
  }

  get code() {
    return this.#code;
  }

  /** { code, name, town, url }, or null. */
  get picked() {
    const hospital = this.#code && this.#partners()?.hospital(this.#code);
    return hospital ? { ...hospital } : null;
  }

  pick(code) {
    if (code !== null && !this.#partners()?.hospital(code)) throw new RangeError(`There is no desk for ${code}.`);
    this.#code = code;
    for (const ref of [...this.#figures.keys()]) if (readReference(ref)?.code !== code) this.#figures.delete(ref);
    this.#changed("hospital");
  }

  /**
   * What the chosen hospital's desk said: what Count.own returns, with ref and question, and
   *   usual    what would be usual for its people, and what chance alone can do: { usual, low, high,
   *            where, maybeTheForm? } as in sayChance of shared/count/say-chance.js. Its figure
   *            should not stand without this. Null when it could not be read, or when this hospital
   *            is not compared
   *   england  the group of everyone in all regions: { people, share, leftOut, ... }, for a hospital
   *            without a figure. leftOut are the names of the regions that are not in it. Null when no
   *            region can be reached
   * figure is null when too few people answered there.
   */
  get figures() {
    return [...this.#figures.values()].filter(Boolean).map((figure) => ({ ...figure }));
  }

  /** The refs of those that its desk has not said again yet. */
  get missing() {
    return [...this.#figures].filter(([, figure]) => !figure).map(([ref]) => ref);
  }

  /**
   * Fetches one figure of the chosen hospital, such as "RRF:knee-kneel", and shows it.
   * Null when the reference is not one of that hospital's, or when they have said meanwhile that it is
   * another one. A desk that could not be read comes back with ok: false and is not shown.
   */
  async show(ref) {
    const reference = readReference(ref);
    if (reference?.kind !== "hospital" || reference.code !== this.#code || !this.#questions.has(reference.question))
      return null;
    const known = this.#figures.get(reference.ref);
    if (known) return { ...known };
    const { code, question } = reference;
    const isStill = since(() => this.#code);
    const [own, usual, england] = await Promise.all([
      this.#partners().figure(code, question),
      this.#partners().usual(code, question),
      this.#everyone(question),
    ]);
    if (!isStill()) return null;
    const figure = { ...own, usual: own.figure ? usual : null, england, ref: reference.ref, question };
    if (own.ok) {
      this.#figures.set(figure.ref, figure);
      this.#changed("figures");
    }
    return { ...figure };
  }

  /** The refs of its figures. The desk is asked for them again. */
  snapshot() {
    return [...this.#figures.keys()];
  }

  restore(code = null, refs = []) {
    this.#code = code;
    this.#figures = new Map(refs.map((ref) => [ref, null]));
  }
}
