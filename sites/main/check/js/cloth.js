// The numbers of all regions as one piece of cloth: a band for each region, a strip for each
// question, and one tiny square for each number. The knee is its left half, the hip its right half.

import { el, fill } from "../../ui/dom.js";
import { watch } from "./frames.js";
import { Grid } from "./grid.js";
import { Tag } from "./tag.js";

/** A square before anything is counted, and its colour from so many people on. */
const EMPTY = "#EDB21C";
const SHADES = [
  [100, "#1D1B2E"],
  [10, "#C22A17"],
  [1, "#EE7A24"],
  [0, "#FFF1CC"],
];
/** A number that differs gets a ring, so that it can be found among all the others. */
const WRONG = { colour: "#1A5595", halo: "#FFFFFF", radius: 11, line: 5 };
/** At least this much room between two bands, and between two strips, in pixels. */
const GAP = { bands: 5, strips: 1 };

export class Cloth {
  #node;
  #canvas = el("canvas", { "aria-hidden": "true" });
  #names = el("ul", { class: "bands", "aria-hidden": "true" });
  #grid;
  #questions;
  #regions;
  #explain;
  #shown = new Map(); // "london knee-kneel" > { counts, wrong }
  #at;

  /**
   * :param node: the element to fill
   * :param questions: what the strips are, each { id, joint, size }, the joints one after the other
   * :param regions: what the bands are, each { id, name }
   * :param explain: (question, region) => { big, lines }, the words about one block
   */
  constructor(node, { questions, regions, explain }) {
    this.#node = node;
    this.#questions = questions;
    this.#regions = regions;
    this.#explain = (block) =>
      explain(questions[block % questions.length], regions[Math.floor(block / questions.length)]);
    const blocks = el("div");
    node.append(this.#canvas, this.#names, blocks);
    this.#grid = new Grid(blocks, new Tag(node));
    watch(node, () => this.#fit());
  }

  /** What the colours mean, from the lightest to the darkest. */
  static legend() {
    const from = [...SHADES].reverse();
    return from.map(([people, colour], i) => {
      const next = from[i + 1]?.[0];
      const words =
        next === undefined ? `${people} or more` : next - people === 1 ? `${people}` : `${people} to ${next - 1}`;
      return el("span", { class: "shade" }, el("i", { style: { background: colour } }), words);
    });
  }

  /** Shows what was counted for one question in one region. `wrong` lists the squares that differ. */
  show(question, region, counts, wrong) {
    this.#shown.set(`${region} ${question}`, { counts, wrong });
    this.#draw(
      this.#questions.findIndex(({ id }) => id === question),
      this.#regions.findIndex(({ id }) => id === region),
    );
  }

  /** Once everything is counted: what can be said about each block, and rings around what differs. */
  finish() {
    if (!this.#at) return; // the browser has drawn nothing yet. When it does, #fit says it all
    this.#grid.tell(null, this.#explain);
    this.#rings();
  }

  #fit() {
    const { clientWidth, clientHeight } = this.#node;
    if (clientWidth === 0) return;
    const dpr = devicePixelRatio;
    const style = getComputedStyle(this.#node);
    const [left, above, middle] = ["--names", "--above", "--middle"].map((name) =>
      Math.round(inPixels(style.getPropertyValue(name)) * dpr),
    );
    const width = Math.floor(clientWidth * dpr);
    const height = Math.floor(clientHeight * dpr);
    const half = Math.floor((width - left - middle) / 2);
    const line = Math.floor(height / this.#regions.length); // from one band to the next
    const joints = [...new Set(this.#questions.map(({ joint }) => joint))].map((joint) =>
      this.#questions.filter((question) => question.joint === joint),
    );
    const square = largest(
      joints.map((own) => own.map(({ size }) => size)),
      half,
      line - above - GAP.bands * dpr,
      GAP.strips * dpr,
    );
    const blocks = joints.flatMap((own, i) =>
      spread(
        own.map(({ size }) => size),
        square,
        left + i * (half + middle),
        half,
      ),
    );
    this.#at = { square, blocks, line, above, dpr };
    Object.assign(this.#canvas, { width, height });
    this.#label();
    this.#questions.forEach((_, q) => this.#regions.forEach((__, r) => this.#draw(q, r)));
    this.#rings();
  }

  /** The names of the bands, and an element over each block that can be pointed at or focused. */
  #label() {
    const {
      square: { rows, w, h },
      blocks,
      line,
      above,
      dpr,
    } = this.#at;
    fill(
      this.#names,
      this.#regions.map(({ name }, r) =>
        el("li", { style: { top: `${(r * line) / dpr}px`, height: `${(above || rows * h) / dpr}px` } }, name),
      ),
    );
    const [columns, bands] = [this.#questions.length, this.#regions.length];
    const cells = {
      columns,
      rows: bands,
      place: (block) => ({ column: block % columns, row: Math.floor(block / columns) }),
      at: (column, row) =>
        column < 0 || column >= columns || row < 0 || row >= bands ? undefined : row * columns + column,
      alike: (block) => [block],
      counts: () => false,
    };
    const places = this.#regions.flatMap((_, r) =>
      blocks.map(({ x, first }, q) => {
        const last = first + this.#questions[q].size - 1;
        const [from, to] = [Math.floor(first / rows), Math.floor(last / rows)];
        const [top, bottom] = from === to ? [first % rows, last % rows] : [0, rows - 1];
        return {
          x: (x + from * w) / dpr,
          y: (r * line + above + top * h) / dpr,
          w: ((to - from + 1) * w) / dpr,
          h: ((bottom - top + 1) * h) / dpr,
        };
      }),
    );
    this.#grid.fit(
      { cells, places, heads: [], gap: 3, deep: 0, figures: 0 },
      "All numbers. Each row is a region, each column a question. Move with the arrow keys.",
    );
    this.#grid.tell(null, this.#explain);
  }

  #draw(q, r) {
    if (!this.#at) return;
    const pen = this.#canvas.getContext("2d");
    const {
      square: { w, h },
    } = this.#at;
    const known = this.#shown.get(`${this.#regions[r].id} ${this.#questions[q].id}`);
    for (let cell = 0; cell < this.#questions[q].size; cell += 1) {
      const { x, y } = this.#squareAt(q, r, cell);
      pen.fillStyle = known ? SHADES.find(([from]) => known.counts[cell] >= from)[1] : EMPTY;
      pen.fillRect(x, y, w, h);
    }
  }

  #rings() {
    const pen = this.#canvas.getContext("2d");
    const {
      square: { w, h },
      dpr,
    } = this.#at;
    this.#questions.forEach(({ id }, q) =>
      this.#regions.forEach((region, r) => {
        for (const cell of this.#shown.get(`${region.id} ${id}`)?.wrong ?? []) {
          const { x, y } = this.#squareAt(q, r, cell);
          for (const [colour, line] of [
            [WRONG.halo, WRONG.line + 4],
            [WRONG.colour, WRONG.line],
          ]) {
            pen.strokeStyle = colour;
            pen.lineWidth = line * dpr;
            pen.beginPath();
            pen.arc(x + w / 2, y + h / 2, WRONG.radius * dpr, 0, 2 * Math.PI);
            pen.stroke();
          }
        }
      }),
    );
  }

  #squareAt(q, r, cell) {
    const {
      square: { rows, w, h },
      blocks,
      line,
      above,
    } = this.#at;
    const { x, first } = blocks[q];
    return { x: x + Math.floor((first + cell) / rows) * w, y: r * line + above + ((first + cell) % rows) * h };
  }
}

