// A hundred people at the foot of the first part. When the answer is known, that many of them lift a
// newspaper and read.

import { cast, drawPerson } from "../../../crowd/draw.js";
import { rowsOf } from "../../../crowd/layout.js";
import { OUTSIDE } from "../colours.js";
import { Frames, progress, smooth } from "../frames.js";

const LIFT = 700; // how long one person needs to raise the paper
const WAVE = 1500; // from the first person to the last

export class Readers {
  #element;
  #canvas;
  #frames;
  #reading = 0;
  #start;
  #still;

  constructor(element, { still }) {
    this.#element = element;
    this.#still = still;
    this.#canvas = element.appendChild(Object.assign(document.createElement("canvas"), { ariaHidden: "true" }));
    this.#frames = new Frames((now) => this.#draw(now));
    this.#frames.watch(element);
  }

  /** `count` of the hundred begin to read. With 0 they all put their papers away. */
  read(count) {
    this.#reading = count;
    this.#start = null;
    this.#frames.wake();
  }

  #draw(now) {
    this.#start ??= now - (this.#still ? 60_000 : 0);
    const { clientWidth: width, clientHeight: height } = this.#element;
    if (!width) return false;
    const density = Math.min(3, devicePixelRatio || 1),
      pen = this.#canvas.getContext("2d");
    this.#canvas.width = Math.round(width * density);
    this.#canvas.height = Math.round(height * density);
    this.#canvas.style.cssText = `position: static; width: ${width}px; height: ${height}px`;
    pen.setTransform(density, 0, 0, density, 0, 0);
    const people = cast(7),
      rows = width > 700 ? 3 : 5;
    const places = rowsOf({ x: 0, y: height * 0.05, w: width, h: height * 0.95 }, people.length, rows);
    for (let i = people.length - 1; i >= 0; i -= 1) {
      const who = people[i],
        t = i < this.#reading ? progress(now, this.#start + (i / Math.max(1, this.#reading)) * WAVE, LIFT) : 0;
      const at = { x: places[i].x, y: places[i].y, size: places[i].size, colours: OUTSIDE, edge: true };
      if (t === 0) drawPerson(pen, { who, pose: who.habit, quiet: true, ...at });
      else drawPerson(pen, { who, pose: "paper", from: who.habit, t: smooth(t), ...at });
    }
    return now - this.#start < WAVE + LIFT;
  }
}
