// What the public file has to leave out. For each size of hospital there are a hundred drawn people,
// and whoever has no age and no sex in the file is cut out of the picture, down to the paper. One
// press puts them back, as a desk of the hospital's own could.

import { cast, drawPerson } from "../../crowd/draw.js";
import { random, shuffle } from "../../crowd/people.js";
import { calm, el, fill, number } from "../../ui/dom.js";
import { Frames, progress, smooth } from "./frames.js";

const WALL = { ground: "#17807E", quiet: "#17807E", ink: "#1D1B2E", accent: "#F9C22E", wear: ["#F9C22E", "#D7301F", "#F4A9BC", "#1D1B2E"] };
const PAPER = { ...WALL, quiet: "#FFFFFF" };
/** The people come back from left to right, one picture after the other. They go faster than they come. */
const COME = { one: 1000, step: 330 };
const GO = { one: 320, step: 60 };
/** The edge behind which they come back is soft: this wide, as a share of the picture. */
const EDGE = 0.35;
/** The ways a hundred people can stand: how many in a row, and how many rows. */
const SHAPES = [[10, 10], [20, 5], [25, 4]];
/** Room for one person, against their height: to the side, and up to the row behind. */
const ROOM = { side: 0.27, deep: 0.45, head: 1.07 };

export class Blank {
  #parts;
  /** The smallest hospitals first: { words, blank, people, out, places, holes, everybody, number, move } */
  #sizes;
  #back = false;
  /** Pictures that still have to be painted. */
  #todo = [];
  #later;
  #frames = new Frames((now) => this.#draw(now));

  /**
   * :param section: the element of this part
   * :param facts: catalogue/facts.json
   */
  constructor(section, facts) {
    this.#parts = Object.fromEntries(["file", "desk", "give", "yet", "sizes", "aloud"].map((name) => [name, section.querySelector(`[data-${name}]`)]));
    const { give, sizes } = this.#parts;
    this.#sizes = sizesIn(facts).map((size, i) => ({
      ...size,
      people: cast(11 + i),
      out: new Set(shuffle([...Array(100).keys()], random(30 + i)).slice(0, size.blank)),
      holes: el("canvas"),
      everybody: el("canvas", { class: "everybody" }),
      number: el("b", { class: "t-title" }, String(size.blank)),
      move: { from: 0, to: 0, start: 0, length: 0 },
    }));
    fill(sizes, this.#sizes.map(({ words, holes, everybody, number: figure }, i) => el("li", {},
      el("span", { class: "photo", "aria-hidden": "true" }, holes, everybody),
      el("p", { class: "blanks" }, figure, " of 100 blank"),
      el("p", { class: "size" }, el("span", { class: i > 0 && "ears" }, "Hospitals with "), words))));
    new ResizeObserver(() => this.#paint()).observe(sizes);
    give.addEventListener("click", () => this.#press());
    give.disabled = false;
  }

  /** Puts everybody back into the pictures, or takes them out again. */
  #press() {
    this.#work(true);
    this.#back = !this.#back;
    const { file, desk, give, yet, aloud } = this.#parts;
    file.classList.toggle("off", this.#back);
    desk.classList.toggle("off", !this.#back);
    give.textContent = give.dataset[this.#back ? "again" : "first"];
    yet.hidden = !this.#back;
    aloud.textContent = (this.#back ? desk : file).textContent;
    const { one, step } = this.#back ? COME : GO;
    requestAnimationFrame((now) => {
      this.#sizes.forEach((size, i) => {
        size.move = { from: this.#at(size, now), to: this.#back ? 1 : 0, start: now + i * step, length: calm() ? 0 : one };
      });
      this.#frames.wake();
    });
  }

  /** How far the people are back in one picture: 0 to 1. */
  #at({ move: { from, to, start, length } }, now) {
    return from + (to - from) * smooth(progress(now, start, length));
  }

  #draw(now) {
    for (const size of this.#sizes) {
      const back = this.#at(size, now) * (1 + EDGE);
      size.everybody.style.setProperty("--back", back);
      // The number is always how many are still blank: whoever the middle of the edge has not reached.
      size.number.textContent = [...size.out].filter((i) => size.places[i].share > back - EDGE / 2).length;
    }
    return this.#sizes.some((size) => this.#at(size, now) !== size.move.to);
  }

  #paint() {
    const { width, height } = this.#sizes[0].holes.getBoundingClientRect();
    if (width === 0) return;
    for (const size of this.#sizes) size.places = stand(width, height);
    this.#todo = [
      ...this.#sizes.map((size) => () => paint(size.holes, { width, height, ...size })),
      ...this.#sizes.map((size) => () => paint(size.everybody, { width, height, ...size, out: new Set() })),
    ];
    this.#work();
  }

  /** Paints one picture after the other, with room for everything else in between, or all that are left. */
  #work(all = false) {
    clearTimeout(this.#later);
    do this.#todo.shift()?.(); while (all && this.#todo.length > 0);
    if (this.#todo.length > 0) this.#later = setTimeout(() => this.#work());
  }
}

/** The sizes of hospital that facts.json tells apart: { words, blank }, `blank` being out of a hundred. */
function sizesIn(facts) {
  return Object.entries(facts).flatMap(([id, { value: blank }]) => {
    const [, under, from, to, more] = /^blanked-(?:under-(\d+)|(\d+)-to-(\d+)|(\d+)-or-more)$/.exec(id) ?? [];
    if (under) return { blank, words: `fewer than ${number(under)} people` };
    if (from) return { blank, words: `${number(from)} to ${number(to)} people` };
    return more ? { blank, words: `${number(more)} people or more` } : [];
  });
}

/** Paints a hundred people in front of a wall. Those in `out` are holes in the picture. */
function paint(canvas, { width, height, people, places, out }) {
  canvas.width = Math.round(width * devicePixelRatio);
  canvas.height = Math.round(height * devicePixelRatio);
  const pen = canvas.getContext("2d");
  pen.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  pen.fillStyle = WALL.ground;
  pen.fillRect(0, 0, width, height);
  for (let i = people.length - 1; i >= 0; i -= 1) { // those at the back first
    const who = people[i];
    const { x, y, size } = places[i];
    const at = { who, pose: who.habit, facing: who.left ? "left" : "right", edge: true, x, y, size };
    if (out.has(i)) {
      drawPerson(pen, { ...at, quiet: true, colours: WALL }); // a line around them, as around everybody
      drawPerson(pen, { ...at, quiet: true, edge: false, colours: PAPER });
    } else drawPerson(pen, { ...at, colours: WALL });
  }
}

/**
 * Where a hundred people stand in a picture, in the shape in which they are largest: { x, y, size,
 * share }, `share` being how far from its left edge, 0 to 1.
 */
function stand(width, height) {
  const tries = SHAPES.map(([columns, rows]) => {
    const pitch = width / (columns + 0.9);
    return { columns, rows, pitch, size: Math.min(pitch / ROOM.side, height / (ROOM.head + (rows - 1) * ROOM.deep)) };
  });
  const { columns, rows, pitch, size } = tries.reduce((best, next) => (next.size > best.size ? next : best));
  const deep = (height - size * ROOM.head) / (rows - 1);
  return Array.from({ length: columns * rows }, (_, i) => {
    const row = Math.floor(i / columns);
    const x = ((i % columns) + (row % 2 ? 1.15 : 0.75)) * pitch;
    return { x, y: height - size * 0.03 - row * deep, size, share: x / width };
  });
}
