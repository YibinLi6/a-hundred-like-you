// The sum of the desks' tables while they come in one after another.
//
// Each desk has a phase that runs from 0 (its table is with it) to 1 (its table is in the sum). The
// phase depends on the time alone. From it follows where the copy of its table is: on the board, on
// its way, or on the field. There the numbers go into the sum in a sweep, one square after another.
// A cell of the sum adds up exactly the numbers that have gone into it, so what you see is a true
// sum at every moment, never a picture of one.

import { FULL } from "./scale.js";
import { progress } from "./frames.js";

/** The parts of the movement, in milliseconds. A copy of the table leaves while the board goes up. */
const LIFT = 460;
const LEAVE = 240;
const FLY = 620;
const SWEEP = 340;
const MERGE = 240;
export const ALL = LEAVE + FLY + SWEEP + MERGE;

export class Sum {
  #moves;
  #sweep = null;

  /** :param tables: the desks' tables, Uint16Arrays of the same length */
  constructor(tables) {
    this.tables = tables;
    this.size = tables[0].length;
    this.#moves = tables.map(() => ({ from: 0, to: 0, start: 0 }));
  }

  /** Says when each cell takes a table in once it lies on the field: 0 for the first, 1 for the last. */
  sweep(order) {
    this.#sweep = order;
  }

  /** Whether a desk's table is in the sum, or on its way in. */
  wants(desk) {
    return this.#moves[desk].to === 1;
  }

  /**
   * Sets a desk's table going, in or out.
   *
   * :param start: when, in the time of the frames. A desk can turn round halfway.
   */
  move(desk, into, start) {
    const from = this.phase(desk, start);
    this.#moves[desk] = { from, to: into ? 1 : 0, start };
  }

  phase(desk, now) {
    const { from, to, start } = this.#moves[desk];
    return from + (to - from) * progress(now, start, Math.abs(to - from) * ALL);
  }

  /** Whether anything still moves, or waits for its turn. */
  moving(now) {
    return this.#moves.some(({ to }, desk) => this.phase(desk, now) !== to);
  }

  /** How far up a desk holds its board: 0 in front, 1 overhead. */
  lifted(desk, now) {
    return Math.min(1, (this.phase(desk, now) * ALL) / LIFT);
  }

  /** How far the copy of a desk's table has come: 0 on the board, 1 on the field. */
  flown(desk, now) {
    return Math.min(1, Math.max(0, (this.phase(desk, now) * ALL - LEAVE) / FLY));
  }

  /** How far the field has taken in the tables of all desks: 0 as long as one of them is not on it, 1 when each square holds a count. */
  whole(now) {
    const taken = this.tables.map((_, desk) => (this.phase(desk, now) * ALL - LEAVE - FLY) / (SWEEP + MERGE));
    return Math.max(0, Math.min(...taken));
  }

  /** How far a cell has taken in the number of a desk whose table lies on the field: 0 to 1. */
  merged(desk, cell, now) {
    const at = this.phase(desk, now) * ALL - LEAVE - FLY - this.#sweep[cell] * SWEEP;
    return Math.min(1, Math.max(0, at / MERGE));
  }

  /** The exact sum of the tables of these desks in one cell. */
  of(cell, desks) {
    let sum = 0;
    for (const desk of desks) sum += this.tables[desk][cell];
    return sum % FULL;
  }
}
