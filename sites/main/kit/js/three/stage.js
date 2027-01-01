// Draws everything that moves in the first part: a clinic's table forms, is hidden, leaves through the
// door, and is added to the others. Where things are, the page says: this only looks up its elements.

import { isFew } from "../../../ui/few.js";
import { blend, cellIn, colourOf, QUIET, tableBox } from "../cells.js";
import { between, Frames, progress, smooth } from "../frames.js";

// One clinic publishes: when each step begins, and how long it takes, in milliseconds.
const COUNT = { at: 0, takes: 320 };
const HIDE = { at: 650, takes: 320 };
const LEAVE = { at: 1350, takes: 900 };
const ADD = { at: 2150, takes: 900 };
const COLUMNS = 10; // of a table. The squares move in waves, one column after the other.
const SWEEP = 45; // from one wave to the next
// When the last one is in, the counts stand there for a moment. Then the squares go.
const READ = { at: 3650, takes: 400 };
const CLEAR = { at: 5400, takes: 500 };
const STEPS = { left: LEAVE.at + LEAVE.takes * 0.6, added: ADD.at + ADD.takes + SWEEP * COLUMNS, clear: CLEAR.at };
const END = CLEAR.at + CLEAR.takes + SWEEP * COLUMNS;

const COUNTED = "#7A3560"; // a square before it is hidden, inside
const OUTSIDE = "#F4A9BC";
const INK = "#1D1B2E";

export class Stage {
  #canvas;
  #pen;
  #places;
  #frames;
  #cells;
  #still;
  #runs = []; // one for each published table, in order

  /**
   * :param canvas: covers the whole part
   * :param places: { doors, tables, total }, the elements that say where things go
   * :param cells: how many numbers a table has
   */
  constructor(canvas, places, cells, { still }) {
    this.#canvas = canvas;
    this.#places = places;
    this.#cells = cells;
    this.#still = still;
    this.#pen = canvas.getContext("2d");
    this.#frames = new Frames((now) => this.#draw(now));
    this.#frames.watch(canvas);
  }

  /**
   * Shows one clinic publishing.
   *
   * :param run: { clinic, hidden, sum, last }: which clinic, its hidden table, the sum with it, and
   *   whether it was the last one missing
   * :param tell: { left, added, clear }, called when the table is outside, when it is added, and
   *   when the squares of the last sum make way for the answer
   */
  publish(run, tell) {
    this.#runs.push({ ...run, tell: { ...tell } });
    this.#frames.wake();
  }

  clear() {
    this.#runs = [];
    this.#frames.wake();
  }

  #draw(now) {
    const pen = this.#pen,
      canvas = this.#canvas,
      { clientWidth: width, clientHeight: height } = canvas;
    const density = Math.min(3, devicePixelRatio || 1);
    const [across, down] = [Math.round(width * density), Math.round(height * density)];
    if (canvas.width !== across || canvas.height !== down) Object.assign(canvas, { width: across, height: down });
    pen.setTransform(density, 0, 0, density, 0, 0);
    pen.clearRect(0, 0, width, height);

