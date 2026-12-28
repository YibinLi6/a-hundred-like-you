// Who answers: one person for each region, or a single desk among the others. They stand and wait, read
// what they are asked, and hold up what they have.

import { drawPerson } from "../../../crowd/draw.js";
import { OUTSIDE } from "../colours.js";
import { Frames, progress, smooth } from "../frames.js";
import { drawNoise } from "../noise-table.js";

const WHO = [27, 3, 90, 14, 41, 8, 66, 21, 75]; // of the hundred
const MIDDLE = 4;
const CHANGE = 550;
const POSES = { waits: "stand", reads: "paper", answers: "liftBoard" };

export class Clerks {
  #element;
  #canvas;
  #frames;
  #still;
  #all = false;
  #number = "";
  #states = ["waits"];
  #start = null;

  constructor(element, { still }) {
    this.#element = element;
    this.#still = still;
    this.#canvas = element.appendChild(Object.assign(document.createElement("canvas"), { ariaHidden: "true" }));
    this.#frames = new Frames((now) => this.#draw(now));
    this.#frames.watch(element);
  }

  /** Everyone waits again. :param all: whether all of them are asked, or only the one in the middle */
  wait(all) {
    this.#all = all;
    this.#states = ["waits"];
    this.#frames.wake();
  }

  /** They read the question. */
  read() {
    this.#next("reads");
  }

  /** They hold up their tables, or a single desk its `number`. */
  answer(number) {
    this.#number = number;
    this.#next("answers");
  }

  /** Each movement ends before the next one begins, even if the answer is quicker. */
  #next(state) {
    this.#states.push(state);
    this.#frames.wake();
  }

  #draw(now) {
    const { clientWidth: width, clientHeight: height } = this.#element;
    if (!width || !height) return false;
    const moving = this.#states.length > 1;
    if (moving) this.#start ??= now - (this.#still ? CHANGE : 0);
    const t = moving ? progress(now, this.#start, CHANGE) : 1;
    const density = Math.min(3, devicePixelRatio || 1),
      pen = this.#canvas.getContext("2d");
    this.#canvas.width = Math.round(width * density);
    this.#canvas.height = Math.round(height * density);
    this.#canvas.style.cssText = `position: absolute; inset: 0; width: ${width}px; height: ${height}px`;
    pen.setTransform(density, 0, 0, density, 0, 0);
    const shown = width < 500 ? [2, 3, 4, 5, 6] : [...WHO.keys()],
      room = width / shown.length,
      size = Math.min(height * 0.6, room * 2.1);
    for (const place of [...shown].sort((a, b) => Math.abs(b - MIDDLE) - Math.abs(a - MIDDLE))) {
      this.#clerk(pen, place, { x: (shown.indexOf(place) + 0.5) * room, y: height - 6, size }, room, smooth(t));
    }
    if (moving && t === 1) {
      this.#states.shift();
      this.#start = null;
    }
    return this.#states.length > 1;
  }

  #clerk(pen, place, at, room, t) {
    const quiet = !this.#all && place !== MIDDLE,
      [from, to = from] = quiet ? ["waits"] : this.#states;
    const hands = drawPerson(pen, {
      who: WHO[place],
      pose: POSES[to],
      from: POSES[from],
      t,
      ...at,
      colours: OUTSIDE,
      quiet,
      edge: true,
    });
    if (quiet || to !== "answers" || t < 0.6) return;
    const width = this.#all ? room * 0.86 : at.size * 0.95,
      height = width * (this.#all ? 0.86 : 0.62);
    const box = {
      x: (hands.left.x + hands.right.x) / 2 - width / 2,
      y: Math.min(hands.left.y, hands.right.y) - height + 3,
      width,
      height,
    };
    if (this.#all) drawNoise(pen, box, { columns: 6, rows: 5, seed: place + 1 });
    else this.#board(pen, box);
  }

  #board(pen, { x, y, width, height }) {
    pen.fillStyle = "#FFFFFF";
    pen.fillRect(x, y, width, height);
    pen.fillStyle = OUTSIDE.ink;
    pen.textAlign = "center";
    const write = (size) => {
      pen.font = `700 ${size}px Jost, sans-serif`;
      return pen.measureText(this.#number).width;
    };
    const size = Math.min(height * 0.74, height * 0.74 * ((width * 0.88) / write(height * 0.74)));
    write(size);
    pen.fillText(this.#number, x + width / 2, y + height / 2 + size * 0.35);
  }
}
