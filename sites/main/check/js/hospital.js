// Experiment 4. One hospital makes its numbers up. Its table is noise like all the others, so nobody can see that.
// But the page compares the regions before it adds them up, here with the same code as on the main page. The lie goes
// into a copy of one region's sum, in this browser only.

import { canCompare } from "../../count/compare.js";
import { answerOf, together } from "../../count/regions.js";
import { sayAnswer, sayFigure } from "../../count/say.js";
import { cast, drawPerson } from "../../crowd/draw.js";
import { ofHundred, shareOf } from "../../kit/lib/answer.js";
import { levelsOf } from "../../kit/lib/layout.js";
import { PlainError } from "../../kit/lib/plain-error.js";
import { calm, el, fill, number } from "../../ui/dom.js";
import { ATTACK } from "./example.js";
import { Frames, progress, smooth, watch } from "./frames.js";
import { bigLie, smallLie } from "./liar.js";
import { relabel, works } from "./press.js";
import { sayNobody, sayRegions, theRegion } from "./words.js";

const COLOURS = {
  ground: "#1B5596",
  ink: "#FFF6E0",
  accent: "#F9C22E",
  quiet: "#0F3866",
  wear: ["#FFF6E0", "#F9C22E", "#F4A9BC", "#16224E"],
};

/** How long everything takes, in milliseconds. First the figure follows the lie, and there is time to read what is claimed. */
const FOLLOW = 900,
  READ = 2400;
/** Then the regions step aside, one after the other, and the figure is counted without each of them. */
const ASIDE = 700,
  NEXT = 420;
/** After the last one there is a moment to look, and then the page decides. */
const LOOK = 600;
/** Somebody takes another pose, or steps out of the light. */
const MOVE = 500;

/** What the button does next. */
const BUTTON = { truth: "Let a hospital lie", big: "Now a smaller lie", small: "Back to the truth" };

export class Hospital {
  #parts;
  #table;
  /** One for each region: { region, button, share, stamp, canvas, who, pose, was, since }. */
  #people;
  #truth;
  /** What the button claims first. Its figures are there from the beginning, only hidden, so that nothing moves when they show. */
  #ahead;
  /** What is claimed now, and what was before: see #claim. */
  #now;
  #before;
  /** When this began, and how far it has come: "told", "compared" or "decided". */
  #start = -Infinity;
  #stage = null;
  #frames = new Frames((now) => this.#draw(now));