    const origin = canvas.getBoundingClientRect();
    const boxOf = (element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      return tableBox({ x: left - origin.left, y: top - origin.top, width, height }, this.#cells, COLUMNS);
    };
    const total = boxOf(this.#places.total),
      tables = this.#places.tables.map(boxOf);
    for (const run of this.#runs) {
      run.start ??= this.#still ? now - END : now;
      run.time = now - run.start;
    }
    tables.forEach((table, i) => {
      if (!this.#runs.some(({ clinic, time }) => clinic === i && time > STEPS.left)) this.#emptyPlace(table);
    });
    this.#drawSum(total);
    for (const run of this.#runs) this.#drawTable(run, tables[run.clinic], total, origin);
    for (const run of this.#runs) this.#tell(run);
    return this.#runs.some(({ time, last }) => time < (last ? END : STEPS.added + 400));
  }

  #tell({ time, last, tell }) {
    for (const [step, at] of Object.entries(STEPS)) {
      if (time < at || !tell[step] || (step === "clear" && !last)) continue;
      const now = tell[step];
      delete tell[step];
      now();
    }
  }

  /** Where a table is still missing. */
  #emptyPlace({ x, y, width, height }) {
    this.#pen.fillStyle = QUIET;
    this.#pen.fillRect(x, y, width, height);
  }

  /** The small table of one clinic: inside, on its way, and outside. */
  #drawTable({ clinic, hidden, time }, outside, total, origin) {
    const door = this.#places.doors[clinic].getBoundingClientRect();
    const inside = {
      x: door.left - origin.left + (door.width - outside.width) / 2,
      y: door.top - origin.top + (door.height - outside.height) / 2,
    };
    const way = smooth(progress(time, LEAVE.at, LEAVE.takes));
    const box = { ...outside, x: between(inside.x, outside.x, way), y: between(inside.y, outside.y, way) };
    for (let cell = 0; cell < hidden.length; cell += 1) {
      const wait = (cell % COLUMNS) * SWEEP,
        colour = colourOf(hidden[cell]);
      const there = smooth(progress(time, COUNT.at + wait / 2, COUNT.takes));
      if (there > 0)
        this.#square(cellIn(box, cell), blend(COUNTED, colour, progress(time, HIDE.at + wait / 2, HIDE.takes)), there);
      // A copy of the square flies to the sum.
      const flight = progress(time, ADD.at + wait, ADD.takes);
      if (flight === 0 || flight === 1) continue;
      const from = cellIn(outside, cell),
        to = cellIn(total, cell),
        t = smooth(flight);
      this.#square(
        { x: between(from.x, to.x, t), y: between(from.y, to.y, t), size: between(from.size, to.size, t) },
        colour,
        1,
      );
    }
  }

  /** The sum of everything that has arrived so far, on top of the answer nobody knows yet. */
  #drawSum(total) {
    for (let cell = 0; cell < this.#cells; cell += 1) {
      const wait = (cell % COLUMNS) * SWEEP;
      const arrived = this.#runs.filter(({ time }) => time >= ADD.at + ADD.takes + wait);
      if (arrived.length === 0) continue;
      const run = arrived.at(-1),
        before = arrived.at(-2) ?? run;
      const left = run.last ? 1 - smooth(progress(run.time, CLEAR.at + wait, CLEAR.takes)) : 1;
      if (left === 0) continue;
      const square = cellIn(total, cell);
      this.#square({ x: square.x - total.gap, y: square.y - total.gap, size: total.pitch + total.gap }, OUTSIDE, left);
      this.#square(
        square,
        blend(colourOf(before.sum[cell]), colourOf(run.sum[cell]), progress(run.time, ADD.at + ADD.takes + wait, 260)),
        left,
      );
      if (run.last) this.#people(run.sum[cell], square, progress(run.time, READ.at, READ.takes) * left);
    }
  }

  #square({ x, y, size }, colour, shown) {
    const side = size * shown;
    this.#pen.fillStyle = colour;
    this.#pen.fillRect(x + (size - side) / 2, y + (size - side) / 2, side, side);
  }

  /** How many people a square of the last sum stands for, or a dot for a few. */
  #people(count, { x, y, size }, shown) {
    if (shown === 0) return;
    const pen = this.#pen;
    pen.globalAlpha = shown;
    pen.fillStyle = INK;
    if (isFew(count)) {
      pen.beginPath();
      pen.arc(x + size / 2, y + size / 2, size * 0.08, 0, 2 * Math.PI);
      pen.fill();
    } else {
      pen.font = `600 ${size * 0.48}px Jost, sans-serif`;
      pen.textAlign = "center";
      pen.textBaseline = "middle";
      pen.fillText(count, x + size / 2, y + size * 0.54);
    }
    pen.globalAlpha = 1;
  }
}
