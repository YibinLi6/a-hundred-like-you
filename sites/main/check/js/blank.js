// What the public file has to leave out. For each size of hospital there are a hundred drawn people,
// and whoever has no age and no sex in the file is cut out of the picture, down to the paper. One
// press puts them back, as a desk of the hospital's own could.

import { calm, el, fill, number } from "../../ui/dom.js";
import { cutOut } from "./cut-out.js";
import { Frames, progress, smooth, watch } from "./frames.js";
import { relabel, works } from "./press.js";

/** The people come back from left to right, one picture after the other. They go faster than they come. */
const COME = { one: 1000, step: 330 };
const GO = { one: 320, step: 60 };
/** The edge behind which they come back is soft: this wide, as a share of the picture. */
const EDGE = 0.35;

export class Blank {
  #parts;
  /** The smallest hospitals first: { words, blank, places, holes, everybody, number, move } */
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
    this.#parts = Object.fromEntries(
      ["file", "desk", "give", "yet", "sizes", "aloud"].map((name) => [name, section.querySelector(`[data-${name}]`)]),
    );
    const { give, sizes } = this.#parts;
    this.#sizes = sizesIn(facts).map((size) => ({
      ...size,
      places: [],
      holes: el("canvas"),
      everybody: el("canvas", { class: "everybody" }),
      number: el("b", { class: "t-title" }, String(size.blank)),
      move: { from: 0, to: 0, start: 0, length: 0 },
    }));
    fill(
      sizes,
      this.#sizes.map(({ words, holes, everybody, number: figure }, i) =>
        el(
          "li",
          {},
          el("span", { class: "photo", "aria-hidden": "true" }, holes, everybody),
          el("p", { class: "blanks" }, figure, " of 100 blank"),
          el("p", { class: "size" }, el("span", { class: i > 0 && "ears" }, "Hospitals with "), words),
        ),
      ),
    );
    watch(sizes, () => this.#paint());
    give.addEventListener("click", () => this.#press());
    works(give);
  }

  /** Puts everybody back into the pictures, or takes them out again. */
  #press() {
    this.#work(true);
    this.#back = !this.#back;
    const { file, desk, give, yet, aloud } = this.#parts;
    file.classList.toggle("off", this.#back);
    desk.classList.toggle("off", !this.#back);
    relabel(give, give.dataset[this.#back ? "again" : "first"]);
    yet.hidden = !this.#back;
    aloud.textContent = (this.#back ? desk : file).textContent;
    const { one, step } = this.#back ? COME : GO;
    const now = performance.now();
    this.#sizes.forEach((size, i) => {
      size.move = {
        from: this.#at(size, now),
        to: this.#back ? 1 : 0,
        start: now + i * step,
        length: calm() ? 0 : one,
      };
    });
    this.#frames.wake();
  }

  /** How far the people are back in one picture: 0 to 1. */
  #at({ move: { from, to, start, length } }, now) {
    return from + (to - from) * smooth(progress(now, start, length));
  }

  #draw(now) {
    for (const size of this.#sizes) {
      const at = this.#at(size, now),
        back = at * (1 + EDGE);
      size.everybody.style.setProperty("--back", back);
      // The number is always how many are still blank: whoever the middle of the edge has not reached.
      // As long as the picture isn't painted, nobody has a place in it and nobody goes, or the number would jump back up with the paint.
      size.number.textContent =
        size.places.length === 0
          ? at < 1
            ? size.blank
            : 0
          : size.places.filter(({ blank, share }) => blank && share > back - EDGE / 2).length;
    }
    return this.#sizes.some((size) => this.#at(size, now) !== size.move.to);
  }

  #paint() {
    if (this.#sizes[0].holes.clientWidth === 0) return;
    this.#todo = [
      ...this.#sizes.map((size, i) => () => {
        [size.places] = cutOut(size.holes, [size.blank], { seed: i });
      }),
      ...this.#sizes.map((size, i) => () => {
        cutOut(size.everybody, [size.blank], { seed: i, everybody: true });
      }),
    ];
    this.#work();
  }

  /** Paints one picture after the other, with room for everything else in between, or all that are left. */
  #work(all = false) {
    clearTimeout(this.#later);
    do this.#todo.shift()?.();
    while (all && this.#todo.length > 0);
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
