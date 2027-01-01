// Experiment 2. One number in one desk's table is changed on its way to the page, and the page counts
// again with the code of the main page. The change is made in this browser only. The desk's file on
// its website stays as it is.

import { Count } from "../../count/count.js";
import { sayFigure, sayRegion } from "../../count/say.js";
import { drawPerson, SCENES, SvgPen } from "../../crowd/draw.js";
import { sha256, toTableFile } from "../../kit/lib/bytes.js";
import { PlainError } from "../../kit/lib/plain-error.js";
import { el, fill, number } from "../../ui/dom.js";
import { Cells } from "./cells.js";
import { GOAL, VISITOR } from "./example.js";
import { watch } from "./frames.js";
import { Grid } from "./grid.js";
import { fails, relabel, wait, works } from "./press.js";
import { Published, SITE } from "./published.js";
import { FULL } from "./scale.js";
import { isNarrow, squares, unitNow } from "./squares.js";
import { capital, sayNobody, sayOthers, sayRegions, theRegion } from "./words.js";

/** The first desk shown. Any of the others can be chosen. */
const FIRST_REGION = "london";
const COLOURS = {
  ground: "#8F1D22",
  ink: "#FFF6E0",
  accent: "#F9C22E",
  quiet: "#6B1217",
  shade: SCENES.chair.shade,
  wear: ["#FFF6E0", "#F9C22E", "#F4A9BC", "#1D1B2E"],
};
/** All that stands on a large screen besides the squares, in pixels at the normal text size. */
const AROUND = 610;
const FIGURE = { width: 96, height: 150, size: 128 };

export class Change {
  #parts;
  #grid;
  #cells;
  #published;
  #files = new Map();
  /** Every desk by its code: { name, region }. */
  #desks;
  /** The latest count of the files as they are published. */
  #before;
  /** The desk on show, with its region, and the cell that was changed, or null. */
  #desk;
  #changed = null;
  /** The name of the desk whose table is on its way, or null. And what to say if it could not be had. */
  #coming = null;
  #sorry = "";
  #turn = 0;
  /** The size the squares have now, so that they are only made again when it is another. */
  #size;

