// Experiment 1. The desks of one region add their hidden tables together, one by one. Until the
// last one is in the sum is noise. With it the noise is gone, and what is left are the counts.
//
// The region has all these tables in one file, and the page has its fingerprint. But a table goes into the sum only once the
// desk itself has sent the same one from its own address. The next desk is asked in advance, so that nobody waits for that.

import { sayAnswer, sayFigure } from "../../count/say.js";
import { FEWEST_PEOPLE, answerFrom, ofHundred } from "../../kit/lib/answer.js";
import { calm, el, fill, number } from "../../ui/dom.js";
import { inWords, isFew } from "../../ui/few.js";
import { arrange } from "./arrange.js";
import { Cells } from "./cells.js";
import { Frames, watch } from "./frames.js";
import { Grid } from "./grid.js";
import { Picture } from "./picture.js";
import { fails, relabel, wait, works } from "./press.js";
import { isNarrow, unitNow } from "./squares.js";
import { ALL, Sum } from "./sum.js";
import { Tag } from "./tag.js";
import { capital, sayError, theRegion } from "./words.js";

/** Between two desks when several are added in one go. Slow enough to follow, and never a flicker. */
const RHYTHM = 520;
/** So long a desk may take to send its table, in milliseconds. */
const LATE = 8000;

/** The letters that the picture is measured with, and how long the tables wait for them at most, in milliseconds. */
const LETTERS = ["600 20px Jost", "400 20px Atkinson"],
  PATIENCE = 1500;
/** The experiment can do without them, so a font that fails or never comes doesn't stop it. */
const letters = () =>
  Promise.race([
    Promise.allSettled(LETTERS.map((font) => document.fonts.load(font))),
    new Promise((resolve) => {
      setTimeout(resolve, PATIENCE);
    }),
  ]);

