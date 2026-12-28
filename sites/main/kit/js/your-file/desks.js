// Three people hold up tables: the visitor's desk in the middle, and two neighbours that are still to
// be found. A desk needs at least two others to hide behind.

import { drawPerson } from "../../../crowd/draw.js";
import { blend, cellIn, colourOf, columnsFor, QUIET, tableBox } from "../cells.js";
import { OUTSIDE } from "../colours.js";
import { Frames, progress } from "../frames.js";

const WHO = [66, 14, 41]; // of the hundred
const TURN = 260; // how long one square needs to change its colour
const SWEEP = 500; // from the first column to the last

export class Desks {
  #element;
  #canvas;
  #frames;
  #still;
  #table = null;
  #before = null;
  #start = null;

  constructor(element, { still }) {
    this.#element = element;
    this.#still = still;
    this.#canvas = element.appendChild(Object.assign(document.createElement("canvas"), { ariaHidden: "true" }));
    this.#frames = new Frames((now) => this.#draw(now));
    this.#frames.watch(element);
  }

  /** Puts a hidden table on the visitor's board, or takes it off with null. */
  show(table) {
    this.#before = this.#table?.length === table?.length ? this.#table : null;
    this.#table = table;
    this.#start = null;
    this.#frames.wake();
  }

  #draw(now) {
    this.#start ??= now - (this.#still ? 60_000 : 0);
    const { clientWidth: width, clientHeight: height } = this.#element;
    if (!width || !height) return false;
    const density = Math.min(3, devicePixelRatio || 1),
      pen = this.#canvas.getContext("2d");
    this.#canvas.width = Math.round(width * density);
    this.#canvas.height = Math.round(height * density);
    this.#canvas.style.cssText = `position: absolute; inset: 0; width: ${width}px; height: ${height}px`;
    pen.setTransform(density, 0, 0, density, 0, 0);
    // The tables are what matters. Where there is little room, the people are cut off at the lower edge.
    const board = { width: width * 0.3, height: Math.min(width * 0.27, height * 0.66) },
      size = board.width * 1.1;
    const y = Math.max(height - 6, board.height + size * 1.08),
      table = this.#table;
    // All three boards have the size of the table, once there is one.
    const box = table ? tableBox({ x: 0, y: 0, ...board }, table.length, columnsFor(board, table.length)) : board;
    [0, 2, 1].forEach((place) => {
      const mine = place === 1,
        x = width * (0.5 + (place - 1) * 0.325);
      const hands = drawPerson(pen, { who: WHO[place], pose: "liftBoard", x, y, size, colours: OUTSIDE, quiet: !mine });
      const bottom = Math.min(hands.left.y, hands.right.y) + size * 0.02;
      const at = { ...box, x: Math.round(x - box.width / 2), y: Math.round(bottom - box.height) };
      if (mine && table) return this.#squares(pen, at, table, now);
      pen.fillStyle = QUIET;
      pen.fillRect(at.x, at.y, at.width, at.height);
    });
    return now - this.#start < TURN + SWEEP;
  }

  #squares(pen, box, table, now) {
    table.forEach((value, cell) => {
      const { x, y, size } = cellIn(box, cell),
        wait = ((cell % box.columns) / box.columns) * SWEEP;
      const from = this.#before ? colourOf(this.#before[cell]) : QUIET;
      pen.fillStyle = blend(from, colourOf(value), progress(now, this.#start + wait, TURN));
      pen.fillRect(x, y, size, size);
    });
  }
}
