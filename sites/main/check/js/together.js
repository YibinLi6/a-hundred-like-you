// Experiment 1. The desks of one region add their hidden tables together, one by one. Until the
// last one is in the sum is noise. With it the noise is gone, and what is left are the counts.

import { sayAnswer } from "../../count/say.js";
import { FEWEST_PEOPLE, answerFrom, ofHundred } from "../../kit/lib/answer.js";
import { calm, el, fill, number } from "../../ui/dom.js";
import { arrange } from "./arrange.js";
import { Cells } from "./cells.js";
import { Frames, progress, smooth, watch } from "./frames.js";
import { Grid } from "./grid.js";
import { Picture } from "./picture.js";
import { fails, relabel, wait, works } from "./press.js";
import { isNarrow, unitNow } from "./squares.js";
import { ALL, Sum } from "./sum.js";
import { Tag } from "./tag.js";
import { sayError, theRegion } from "./words.js";

/** Between two desks when several are added in one go. Slow enough to follow, and never a flicker. */
const RHYTHM = 520;
/** The field is dark for a moment before the counts come up in it. They go faster than they come. */
const QUIET = 420;
const COME = 760;
const GO = 200;

/** The letters that the picture is measured with, and how long the tables wait for them at most, in milliseconds. */
const LETTERS = ["600 20px Jost", "400 20px Atkinson"], PATIENCE = 1500;
/** The experiment can do without them, so a font that fails or never comes doesn't stop it. */
const letters = () => Promise.race([
  Promise.allSettled(LETTERS.map((font) => document.fonts.load(font))),
  new Promise((resolve) => { setTimeout(resolve, PATIENCE); }),
]);

export class Together {
  #published;
  #section;
  #parts;
  #picture;
  #grid;
  #tag;
  #at;
  #desks = [];
  #sum = null;
  #frames = new Frames((now) => this.#draw(now));

  /** Whether the sum has been complete once: from then on it is about taking desks out. */
  #seen = false;
  /** The desks taken out since then, the last one first. */
  #out = [];
  #turn = -1;
  /** Since when the sum is complete, or since when it is not any more. */
  #wholeSince = null;
  #brokenSince = null;
  #said = "";
  /** Which table was asked for last. */
  #latest;