/** How high the words and buttons at the lower edge of a phone are, with the longest words that they have before the last desk is in. */
const FOOT = 170;
/** How much of the scene a phone shows between the title and those, as long as nobody scrolls. */
const inSight = (scene, unit) =>
  document.documentElement.clientHeight - (scene.getBoundingClientRect().top + scrollY) - FOOT * unit;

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

  /** What came of asking each desk at its own address, by number: "asked", "same", "other" or "missing". */
  #sent = new Map();
  /** The desks that join as soon as their table is here, by number, and when at the earliest, in the time of the frames. */
  #coming = new Map();
  /** The desks that should have joined, and didn't send the table for it. */
  #without = new Set();
  /** The desks that have joined, the last one last. */
  #joined = [];

  /** Whether the sum has been complete once: from then on it is about taking desks out. */
  #seen = false;
  /** The desks taken out since then, the last one first. */
  #out = [];
  #turn = -1;
  /** Whether every table lies on the field. */
  #whole = false;
  #said = "";
  /** Which table was asked for last. */
  #latest;
  /** Whether somebody has pressed something here, or chosen another table. The first one comes by itself, and whoever listens should not hear it in the middle of another sentence. */
  #isAsked = false;

  /**
   * :param section: the element of the experiment
   * :param published: the desks' files, a Published
   */
  constructor(section, published) {
    this.#published = published;
    this.#section = section;
    this.#parts = Object.fromEntries(
      ["status", "asked", "says", "next", "more", "scene", "desks", "aloud"].map((name) => [
        name,
        section.querySelector(`[data-${name}]`),
      ]),
    );
    this.#picture = new Picture(section.querySelector("canvas"));
    this.#tag = new Tag(this.#parts.scene);
    this.#grid = new Grid(section.querySelector("[data-grid]"), this.#tag);
    section.addEventListener(
      "click",
      () => {
        this.#isAsked = true;
      },
      true,
    );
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
    this.#isAsked ||= this.#latest !== undefined;
    const latest = (this.#latest = Symbol(questionId));
    wait(next, more);
    try {
      const [desks] = await Promise.all([this.#published.tables(regionId, questionId), letters()]);
      if (latest !== this.#latest) return;
      this.#desks = desks;
      this.region = this.#published.regions.find(({ id }) => id === regionId);
      this.question = this.#published.question(questionId);
      this.#sum = new Sum(desks.map(({ table }) => table));
      for (const known of [this.#sent, this.#coming, this.#without]) known.clear();
      this.#joined = [];
      this.#forget();
      this.#people();
      this.#fit();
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
    return [...this.#desks.keys()].filter((desk) => this.#wants(desk));
  }

  /** Those that didn't send their table come last. */
  get #missing() {
    const missing = [...this.#desks.keys()].filter((desk) => !this.#wants(desk));
    return [false, true].flatMap((failed) => missing.filter((desk) => this.#without.has(desk) === failed));
  }

  #wants(desk) {
    return this.#sum.wants(desk) || this.#coming.has(desk);
  }

  /** The big button: the next desk in. When all are in, one out, and then the same one in again. */
  #next() {
    const missing = this.#missing;
    if (missing.length > 0) this.#move([this.#out[0] ?? missing[0]], true);
    else if (this.#whole) this.#move([this.#any()], false);
  }

  /** The small button: all but the last desk in, or back to the first one. */
  #more() {
    if (!this.#seen) {
      const missing = this.#missing.sort((one, other) => one - other);
      return this.#move(missing.slice(0, -1), true, RHYTHM);
    }
    this.#forget();
    this.#move(
      this.#inside.filter((desk) => desk !== 0),
      false,
    );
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
      if (this.#wants(desk) === into) return;
      const start = calm() ? now - ALL : now + i * rhythm;
      this.#out = this.#out.filter((other) => other !== desk);
      this.#without.delete(desk);
      if (into && this.#sent.get(desk) !== "same") {
        this.#coming.set(desk, start);
        return this.#ask(desk);
      }
      if (this.#coming.delete(desk)) return;
      this.#sum.move(desk, into, start);
      if (into) this.#join(desk);
      else if (this.#seen) this.#out.unshift(desk);
    });
    const ahead = this.#missing.find((desk) => !this.#sent.has(desk));
    if (into && ahead !== undefined) this.#ask(ahead);
    this.#show();
  }

  #show() {
    this.#grid.wait();
    this.#said = "";
    if (this.#draw(performance.now())) this.#frames.wake();
  }

  #join(desk) {
    this.#joined = [...this.#joined.filter((other) => other !== desk), desk];
  }

  /** Asks a desk for its table, unless it is on its way. Once it is here, the desk joins if somebody wants that by then. */
  async #ask(desk) {
    if (this.#sent.get(desk) === "asked") return;
    const sum = this.#sum,
      late = new Promise((_, giveUp) => {
        setTimeout(giveUp, LATE);
      });
    this.#sent.set(desk, "asked");
    const own = await Promise.race([this.#published.own(this.#desks[desk]), late]).catch(() => undefined);
    if (sum !== this.#sum) return; // another region is shown by now, or another question
    this.#sent.set(desk, own ? "same" : own === null ? "other" : "missing");
    const start = this.#coming.get(desk);
    if (!this.#coming.delete(desk)) return;
    if (own) {
      sum.tables[desk] = own;
      sum.move(desk, true, calm() ? start : Math.max(start, performance.now()));
      this.#join(desk);
    } else this.#without.add(desk);
    this.#show();
  }

  // --- What there is to see ---------------------------------------------------------------------

  #fit() {
    const { scene, desks: list } = this.#parts;
    if (!this.#sum || scene.clientWidth === 0) return;
    const [width, unit] = [scene.clientWidth, unitNow()];
    const narrow = isNarrow(width, unit);
    const cells = new Cells(this.#published.catalogue, this.question, narrow ? 2 : 1);
    this.#keepRoom(narrow);
    this.#at = arrange({
      width,
      height: narrow ? inSight(scene, unit) : scene.clientHeight,
      unit,
      cells,
      headroom: this.#grid.headroom(cells, width),
      desks: this.#desks.length,
      dpr: devicePixelRatio,
    });
    scene.style.height = narrow ? `${this.#at.height}px` : "";
    for (const name of ["strip", "lift"]) scene.style.setProperty(`--${name}`, `${this.#at[name]}px`);
    const { field, places, desks } = this.#at;
    this.#sum.sweep(places.map(({ x, y }) => (x / width) * 0.75 + ((y - field.y) / field.h) * 0.25));
    this.#picture.fit(this.#at, this.#sum);
    this.#grid.fit(
      this.#at,
      `The sum of the tables: ${this.question.question.name}, ${this.region.name}. Move from square to square with the arrow keys.`,
    );
    [...list.children].forEach((item, desk) => {
      const { x, y, room } = desks[desk];
      Object.assign(item.style, {
        transform: `translate(${x - room.w / 2}px, ${y - room.h + 14}px)`,
        width: `${room.w}px`,
        height: `${room.h - 8}px`,
      });
    });
    this.#said = "";
    if (this.#draw(performance.now())) this.#frames.wake(); // at once, because a canvas that gets a new size is empty
  }

  /** The last words are the longest. Their room is kept free, so that the picture below never jumps. */
  #keepRoom(narrow) {
    const { says, status, asked } = this.#parts,
      now = [...status.childNodes];
    says.style.minHeight = "";
    if (narrow) return;
    fill(status, ...this.#sentence(this.#desks.length, true));
    asked.hidden = true; // as it is then (together.css)
    says.style.minHeight = `${Math.ceil(says.getBoundingClientRect().height)}px`;
    status.replaceChildren(...now);
    asked.hidden = false;
  }

  #draw(now) {
    const sum = this.#sum;
    // A desk is in as soon as its table lies on the field, and out as soon as it is taken away.
    const settled = this.#desks.filter((_, desk) => sum.wants(desk) && sum.flown(desk, now) === 1).length;
    this.#whole = settled === this.#desks.length;

    // Where the last table goes into the sum the noise is gone, and the count comes up in the same moment.
    const clear = sum.whole(now),
      state = clear === 1 ? "clear" : clear === 0 ? "" : this.#whole ? "coming" : "going";
    this.#picture.draw(now);
    this.#section.style.setProperty("--clear", clear);
    this.#section.dataset.counts = state;
    this.#grid.show(state);
    const moving = sum.moving(now);
    this.#say(settled, this.#whole, moving || this.#coming.size > 0);
    return moving;
  }

  /** The words and the numbers. They change only when there is something new to say. */
  #say(settled, whole, moving) {
    const news = [settled, moving, ...this.#without].join(" ");
    if (this.#said === news) return;
    this.#said = news;
    this.#seen ||= whole;
    const { status, aloud } = this.#parts;
    fill(status, ...this.#sentence(settled, whole));
    this.#sayWhere(settled);
    if (whole) {
      const counts = this.#counts;
      this.#grid.tell(counts, (cell) => this.#aboutPeople(cell, counts));
    } else if (!moving) {
      const inside = this.#inside;
      this.#grid.tell(null, (cell) => ({
        big: number(this.#sum.of(cell, inside)),
        lines: ["is all this square says so far. Until every table is in, it means nothing."],
      }));
    }
    if (!moving && this.#isAsked && aloud.textContent !== status.textContent) aloud.textContent = status.textContent; // not once more after every change of the window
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
    const row = isFew(people)
      ? `${capital(inWords(people))} started out like that here, too few for an answer.`
      : people < FEWEST_PEOPLE
        ? `Only ${number(people)} started out like that here. Fewer than ${FEWEST_PEOPLE} are too few for an answer.`
        : `Of the ${number(people)} who started out like that, ${inWords(can)} ${did}${isFew(can) ? "" : `: ${ofHundred(can / people)} of 100`}.`;
    return { big: who, lines: [story, ...(people === 0 ? [] : [row])] };
  }

  /** What the main page would say of everyone if this region were all there is. */
  get #answer() {
    const { question, layout } = this.question;
    const answer = answerFrom(layout, this.#counts),
      { everyone } = answer;
    const { did } = sayAnswer(question, { ...answer, about: {}, regions: { answered: 1, asked: 1, leftOut: [] } });
    return { figure: sayFigure(everyone), did, people: everyone.people, can: everyone.can };
  }

  #sentence(settled, whole) {
    const all = this.#desks.length;
    const where = theRegion(this.region.name);
    if (whole) {
      const { figure, did, people, can } = this.#answer;
      return [
        `The last table is in and the noise is gone. Yellow\u00a0columns: ${number(can)}\u00a0of\u00a0${number(people)} people. `, // "yellow columns" and the figures each in one line, but no longer than that: the words are narrow at 1024 pixels
        el("b", { class: "t-sub" }, `Of everyone in ${where}, ${figure} ${did}.`), // or it seems to be about people like the visitor
      ];
    }
    if (this.#seen) {
      const out = all - settled;
      return [
        `${out === 1 ? "One table is" : `${out} tables are`} out, and the sum is noise again. It is the same with any of them. Press a person to try.`,
      ];
    }
    if (this.#without.size > 0) return [`${settled} of ${all} tables are in. ${this.#sayWithout()}`];
    if (settled === 0)
      return [`We made a website for each of the ${all} hospitals in ${where}. Their hidden tables are on their way.`];
    if (settled === 1)
      return [
        el("span", { class: "long" }, `We made a website for each of the ${all} hospitals in ${where}. `), // a phone has no room for it (FOOT)
        "Here is the first hospital's hidden table. On its own, it is noise.",
      ];
    if (settled === all - 1) return [`${settled} of ${all} tables are in. One is missing, and the sum is still noise.`];
    return [`${settled} of ${all} tables are in. Added up, they are still noise.`];
  }

  /** Which desks are not in the sum although they were asked, and what that means. */
  #sayWithout() {
    const [desk] = [...this.#without].slice(-1),
      { name } = this.#desks[desk];
    if (this.#without.size > 1)
      return `${this.#without.size} websites did not send the table that fits, the last of them the one for ${name}. Without these tables the noise stays.`;
    const what =
      this.#sent.get(desk) === "other"
        ? "sent another table than its region has for it, so that one is not used"
        : "did not send its table";
    return `The website for ${name} ${what}. Without it the noise stays.`;
  }

  /** Where the tables in the sum come from, with a link to the desk whose table came last. The link stays the same one: somebody may be on it. */
  #sayWhere(settled) {
    const { asked } = this.#parts,
      [words, link] = asked.children,
      desk = this.#joined.findLast((one) => this.#sum.wants(one)) ?? 0;
    asked.hidden = settled === 0;
    words.textContent = settled === 1 ? "" : `Each of the ${settled} came from our website for its hospital.`;
    link.textContent = settled === 1 ? "Open the website it came from" : "Open the page of the last one";
    link.href = this.#desks[desk].page;
  }

  #buttons(whole) {
    const { next, more, desks } = this.#parts;
    const missing = this.#missing.length;
    relabel(
      next,
      whole
        ? "Take one away"
        : this.#seen
          ? "Put it back"
          : this.#without.size > 0 && missing === this.#without.size
            ? "Ask again"
            : missing < 2
              ? "Add the last one"
              : "Add a table",
    );
    relabel(more, this.#seen ? "Start again" : "All but the last");
    const goes = !this.#seen && missing < 3;
    if (goes && document.activeElement === more) next.focus({ preventScroll: true });
    more.style.visibility = goes ? "hidden" : "visible";
    [...desks.children].forEach((item, desk) => item.firstChild.setAttribute("aria-pressed", this.#wants(desk)));
  }

  /** Every person is a button. The hospital's name shows only when someone points at them. */
  #people() {
    fill(
      this.#parts.desks,
      this.#desks.map(({ name }, desk) => {
        const show = () => {
          const {
            x,
            y,
            room: { w, h },
          } = this.#at.desks[desk];
          const what = this.#wants(desk) ? "In the sum. Press to take it out." : "Not in the sum. Press to add it.";
          this.#tag.show({ x: x - w / 2, y: y - h + 14, w, h: h - 8 }, name, [what]);
        };
        return el(
          "li",
          {},
          el("button", {
            type: "button",
            "aria-label": name,
            onclick: () => {
              this.#move([desk], !this.#wants(desk));
              this.#tag.hide();
            },
            onpointerenter: (event) => event.pointerType === "mouse" && show(),
            onpointerleave: () => this.#tag.hide(),
            onfocus: (event) => event.target.matches(":focus-visible") && show(),
            onblur: () => this.#tag.hide(),
          }),
        );
      }),
    );
  }
}