  /**
   * :param section: the element of the experiment
   * :param table: what Count.table returned for the question
   */
  constructor(section, { question, layout, regions }) {
    this.#parts = Object.fromEntries(
      ["status", "lie", "true", "lied", "says", "sentence", "regions", "aloud"].map((name) => [
        name,
        section.querySelector(`[data-${name}]`),
      ]),
    );
    const answered = regions.filter(({ ok }) => ok);
    if (!canCompare(answered.length))
      throw new PlainError(
        answered.length === 0
          ? sayNobody(regions)
          : "Too few regions can be reached right now to compare them. Check your connection and load the page again.",
      );
    this.#table = { question, layout, regions: answered };
    // The same people as in experiment 2, one for each region.
    this.#people = answered.map((region) => this.#person(region, cast()[regions.indexOf(region) * 7 + 12]));
    fill(
      this.#parts.regions,
      this.#people.map(({ button }) => el("li", {}, button)),
    );
    const first = answered.find(({ id }) => id === ATTACK.region) ?? answered[0];
    this.#truth = this.#now = this.#before = this.#claim("truth", first);
    this.#ahead = this.#claim("big", first);
    fill(this.#parts.true, sayCount(this.#truth.believed, sayPeople(this.#truth.believed)));
    this.#draw(performance.now());
    this.#parts.lie.addEventListener("click", () => this.#next());
    watch(this.#parts.regions, () => this.#fit());
    works(this.#parts.lie);
  }

  #person(region, who) {
    const share = el("b"),
      stamp = el("small", { class: "stamp" }),
      canvas = el("canvas", { "aria-hidden": "true" });
    const button = el(
      "button",
      { type: "button", onClick: () => this.#press(region) },
      el("span", { class: "name" }, region.name),
      el("span", { class: "ears" }, ": "),
      el("span", { class: "less" }, "without", el("span", { class: "long" }, " it"), " "),
      share,
      el("span", { class: "ears" }, " of 100. Let a hospital there lie."),
      el("span", { class: "who" }, canvas, stamp),
    );
    return { region, button, share, stamp, canvas, who, pose: who.habit, was: who.habit, since: -Infinity };
  }

  // --- What can be done -------------------------------------------------------------------------

  /** The button: a big lie, a smaller one, and the truth again. Whoever presses it while the page compares sees at once what comes of it. */
  #next() {
    const { kind, liar } = this.#now;
    if (this.#stage !== "decided") this.#go(this.#now, true);
    else
      this.#go(kind === "truth" ? this.#claim("big", liar) : kind === "big" ? this.#claim("small", liar) : this.#truth);
  }

  /** A region: a hospital there lies. Pressed again, it stops. */
  #press(region) {
    const { kind, liar } = this.#now;
    this.#go(kind === "truth" ? this.#claim("big", region) : liar === region ? this.#truth : this.#claim(kind, region));
  }

  #go(claim, atOnce = calm()) {
    if (claim !== this.#now) this.#before = this.#now;
    this.#now = claim;
    this.#start = atOnce ? -Infinity : performance.now();
    this.#stage = null;
    this.#frames.wake();
  }

  // --- What comes of it -------------------------------------------------------------------------

  /**
   * Everything about one lie, or about the truth:
   *
   *   real            how many people like these the liar's region has, and how many of them could: { people, can }
   *   madeUp          how many more it says could
   *   believed        the figure if every region is believed: { people, share }
   *   without         the share without each of the regions
   *   says            what the page makes of it: { people, share, regions }
   *   sentence        what it tells a visitor about the liar's region, or "" if it has not left it out
   */
  #claim(kind, liar) {
    const { question, layout, regions } = this.#table;
    const told =
      kind === "truth" ? regions : (kind === "big" ? bigLie : smallLie)(layout, regions, liar, ATTACK.visitor);
    const answer = answerOf(together(question, layout, told), ATTACK.visitor),
      {
        steps,
        chosen,
        everyone,
        regions: { answered, leftOut },
      } = answer;
    const { people, share } = steps[chosen] ?? everyone;
    return {
      kind,
      liar,
      sentence: leftOut.length > 0 ? sayAnswer(question, answer).regions : "",
      real: this.#count([liar]),
      madeUp: this.#count([told[regions.indexOf(liar)]]).can - this.#count([liar]).can,
      believed: this.#count(told),
      without: told.map((region) => this.#count(told.filter((other) => other !== region)).share),
      says: { people, share, regions: answered },
    };
  }

  /** People like the visitor in these regions, added up as they are. */
  #count(regions) {
    const { layout } = this.#table,
      { visitor } = ATTACK;
    const levels = levelsOf(
      layout,
      regions[0].counts.map((_, cell) => regions.reduce((sum, { counts }) => sum + counts[cell], 0)),
      visitor,
    );
    return {
      people: levels.reduce((sum, level) => sum + level, 0),
      ...shareOf(layout, levels, layout.counted, visitor),
    };
  }

  // --- What there is to see ---------------------------------------------------------------------

  /** One moment. Everything in it follows from how long ago the claim was made. */
  #draw(now) {
    const { kind, liar, believed, without, sentence } = this.#now,
      before = this.#before,
      isTruth = kind === "truth";
    const since = now - this.#start,
      last = this.#people.length - 1;
    const begin = isTruth ? 0 : READ,
      end = isTruth ? 0 : READ + last * NEXT + ASIDE + LOOK;
    const stage = since >= end ? "decided" : since >= begin ? "compared" : "told";
    if (stage !== this.#stage) this.#arrive(stage, now);

    const lied = this.#parts.lied.querySelector("b"),
      follows = progress(since, 0, FOLLOW);
    if (follows < 1) lied.textContent = `${between(before.believed.share, believed.share, follows)} of 100`;
    this.#people.forEach((person, i) => {
      const isLiar = person.region === liar,
        turn = begin + (isTruth ? 0 : this.#turnOf(i) * NEXT);
      const counts = progress(since, turn, ASIDE / 2),
        aside = progress(since, turn, ASIDE);
      person.share.textContent = between(before.without[i], without[i], counts);
      // Whoever steps aside is a shadow for a moment. The liar's region stays one if it is left out.
      const shadow = isTruth ? 0 : isLiar && sentence ? aside : Math.min(aside, 1 - aside);
      this.#paint(person, smooth(4 * shadow), now);
    });
    return since < end || now < Math.max(...this.#people.map(({ since: moved }) => moved)) + MOVE;
  }