/** A length from the style sheet, such as "9rem", in pixels. */
const inPixels = (length) =>
  parseFloat(length) *
  (length.trim().endsWith("rem") ? parseFloat(getComputedStyle(document.documentElement).fontSize) : 1);

/**
 * Puts blocks of squares one after the other into columns. A block that is larger than a column
 * starts a new one. Smaller ones follow each other, like the last lines of a page.
 *
 * :return: { starts, strips, columns }: the first square of each block, which strip it is in, and how
 *   many columns all of them need
 */
function pack(sizes, rows) {
  let next = 0;
  let strip = -1;
  const starts = [];
  const strips = [];
  sizes.forEach((size, i) => {
    if (size >= rows || sizes[i - 1] >= rows) {
      next = Math.ceil(next / rows) * rows;
      strip += 1;
    }
    starts.push(next);
    strips.push(Math.max(0, strip));
    next += size;
  });
  return { starts, strips, columns: Math.ceil(next / rows) };
}

/** The largest squares with which the blocks of every joint fit into their half: { rows, w, h }. */
function largest(joints, half, high, gap) {
  let best = { area: 0, rows: Math.max(1, high), w: 1, h: 1 };
  for (let rows = 4; rows <= Math.max(4, high); rows += 1) {
    const h = Math.floor(high / rows);
    if (h < 1) break;
    const needed = joints.map((sizes) => pack(sizes, rows));
    const w = Math.min(
      ...needed.map(({ columns, strips }) => Math.floor((half - strips.at(-1) * gap) / columns)),
      Math.floor(h * 1.7),
    );
    const area = w * h;
    if (w >= 1 && h <= w * 1.7 && area > best.area) best = { area, rows, w, h };
  }
  return best;
}

/** Where the blocks of one joint stand. Its strips fill the half from edge to edge. */
function spread(sizes, { rows, w }, left, half) {
  const { starts, strips, columns } = pack(sizes, rows);
  const spare = (half - columns * w) / Math.max(1, strips.at(-1));
  return starts.map((first, i) => ({ first, x: left + Math.round(strips[i] * spare) }));
}