  /**
   * :param section: the element of the experiment
   * :param published: the desks' files, a Published
   */
  constructor(section, published) {
    this.#published = published;
    this.#section = section;
    this.#parts = Object.fromEntries(["status", "next", "more", "scene", "desks", "aloud"].map((name) => [name, section.querySelector(`[data-${name}]`)]));
    this.#picture = new Picture(section.querySelector("canvas"));
    this.#tag = new Tag(this.#parts.scene);
    this.#grid = new Grid(section.querySelector("[data-grid]"), this.#tag);
    this.#parts.next.addEventListener("click", () => this.#next());
    this.#parts.more.addEventListener("click", () => this.#more());
    watch(this.#parts.scene, () => this.#fit());
    document.fonts.addEventListener("loadingdone", () => this.#fit()); // for letters that came late
  }

  /**
   * Shows one question of one region, and puts the first desk's table into the sum. If that fails,
   * the page says why, and the table that was there before still works. Every region is a website of
   * its own, so another one may be all right.
   */
  async open(regionId, questionId) {
    const { status, next, more, aloud } = this.#parts;
    const latest = (this.#latest = Symbol(questionId));
    wait(next, more);
    try {
      const [desks] = await Promise.all([this.#published.tables(regionId, questionId), letters()]);
      if (latest !== this.#latest) return;
      this.#desks = desks;
      this.region = this.#published.regions.find(({ id }) => id === regionId);
      this.question = this.#published.question(questionId);
      this.#sum = new Sum(desks.map(({ table }) => table));
      this.#forget();
      this.#people();
      this.#fit();
      this.#draw(performance.now());
      this.#move([0], true);
      works(next, more);
    } catch (error) {
      if (latest !== this.#latest) return;
      fill(status, `${sayError(error)} `, el("a", { href: "#other-tables" }, "Another region"), " may work.");
      aloud.textContent = status.textContent;
      fails(next, more);
      if (this.#sum) works(next, more);
    }
  }

  // --- What can be done -------------------------------------------------------------------------

  /** The desks, by number, whose tables are in the sum or on their way into it. */
  get #inside() {
    return [...this.#desks.keys()].filter((desk) => this.#sum.wants(desk));
  }

  get #missing() {
    return [...this.#desks.keys()].filter((desk) => !this.#sum.wants(desk));
  }

  /** The big button: the next desk in. When all are in, one out, and then the same one in again. */
  #next() {
    const missing = this.#missing;
    if (missing.length > 0) this.#move([this.#out[0] ?? missing[0]], true);
    else if (this.#wholeSince !== null) this.#move([this.#any()], false);
  }

  /** The small button: all but the last desk in, or back to the first one. */
  #more() {
    if (!this.#seen) return this.#move(this.#missing.slice(0, -1), true, RHYTHM);
    this.#forget();
    this.#move(this.#inside.filter((desk) => desk !== 0), false);
    return this.#move([0], true);
  }

  /** Any desk will do. It is another one each time, so that nobody thinks one of them is special. */
  #any() {
    this.#turn = (this.#turn + 5) % this.#desks.length;
    return this.#turn;
  }

  #forget() {
    this.#seen = false;
    this.#out = [];
    this.#turn = -1;
  }

  /** Sends desks in or out, `rhythm` milliseconds apart. It shows at once: the next press may come before the next frame. */
  #move(desks, into, rhythm = 0) {
    const now = performance.now();
    desks.forEach((desk, i) => {
      if (this.#sum.wants(desk) === into) return;
      this.#sum.move(desk, into, calm() ? now - ALL : now + i * rhythm);
      this.#out = this.#out.filter((other) => other !== desk);
      if (!into && this.#seen) this.#out.unshift(desk);
    });
    this.#grid.wait();
    this.#said = "";
    if (this.#draw(now)) this.#frames.wake();
  }

  // --- What there is to see ---------------------------------------------------------------------

  #fit() {
    const { scene, desks: list, status } = this.#parts;
    if (!this.#sum || scene.clientWidth === 0) return;
    const [width, unit] = [scene.clientWidth, unitNow()];
    const narrow = isNarrow(width, unit);
    const cells = new Cells(this.#published.catalogue, this.question, narrow ? 2 : 1);
    this.#keepRoom(status, narrow);
    this.#at = arrange({ width, height: scene.clientHeight, unit, cells, headroom: this.#grid.headroom(cells, width), desks: this.#desks.length, dpr: devicePixelRatio });
    scene.style.height = narrow ? `${this.#at.height}px` : "";
    scene.style.setProperty("--strip", `${this.#at.strip}px`);
    const { field, places, desks, room } = this.#at;
    this.#sum.sweep(places.map(({ x, y }) => (x / width) * 0.75 + ((y - field.y) / field.h) * 0.25));
    this.#picture.fit(this.#at, this.#sum);
    this.#grid.fit(this.#at, `The sum of the tables: ${this.question.question.name}, ${this.region.name}. Move from square to square with the arrow keys.`);
    [...list.children].forEach((item, desk) => {
      const { x, y } = desks[desk];
      Object.assign(item.style, { transform: `translate(${x - room.w / 2}px, ${y - room.h + 14}px)`, width: `${room.w}px`, height: `${room.h - 8}px` });
    });
    this.#said = "";
    this.#frames.wake();
  }

  /** The last words are the longest. Their room is kept free, so that the picture below never jumps. */
  #keepRoom(status, narrow) {
    const now = [...status.childNodes];
    status.style.minHeight = "";
    if (narrow) return;
    fill(status, ...this.#sentence(this.#desks.length, true));
    status.style.minHeight = `${status.offsetHeight}px`;
    status.replaceChildren(...now);
  }

  #draw(now) {
    const sum = this.#sum;
    const settled = this.#desks.filter((_, desk) => sum.phase(desk, now) === 1).length;
    const whole = settled === this.#desks.length;
    if (whole && this.#wholeSince === null) [this.#wholeSince, this.#brokenSince] = [now, null];
    if (!whole && this.#wholeSince !== null) [this.#wholeSince, this.#brokenSince] = [null, now];

    this.#picture.draw(now);
    const { clear, state } = this.#clearness(now);
    this.#section.style.setProperty("--clear", clear);
    this.#section.dataset.counts = state;
    this.#grid.show(state);
    const moving = sum.moving(now) || state === "coming" || state === "going" || (whole && state === "");
    this.#say(settled, whole, moving);
    return moving;
  }

  /** How clearly the counts show at this time: they come after a moment of quiet, and go at once. */
  #clearness(now) {
    if (this.#wholeSince !== null) {
      const come = calm() ? 1 : progress(now, this.#wholeSince + QUIET, COME);
      return { clear: smooth(come), state: come === 0 ? "" : come < 1 ? "coming" : "clear" };
    }
    const go = calm() || this.#brokenSince === null ? 1 : progress(now, this.#brokenSince, GO);
    return { clear: 1 - go, state: go < 1 ? "going" : "" };
  }

  /** The words and the numbers. They change only when there is something new to say. */
  #say(settled, whole, moving) {
    const news = `${settled} ${moving}`;
    if (this.#said === news) return;
    this.#said = news;
    this.#seen ||= whole;
    const { status, aloud } = this.#parts;
    fill(status, ...this.#sentence(settled, whole));
    if (whole) {
      const counts = this.#counts;
      this.#grid.tell(counts, (cell) => this.#aboutPeople(cell, counts));
    } else if (!moving) {
      const inside = this.#inside;
      this.#grid.tell(null, (cell) => ({ big: number(this.#sum.of(cell, inside)), lines: ["is all this square says so far. Until every desk is in, it means nothing."] }));
    }
    if (!moving && aloud.textContent !== status.textContent) aloud.textContent = status.textContent; // not once more after every change of the window
    this.#buttons(whole);
  }

  /** The people in each square, once every desk is in. */
  get #counts() {
    const all = [...this.#desks.keys()];
    return Array.from({ length: this.#sum.size }, (_, cell) => this.#sum.of(cell, all));
  }

  /** One square as people, and what the answer for everyone who started like them is. */
  #aboutPeople(cell, counts) {
    const { cells } = this.#at;
    const { who, story } = cells.tell(cell, counts[cell]);
    const alike = cells.alike(cell);
    const people = alike.reduce((total, other) => total + counts[other], 0);
    const can = alike.filter((other) => cells.counts(other)).reduce((total, other) => total + counts[other], 0);
    const { did } = this.#answer;
    const row = people < FEWEST_PEOPLE
      ? `Only ${number(people)} started out like that here. Fewer than ${FEWEST_PEOPLE} are too few for an answer.`
      : `Of the ${number(people)} who started out like that, ${number(can)} ${did}: ${ofHundred(can / people)} of 100.`;
    return { big: who, lines: [story, ...(people === 0 ? [] : [row])] };
  }

  /** What the main page would say if this region were all there is. */
  get #answer() {
    const { question, layout } = this.question;
    const answer = answerFrom(layout, this.#counts);
    const { number: of100, did } = sayAnswer(question, { ...answer, about: {}, regions: { answered: 1, asked: 1, leftOut: [] } });
    return { of100, did, people: answer.everyone.people, can: answer.everyone.can };
  }

  #sentence(settled, whole) {
    const all = this.#desks.length;
    const where = theRegion(this.region.name);
    if (whole) {
      const { of100, did, people, can } = this.#answer;
      return [
        "The last desk is in and the noise is gone. ",
        el("span", {}, `In the yellow columns, ${number(can)}\u00a0of\u00a0${number(people)}\u00a0people: `), // in one line
        el("b", { class: "t-sub" }, `${of100} of 100 ${did}.`),
      ];
    }
    if (this.#seen) {
      const out = all - settled;
      return [`${out === 1 ? "One desk is" : `${out} desks are`} out, and the sum is noise again. It is the same with any of them. Press a person to try.`];
    }
    if (settled === 0) return [`The ${all} desks in ${where} each hold a table. Every table is hidden: on its own, it is noise.`];
    if (settled === 1) return [`1 of ${all} desks in ${where} is in. This is its whole table, and it is noise.`];
    if (settled === all - 1) return [`${settled} of ${all} desks are in. One is missing, and the sum is still noise.`];
    return [`${settled} of ${all} desks in ${where} are in. Added up, their tables are still noise.`];
  }

  #buttons(whole) {
    const { next, more, desks } = this.#parts;
    const missing = this.#missing.length;
    relabel(next, whole ? "Take one away" : this.#seen ? "Put it back" : missing < 2 ? "Add the last desk" : "Add the next desk");
    relabel(more, this.#seen ? "Start again" : "All but the last");
    const goes = !this.#seen && missing < 3;
    if (goes && document.activeElement === more) next.focus({ preventScroll: true });
    more.style.visibility = goes ? "hidden" : "visible";
    [...desks.children].forEach((item, desk) => item.firstChild.setAttribute("aria-pressed", this.#sum.wants(desk)));
  }

  /** Every person is a button. The hospital's name shows only when someone points at them. */
  #people() {
    fill(this.#parts.desks, this.#desks.map(({ name }, desk) => {
      const show = () => {
        const { x, y } = this.#at.desks[desk];
        const { w, h } = this.#at.room;
        const what = this.#sum.wants(desk) ? "In the sum. Press to take it out." : "Not in the sum. Press to add it.";
        this.#tag.show({ x: x - w / 2, y: y - h + 14, w, h: h - 8 }, name, [what]);
      };
      return el("li", {}, el("button", {
        type: "button",
        "aria-label": name,
        onclick: () => { this.#move([desk], !this.#sum.wants(desk)); this.#tag.hide(); },
        onpointerenter: (event) => event.pointerType === "mouse" && show(),
        onpointerleave: () => this.#tag.hide(),
        onfocus: (event) => event.target.matches(":focus-visible") && show(),
        onblur: () => this.#tag.hide(),
      }));
    }));
  }
}