  /** The liar's region is the last one to step aside. */
  #turnOf(i) {
    const all = this.#people.length,
      liar = this.#people.findIndex(({ region }) => region === this.#now.liar);
    return (i - liar - 1 + all) % all;
  }

  /** Something new is known: writes it down, and lets everybody react to it. */
  #arrive(stage, now) {
    const { status, lie, lied, says, sentence, regions, aloud } = this.#parts;
    const { kind, liar } = this.#now,
      isTruth = kind === "truth",
      isDecided = stage === "decided",
      isCaught = isDecided && this.#now.sentence !== "";
    this.#stage = stage;
    status.style.minHeight = `${status.getBoundingClientRect().height}px`; // a shorter sentence keeps the room, so that nothing below it moves
    status.textContent = this.#sayStatus();
    if (isDecided) relabel(lie, BUTTON[kind]);
    // The outcome comes seven seconds after the lie. Nobody should wait for it in silence, and nothing is said twice.
    if (stage !== "compared" && this.#now !== this.#before && aloud.textContent !== status.textContent)
      aloud.textContent = status.textContent;
    const figures = isTruth ? this.#ahead : this.#now;
    fill(lied, sayCount(figures.believed, `${number(figures.madeUp)} good results made up`));
    lied.parentElement.className = isTruth ? "idle" : isCaught ? "caught" : "";
    fill(says, sayCount(figures.says, `${sayPeople(figures.says)} in ${sayRegions(figures.says.regions)}`));
    says.parentElement.className = isTruth || !isDecided ? "idle" : "";
    if (figures.sentence) sentence.textContent = figures.sentence;
    sentence.closest("div").classList.toggle("idle", !isCaught);
    regions.classList.toggle("caught", isCaught);
    for (const person of this.#people) {
      const isLiar = !isTruth && person.region === liar,
        pose = isLiar ? (isCaught ? "stand" : "wave") : isCaught ? "listen" : person.who.habit;
      if (pose !== person.pose)
        Object.assign(person, { was: person.pose, pose, since: calm() || this.#start === -Infinity ? -Infinity : now });
      person.button.setAttribute("aria-pressed", String(isLiar));
      person.stamp.textContent = !isLiar ? "" : isCaught ? "left out" : "lies";
    }
  }

  #paint({ canvas, who, pose, was, since, region }, shadow, now) {
    const { clientWidth: width, clientHeight: height } = canvas,
      pen = canvas.getContext("2d");
    if (width === 0) return;
    pen.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    pen.clearRect(0, 0, width, height);
    const { regions } = this.#table,
      facing = regions.indexOf(region) > regions.indexOf(this.#now.liar) ? "left" : "right"; // towards the liar
    const person = {
      who,
      from: was,
      pose,
      t: smooth(progress(now, since, MOVE)),
      facing,
      x: width / 2,
      y: height - 3,
      size: height * 0.86,
      colours: COLOURS,
    };
    if (shadow > 0) drawPerson(pen, { ...person, quiet: true });
    if (shadow === 1) return;
    pen.globalAlpha = 1 - shadow;
    drawPerson(pen, person);
    pen.globalAlpha = 1;
  }

  /** Gives the canvases as many pixels as the screen has for them, and the sentence the room it needs there. */
  #fit() {
    this.#parts.status.style.minHeight = "";
    for (const { canvas } of this.#people) {
      canvas.width = Math.round(canvas.clientWidth * devicePixelRatio);
      canvas.height = Math.round(canvas.clientHeight * devicePixelRatio);
    }
    this.#frames.wake();
  }

  // --- What there is to read --------------------------------------------------------------------

  #sayStatus() {
    const { kind, liar, real, madeUp, believed, without, sentence } = this.#now,
      place = theRegion(liar.name);
    if (kind === "truth")
      return "One hospital could make its numbers up, and its table would still look like noise. Press the button and see what becomes of the figure. Or press a region.";
    if (this.#stage === "told")
      return `A hospital in ${place} makes up ${number(madeUp)} good results. In truth that region has ${number(real.people)} such people, and ${real.can === 0 ? "none" : number(real.can)} of them could.`;
    if (this.#stage === "compared")
      return `A hospital in ${place} makes up ${number(madeUp)} good results. The page counts again without each region, one at a time.`;
    const [all, rest] = [believed.share, without[this.#people.findIndex(({ region }) => region === liar)]].map(
      ofHundred,
    );
    if (sentence)
      return `With the lie, ${all} of 100. Without ${place}, ${rest}. No other region changes it so much. So the page leaves ${place} out, and says so.`;
    return `A hospital in ${place} makes up only ${number(madeUp)} good results. With them, ${all} of 100. Without that region, ${rest}. Honest regions can differ that much, too, so nobody notices.`;
  }
}

const sayCount = ({ share }, about) => [el("b", { class: "t-head" }, sayFigure({ share })), el("span", {}, about)];
const sayPeople = ({ people }) => `from ${number(people)} people`;

/** A number on its way from one share to another, out of a hundred. */
const between = (from, to, t) => Math.round(ofHundred(from) + (ofHundred(to) - ofHundred(from)) * smooth(t));
