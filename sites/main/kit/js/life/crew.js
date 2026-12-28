// Who does it: three people, one for each clinic. Those who act at a step are in colour, the others stand
// in the shade. From one step to the next they change their pose, calmly.

import { drawPerson } from "../../../crowd/draw.js";
import { OUTSIDE } from "../colours.js";
import { Frames, progress, smooth } from "../frames.js";
import { drawNoise } from "../noise-table.js";

const WHO = [66, 14, 41]; // of the hundred: the same three as in "Your own file"
const STRANGER = 75;
const CHANGE = 600;
const TABLE = { columns: 7, rows: 6 };

/** For each step: the pose of each of the three, what they hold, and whether only the middle one acts. */
const SCENES = {
  keys: { poses: ["give", "give", "give"], holds: "letter" },
  roster: { poses: ["stand", "holdBoard", "stand"], holds: "list", only: 1 },
  compare: { poses: ["stand", "stand", "stand"], say: true },
  publish: { poses: ["liftBoard", "liftBoard", "liftBoard"], holds: "table" },
  bundle: { poses: ["stand", "liftBoard", "stand"], holds: "tables", only: 1 },
  verify: { poses: ["stand", "stand", "stand"], only: 1, stranger: true },
  combine: { poses: ["stand", "paper", "stand"], only: 1, stranger: true },
};

export class Crew {
  #element;
  #canvas;
  #frames;
  #still;
  #words;
  #step = null;
  #before = null;
  #start = null;

  /** :param words: what all three say on the phone: the beginning of the list number */
  constructor(element, words, { still }) {
    this.#element = element;
    this.#words = words;
    this.#still = still;
    this.#canvas = element.appendChild(Object.assign(document.createElement("canvas"), { ariaHidden: "true" }));
    this.#frames = new Frames((now) => this.#draw(now));
    this.#frames.watch(element);
  }

  show(step) {
    if (step === this.#step) return;
    this.#before = this.#step;
    this.#step = step;
    this.#start = null;
    this.#frames.wake();
  }

  #draw(now) {
    this.#start ??= now - (this.#still || !this.#before ? 60_000 : 0);
    const { clientWidth: width, clientHeight: height } = this.#element;
    if (!width || !height) return false;
    const density = Math.min(3, devicePixelRatio || 1),
      pen = this.#canvas.getContext("2d");
    this.#canvas.width = Math.round(width * density);
    this.#canvas.height = Math.round(height * density);
    this.#canvas.style.cssText = `position: absolute; inset: 0; width: ${width}px; height: ${height}px`;
    pen.setTransform(density, 0, 0, density, 0, 0);
    const t = smooth(progress(now, this.#start, CHANGE)),
      room = width * 0.315,
      size = Math.min(height * 0.57, room * 1.35); // above their heads there is room for a table
    const reach = SCENES[this.#step].holds === "letter" ? size * 0.14 : 0; // what they hold out needs room on the right
    for (const place of [0, 2, 1])
      this.#person(pen, place, { x: width / 2 + (place - 1) * room - reach, y: height - 8, size }, room, t);
    return now - this.#start < CHANGE;
  }

  #person(pen, place, at, room, t) {
    const scene = SCENES[this.#step],
      before = SCENES[this.#before],
      pose = scene.poses[place],
      quiet = scene.only !== undefined && scene.only !== place;
    const hands = drawPerson(pen, {
      who: scene.stranger && place === 1 ? STRANGER : WHO[place],
      pose,
      from: before?.poses[place],
      t: before ? t : 1,
      ...at,
      colours: OUTSIDE,
      quiet,
    });
    if (scene.say) this.#say(pen, { x: at.x, y: hands.head.y - at.size * 0.24, size: room * 0.125 }, t);
    if (quiet || t < 0.6) return;
    if (scene.holds === "letter")
      return this.#letter(pen, hands.right.x > hands.left.x ? hands.right : hands.left, at.size);
    const middle = (hands.left.x + hands.right.x) / 2,
      y = Math.min(hands.left.y, hands.right.y);
    const board = { width: Math.min(at.size * 0.78, room * 0.93) };
    board.height = board.width * 0.8;
    if (scene.holds === "list") this.#list(pen, { x: middle - board.width / 2, y: y - board.height * 0.62, ...board });
    if (scene.holds === "table")
      drawNoise(pen, { x: middle - board.width / 2, y: y - board.height + 3, ...board }, { ...TABLE, seed: place + 1 });
    if (scene.holds === "tables")
      for (const each of [0, 1, 2])
        drawNoise(
          pen,
          { x: middle + (each - 1.5) * board.width, y: y - board.height + 3, ...board },
          { ...TABLE, seed: each + 1 },
        );
  }

  /** What each clinic sends: a letter with its public keys. */
  #letter(pen, { x, y }, size) {
    const [width, height] = [size * 0.2, size * 0.14];
    pen.fillStyle = OUTSIDE.ground;
    pen.fillRect(x - width / 2 - 2, y - height - 2, width + 4, height + 4);
    pen.fillStyle = "#FFFFFF";
    pen.fillRect(x - width / 2, y - height, width, height);
    pen.strokeStyle = OUTSIDE.accent;
    pen.lineWidth = Math.max(1.5, size * 0.009);
    pen.beginPath();
    pen.moveTo(x - width / 2, y - height);
    pen.lineTo(x, y - height * 0.45);
    pen.lineTo(x + width / 2, y - height);
    pen.stroke();
  }

  /** The list of clinics, as somebody would write it on a board. */
  #list(pen, { x, y, width, height }) {
    pen.fillStyle = OUTSIDE.ground;
    pen.fillRect(x - 2, y - 2, width + 4, height + 4);
    pen.fillStyle = "#FFFFFF";
    pen.fillRect(x, y, width, height);
    pen.fillStyle = OUTSIDE.ink;
    pen.font = `640 ${height * 0.22}px Jost, sans-serif`;
    pen.textAlign = "start";
    ["North", "South", "West"].forEach((name, i) =>
      pen.fillText(name, x + width * 0.12, y + height * (0.3 + i * 0.28)),
    );
  }

  #say(pen, { x, y, size }, shown) {
    pen.globalAlpha = shown;
    pen.fillStyle = OUTSIDE.ink;
    pen.font = `640 ${size}px Jost, sans-serif`;
    pen.textAlign = "center";
    pen.fillText(this.#words, x, y);
    pen.globalAlpha = 1;
  }
}
