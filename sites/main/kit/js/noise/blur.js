// A hundred people, from left to right: those who could do it for all we know, those nobody can be sure
// about, and those who could not. With more noise the middle gets wider.

import { cast, drawPerson } from "../../../crowd/draw.js";
import { rowsOf } from "../../../crowd/layout.js";
import { OUTSIDE } from "../colours.js";
import { between, Frames, progress, smooth } from "../frames.js";

const UNSURE = { ...OUTSIDE, quiet: "#FFFFFF", shade: null }; // empty shapes
const CHANGE = 700;

export class Blur {
  #element;
  #canvas;
  #frames;
  #still;
  #from = null;
  #to = null;
  #start = null;

  constructor(element, { still }) {
    this.#element = element;
    this.#still = still;
    this.#canvas = element.appendChild(Object.assign(document.createElement("canvas"), { ariaHidden: "true" }));
    this.#frames = new Frames((now) => this.#draw(now));
    this.#frames.watch(element);
  }

  /** `low` to `high` of the hundred: the two ends of the range. */
  show(low, high) {
    this.#from = this.#to ?? { low, high };
    this.#to = { low, high };
    this.#start = null;
    this.#frames.wake();
  }

  #draw(now) {
    this.#start ??= now - (this.#still ? CHANGE : 0);
    const { clientWidth: width, clientHeight: height } = this.#element;
    if (!width || !this.#to) return false;
    const density = Math.min(3, devicePixelRatio || 1),
      pen = this.#canvas.getContext("2d");
    this.#canvas.width = Math.round(width * density);
    this.#canvas.height = Math.round(height * density);
    this.#canvas.style.cssText = `position: absolute; inset: 0; width: ${width}px; height: ${height}px`;
    pen.setTransform(density, 0, 0, density, 0, 0);

    const t = smooth(progress(now, this.#start, CHANGE));
    const low = between(this.#from.low, this.#to.low, t),
      high = between(this.#from.high, this.#to.high, t);
    const people = cast(7),
      places = rowsOf({ x: 0, y: height * 0.04, w: width, h: height * 0.96 }, people.length, width > 600 ? 4 : 5);
    const order = [...places.keys()].sort((a, b) => places[a].x - places[b].x),
      rank = [];
    order.forEach((person, i) => {
      rank[person] = i;
    });
    for (let i = people.length - 1; i >= 0; i -= 1) {
      const could = rank[i] < low,
        unsure = !could && rank[i] < high;
      drawPerson(pen, {
        who: people[i],
        pose: people[i].habit,
        ...places[i],
        colours: unsure ? UNSURE : OUTSIDE,
        quiet: !could,
        edge: true,
      });
    }
    return now - this.#start < CHANGE;
  }
}