  /**
   * :param section: the element of the experiment
   * :param prints: the part below it that shows the two fingerprints
   */
  constructor(section, prints) {
    const find = (within, names) => names.map((name) => [name, within.querySelector(`[data-${name}]`)]);
    this.#parts = Object.fromEntries([
      ...find(section, ["status", "change", "desk", "squares", "grid", "number", "before", "now", "nine", "aloud"]),
      ...find(prints, ["published", "found"]),
    ]);
    this.#grid = new Grid(
      this.#parts.grid,
      { show: (_, words) => fill(this.#parts.number, words), hide: () => fill(this.#parts.number, this.#sayNumber()) },
      (cell) => this.#press(cell),
    );
    this.#parts.change.addEventListener("click", () => this.#press(this.#changed ?? this.#any()));
    this.#parts.desk.addEventListener("change", async () => {
      if (await this.#choose(this.#parts.desk.value)) this.#speak();
    });
    watch(this.#parts.squares, () => this.#fit());
    addEventListener("resize", () => this.#fit()); // the squares also depend on the window's height
  }

  async open() {
    this.#published = await Published.open({ fetch: this.#fetch });
    const first = await Count.open({ base: SITE.href, fetch: this.#fetch });
    const desks = await first.desks();
    this.#before = await this.#recount(first);
    const isIn = new Map(this.#before.regions.map(({ id, ok }) => [id, ok]));
    const usable = desks.filter(({ region }) => isIn.get(region));
    if (usable.length === 0) throw new PlainError(sayNobody(this.#before.regions));

    // Only now is there something to choose from. Whoever chose earlier would choose before anything is here.
    this.#desks = new Map(desks.map((desk) => [desk.code, desk]));
    fill(
      this.#parts.desk,
      this.#published.regions.map(({ id, name }) =>
        el(
          "optgroup",
          { label: name },
          desks
            .filter(({ region }) => region === id)
            .map(({ code, name: desk }) => el("option", { value: code }, desk)),
        ),
      ),
    );
    this.#figures();
    await this.#choose((usable.find(({ region }) => region === FIRST_REGION) ?? usable[0]).code);
    if (this.#sorry) this.#speak();
  }

  /**
   * Fetches a file once and hands out copies. The file with the changed number is put together
   * afresh each time, the way it would arrive if somebody had changed it on the way.
   */
  #fetch = async (address) => {
    if (!this.#files.has(address)) {
      this.#files.set(
        address,
        fetch(address, { credentials: "omit", referrerPolicy: "no-referrer" })
          .then(async (response) => {
            if (!response.ok) throw new Error(`${address} answered ${response.status}`);
            return new Uint8Array(await response.arrayBuffer());
          })
          .catch((error) => {
            this.#files.delete(address); // so that the next count tries again
            throw error;
          }),
      );
    }
    const bytes = (await this.#files.get(address)).slice();
    if (this.#changed !== null) {
      // The desk would publish it like this in both places: on its own website, and in the region's file.
      if (address === this.#desk.bundle)
        bytes.set(toTableFile(this.#table), (this.#desk.place * bytes.length) / this.#desk.of);
      if (address === this.#desk.address) bytes.set(toTableFile(this.#table));
    }
    return new Response(bytes);
  };

  /** The desk's table as it is on show: as published, or with one person more in one square. */
  get #table() {
    const table = this.#desk.table.slice();
    if (this.#changed !== null) table[this.#changed] = (table[this.#changed] + 1) % FULL;
    return table;
  }

  // --- What can be done -------------------------------------------------------------------------

  /**
   * Shows another desk. On a slow line its table takes a while, and until it is here no other one stands under its
   * name. Whoever chooses again meanwhile gets the last one. If a table can't be had, the one before comes back.
   *
   * :return: false if the visitor has gone on meanwhile
   */
  async #choose(code) {
    const { desk, change, status, number: line } = this.#parts;
    const turn = (this.#turn += 1);
    const { name, region: regionId } = this.#desks.get(code);
    const region = this.#published.regions.find(({ id }) => id === regionId);
    desk.value = code;
    this.#changed = null;
    this.#sorry = "";
    this.#expect(name);
    wait(change);

    const tables = await this.#published.tables(region.id, GOAL).catch(() => null);
    if (turn !== this.#turn) return false;
    if (tables) {
      const place = tables.findIndex((table) => table.code === code);
      this.#desk = {
        ...tables[place],
        region,
        place,
        of: tables.length,
        bundle: `${region.origin}/bundles/${GOAL}.bin`,
      };
    } else {
      const before = this.#desk ? `, so this is still the one of ${this.#desk.name}` : "";
      this.#sorry = `The table of ${name} can't be loaded right now${before}. Choose another hospital, or try again in a minute.`;
      fails(change); // a press meanwhile was meant for this one
    }
    desk.value = this.#desk?.code ?? "";
    if (!this.#desk) {
      // the page has just opened, and there is none before this one
      status.textContent = this.#sorry;
      fill(line);
      return true;
    }
    this.#coming = null;
    this.#parts.squares.classList.remove("coming");
    if (!this.#size) this.#fit();
    works(change);
    return this.#show();
  }

  /** While a table is on its way, nothing of the one before may stand there. */
  #expect(name) {
    const { squares, number: line } = this.#parts;
    this.#coming = name;
    squares.classList.add("coming");
    this.#tellCount(this.#before);
    fill(line, this.#sayNumber());
    this.#showPrints();
  }

  /** Changes a square, or puts it back if it is the changed one. */
  async #press(cell) {
    this.#sorry = "";
    this.#changed = this.#changed === cell ? null : cell;
    if (await this.#show()) this.#speak();
  }

  #any() {
    return Math.floor(Math.random() * this.#desk.table.length);
  }

  // --- What there is to see ---------------------------------------------------------------------

  #fit() {
    const around = this.#parts.squares;
    const width = around.clientWidth;
    if (!this.#desk || width === 0) return;
    const unit = unitNow();
    const narrow = isNarrow(width, unit);
    this.#cells = new Cells(this.#published.catalogue, this.#published.question(GOAL), narrow ? 2 : 1);
    const free = (innerHeight / unit - AROUND) / this.#cells.rows;
    const pitchY = (narrow ? 17 : Math.min(34, Math.max(20, free))) * unit;
    const size = `${width} ${pitchY}`;
    if (size === this.#size) return;
    this.#size = size;
    const at = {
      cells: this.#cells,
      ...squares({ cells: this.#cells, width, pitchY, strip: 0, unit, dpr: devicePixelRatio }),
      heads: [],
    };
    around.style.height = `${at.field.h}px`;
    this.#grid.fit(
      at,
      "The desk's table. Move from square to square with the arrow keys, and press Enter to add one person.",
    );
    this.#draw();
  }

  #draw() {
    const table = this.#table;
    this.#grid.paint(table);
    this.#grid.mark(this.#changed);
    this.#tell(table);
  }

  #tell(table) {
    this.#grid.tell(null, (cell) => ({
      big:
        cell === this.#changed
          ? this.#sayNumber()
          : `This square says ${number(table[cell])}. Press it to add one person.`,
      lines: [],
    }));
  }

  /** What the line under the table says while no square is pointed at. */
  #sayNumber() {
    if (this.#coming !== null) return `The table of ${this.#coming} is on its way.`;
    if (this.#changed === null) return `Nothing is changed. ${this.#sayMissing() || "All nine regions are in."}`;
    return `One square said ${number(this.#desk.table[this.#changed])}. Now it says ${number(this.#table[this.#changed])}.`;
  }

  /** The regions that can't be reached although nobody changed anything, or "". */
  #sayMissing() {
    return this.#before.regions
      .filter(({ ok }) => !ok)
      .map(sayRegion)
      .join(" ");
  }

  /** Counts again and shows what came out. False if the visitor has gone on meanwhile. */
  async #show() {
    const turn = (this.#turn += 1);
    const { change } = this.#parts;
    const desk = this.#desk;
    this.#draw();
    relabel(change, this.#changed === null ? "Change one for me" : "Put it back");
    const result = await this.#recount();
    const [was, is] = await Promise.all([sha256(toTableFile(desk.table)), sha256(toTableFile(this.#table))]);
    if (turn !== this.#turn) return false;

    if (this.#changed === null) this.#before = result;
    this.#tellCount(result);
    this.#showPrints(was, is);
    this.#tell(this.#table); // which regions are in may have changed as well
    return true;
  }

  /** The two fingerprints. As long as there are none, there is no line for them either. */
  #showPrints(was = "", is = "") {
    for (const [node, print] of [
      [this.#parts.published, was],
      [this.#parts.found, is],
    ]) {
      node.textContent = print;
      node.closest("div").hidden = print === "";
    }
  }

  /** What a count came to, next to the one of the files as they are published, and who is in it. */
  #tellCount(result) {
    const { status, before, now, nine } = this.#parts;
    const out = result.regions.filter(({ ok }) => !ok);
    if (this.#changed === null) {
      status.textContent =
        this.#sorry ||
        "What if a desk is wrong, or missing? Press the button, and one person more is added to one square of this desk's table. Or press a square yourself.";
    } else {
      fill(
        status,
        out.map((region) => `${sayRegion(region)} `),
        `${sayOthers(result.regions.length - out.length)} A missing desk does the same.`,
      );
    }
    fill(before, this.#sayCount(this.#before));
    fill(now, this.#sayCount(result));
    now.parentElement.classList.toggle("idle", this.#changed === null);
    for (const item of nine.children) {
      const isOut = out.some(({ id }) => id === item.dataset.region);
      item.classList.toggle("out", isOut);
      const stamp = item.querySelector("small");
      stamp.textContent = isOut ? "left out" : "in";
      stamp.className = isOut ? "stamp" : "ears";
    }
  }

  /** Says to a screen reader what came of something the visitor did. */
  #speak() {
    const { status, aloud } = this.#parts;
    const isAsPublished = this.#changed === null && !this.#sorry;
    aloud.textContent = !isAsPublished
      ? status.textContent
      : `The number is as published. ${this.#sayMissing() || `${capital(theRegion(this.#desk.region.name))} is in, with the other eight regions.`}`;
  }

  /** What the main page would tell our example visitor from these files. */
  async #recount(open) {
    const count = open ?? (await Count.open({ base: SITE.href, fetch: this.#fetch }));
    const { regions } = await count.table(GOAL);
    const { steps, chosen, everyone } = count.answer(GOAL, VISITOR);
    const group = steps[chosen] ?? everyone;
    return { regions, figure: sayFigure(group), people: group.people };
  }

  #sayCount({ regions, figure, people }) {
    const left = regions.filter(({ ok }) => ok).length;
    if (left === 0) return [el("b", { class: "t-title" }, "No answer"), el("span", {}, "without any region")];
    return [
      el("b", { class: "t-title" }, figure),
      el("span", {}, `from ${number(people)} people in ${sayRegions(left)}`),
    ];
  }

  /** One of our people for each region. Whoever is left out becomes a shadow. */
  #figures() {
    fill(
      this.#parts.nine,
      this.#before.regions.map(({ id, name }, i) =>
        el(
          "li",
          { dataset: { region: id } },
          el("span", { class: "both" }, figure(i, false), figure(i, true), el("small", { class: "ears" }, "in")),
          el("b", {}, name),
        ),
      ),
    );
  }
}

function figure(i, quiet) {
  const pen = new SvgPen(FIGURE.width, FIGURE.height);
  drawPerson(pen, {
    who: i * 7 + 12,
    pose: quiet ? "stand" : "handUp",
    x: FIGURE.width / 2,
    y: FIGURE.height - 4,
    size: FIGURE.size,
    colours: COLOURS,
    quiet,
  });
  return el("img", {
    class: quiet ? "shadow" : "here",
    src: `data:image/svg+xml,${encodeURIComponent(pen.toString())}`,
    width: FIGURE.width,
    height: FIGURE.height,
    alt: "",
  });
}
