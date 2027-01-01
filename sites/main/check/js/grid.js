// The squares of a table, as elements that can be read, pointed at, pressed and walked through with
// the arrow keys. In the first experiment they lie over a drawn picture, square on square.

import { el, fill } from "../../ui/dom.js";
import { inSquare, inWords, isFew } from "../../ui/few.js";
import { colourOf } from "./scale.js";

const STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** The words over a block of columns. */
const headOf = (text, style, first = false) =>
  el("div", { role: "columnheader", class: first && "first", style }, el("span", {}, text));

export class Grid {
  #node;
  #heads = el("div", { class: "heads", role: "row" });
  #frame = el("div", { class: "alike", "aria-hidden": "true", hidden: true });
  #cells = [];
  #current = 0;
  #at;
  #tag;
  #press;
  #explain = null;

  /**
   * :param node: the element that becomes the grid
   * :param tag: where the words about a square go: a Tag, or anything with its `show` and `hide`
   * :param press: called with the cell somebody presses, by pointer or with Enter
   */
  constructor(node, tag, press = null) {
    this.#node = node;
    this.#tag = tag;
    this.#press = press;
    node.classList.add("grid");
    node.setAttribute("role", "grid");
    node.after(this.#frame);
    const cellOf = ({ target }) => this.#cells.indexOf(target.closest("[role=gridcell]"));
    this.#node.addEventListener("pointerover", (event) => event.pointerType === "mouse" && this.#point(cellOf(event)));
    this.#node.addEventListener("pointerleave", () => this.#point(this.#focused));
    this.#node.addEventListener("focusin", (event) => this.#point(cellOf(event)));
    this.#node.addEventListener("focusout", () => this.#point(-1));
    this.#node.addEventListener("keydown", (event) => this.#walk(event));
    if (press)
      this.#node.addEventListener("click", (event) => {
        if (cellOf(event) >= 0) press(cellOf(event));
      });
  }

  /** How high the words over the blocks are, if all squares together are this wide. */
  headroom(cells, width) {
    fill(
      this.#heads,
      cells.heads.map(({ text, span }) => headOf(text, { width: `${(span * width) / cells.columns}px` })),
    );
    this.#node.append(this.#heads);
    return Math.max(0, ...[...this.#heads.children].map(({ offsetHeight }) => offsetHeight));
  }

  /** Puts one element on every square. `at` is the arrangement. */
  fit(at, label) {
    this.#at = at;
    const { cells, places } = at;
    this.#node.setAttribute("aria-label", label);
    this.#current = Math.min(this.#current, places.length - 1);
    this.#cells = places.map(({ x, y, w, h }, cell) =>
      el("div", {
        role: "gridcell",
        class: cells.counts(cell) && "counts",
        tabindex: cell === this.#current ? 0 : -1,
        style: { transform: `translate(${x}px, ${y}px)`, width: `${w}px`, height: `${h}px` },
      }),
    );
    const rows = Array.from({ length: cells.rows }, (_, row) =>
      el(
        "div",
        { role: "row" },
        Array.from({ length: cells.columns }, (_, column) => this.#cells[cells.at(column, row)]),
      ),
    );
    fill(
      this.#heads,
      at.heads.map(({ text, x, y, w, h }) =>
        headOf(text, { transform: `translate(${x}px, ${y}px)`, width: `${w}px`, height: `${h}px` }, x === 0),
      ),
    );
    for (const [name, value] of Object.entries({ figure: at.figures, gap: at.gap, deep: at.deep })) {
      this.#node.style.setProperty(`--${name}`, `${value}px`);
    }
    fill(this.#node, at.heads.length > 0 && this.#heads, rows);
  }

  /**
   * Takes the numbers in, now that nothing moves any more.
   *
   * :param counts: the people in each square, or null while the sum is noise
   * :param explain: (cell) => { big, lines }, the words about one square
   */
  tell(counts, explain) {
    this.#explain = explain;
    this.#cells.forEach((node, cell) => {
      node.textContent = counts?.[cell] ? inSquare(counts[cell]) : "";
      node.classList.toggle("few", isFew(counts?.[cell]));
      // Whoever reads through the page without the arrow keys hears this, until somebody asks about the square.
      if (isFew(counts?.[cell])) node.setAttribute("aria-label", inWords(counts[cell]));
      else node.removeAttribute("aria-label");
      node.style.opacity = counts ? Math.min(1, 0.8 + counts[cell] / 200) : 1;
    });
    this.#name(this.#current);
    this.#point(this.#focused);
  }

  /** Gives the squares the colours of these numbers, where no picture does it. */
  paint(values) {
    this.#cells.forEach((node, cell) => {
      node.style.background = colourOf(values[cell]);
    });
  }

  /** Puts a mark on one square, or on none. */
  mark(marked) {
    this.#cells.forEach((node, cell) => node.classList.toggle("marked", cell === marked));
  }

  /** While the numbers change nothing can be said about a square, until `tell` comes again. */
  wait() {
    this.#explain = null;
    this.#point(-1);
  }

  /** How the counts show: "" not at all, "coming" or "going" in a sweep, "clear". */
  show(state) {
    this.#node.className = `grid ${state}`;
  }

  get #focused() {
    return this.#cells.indexOf(document.activeElement);
  }

  #name(cell) {
    const { big, lines } = this.#explain(cell);
    this.#cells[cell].setAttribute("aria-label", [big, ...lines].join(" "));
  }

  /** Marks a square and the others of its row that belong to it, and says what they are. */
  #point(cell) {
    this.#node.querySelector(".at")?.classList.remove("at");
    const none = cell < 0 || !this.#explain;
    this.#frame.hidden = none;
    if (none) return this.#tag.hide();
    const { places, cells, gap } = this.#at;
    const alike = cells.alike(cell).map((other) => places[other]);
    const [first, last] = [alike[0], alike.at(-1)];
    Object.assign(this.#frame.style, {
      transform: `translate(${first.x - gap}px, ${first.y - gap}px)`,
      width: `${last.x + last.w - first.x + gap * 2}px`,
      height: `${first.h + gap * 2}px`,
    });
    this.#cells[cell].classList.add("at");
    const { big, lines } = this.#explain(cell);
    return this.#tag.show({ ...first, w: last.x + last.w - first.x }, big, lines);
  }

  #walk(event) {
    if (this.#press && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      return this.#press(this.#current);
    }
    const { cells } = this.#at;
    const { column, row } = cells.place(this.#current);
    const [right, down] = STEPS[event.key] ?? [];
    const to =
      right !== undefined
        ? cells.at(column + right, row + down)
        : event.key === "Home"
          ? cells.at(0, row)
          : event.key === "End"
            ? cells.at(cells.columns - 1, row)
            : undefined;
    if (to === undefined) return undefined;
    event.preventDefault();
    this.#cells[this.#current].tabIndex = -1;
    this.#current = to;
    this.#cells[to].tabIndex = 0;
    if (this.#explain) this.#name(to);
    return this.#cells[to].focus();
  }
}
