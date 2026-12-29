// Where the visitor is, and how they get from one place to another. A place is
// { scene, view?, question?, round?, ask?, refs?, everyone? }: one of the five scenes of a visit, or a
// view that belongs to one (the pictures, the visitor's words while an AI reads them, what a desk sent
// back). `everyone` marks an answer that can't be about people like the visitor yet.
//
// Every place is a step in the browser's history. The address names the scene only, so nobody who
// looks at the history can tell what somebody was asking about. `part` is a part of a scene further
// down the page, by its id. And `mark` says which visit the step belongs to: whoever starts again can't take the
// steps of the old visit out of the history, but they lead to the first scene from then on.

import { calm } from "../../ui/dom.js";
import { report } from "../early.js";
import { come, leave, next } from "./turning.js";

const sectionOf = ({ scene, view }) => view || scene;
const same = (a, b) =>
  sectionOf(a) === sectionOf(b) &&
  a.part === b.part &&
  a.question === b.question &&
  a.round === b.round &&
  a.ask === b.ask &&
  String(a.refs) === String(b.refs);
// With the slash it is no element's id. Otherwise the browser would scroll to that element on the way back.
const addressOf = ({ scene, view, part }) =>
  part ? `#${part}` : scene === "arrive" && !view ? location.pathname + location.search : `#/${view || scene}`;

/** Where the guide goes for a figure: to the answer, or to what the visitor has to tap before there is one. */
const FIGURES = ["answer", "about"];

const groundNow = () => document.documentElement.style.getPropertyValue("--coming");

export class Places {
  #visit;
  #scenes;
  #fit;
  #named;
  #onGo;
  #opened;
  #mark;
  #isSlow;
  #mayGo;
  #now = null;
  #going = false;

  /**
   * scenes   { name: { section, title, show(place), leave?(), news?() } }, where news() are the parts that are new when one place
   *          of a scene follows another one of it
   * fit      (place) => the place that can really be shown for it, such as the first open question
   * named    (name) => the place an address with "#name" leads to, or null
   * onGo     (place, before, byGuide) hears of every step before the scene is shown, because the guide's bar says
   *          where people can stand. byGuide is true when the guide took the visitor there, and not a tap
   * opened   (section) hears of every scene that has opened, once the window shows where it begins
   * isSlow   () => whether this device has enough to do without words that go and come
   * mayGo    (question) => whether the guide may take the visitor to its figure now
   * mark     tells this visit from every other one in the same tab
   */
  constructor({ visit, scenes, fit, named, onGo, opened, isSlow = () => false, mayGo = () => true, mark }) {
    this.#visit = visit;
    this.#scenes = scenes;
    // A tab can remember a place from an earlier version of this page that is gone.
    this.#fit = (place) => (scenes[sectionOf(place)] ? fit(place) : { scene: "arrive" });
    this.#named = named;
    this.#onGo = onGo;
    this.#opened = opened;
    this.#mark = mark;
    this.#isSlow = isSlow;
    this.#mayGo = mayGo;
    addEventListener("popstate", ({ state }) => {
      for (const over of document.querySelectorAll("dialog[open]")) over.close(); // or it would lie over another scene
      if (state?.place) return this.#show(this.#fit(this.#placeOf(state)));
      const { hash } = location; // read now, because markAgain() may put the page's own address back before the timer
      setTimeout(() => this.#open(hash)); // after the browser has moved the focus in its own way
    });
    // The guide can move the visit too. Then the page goes after it.
    visit.on("change", ({ what }) => {
      if (what !== "scene" || this.#going || !this.#now) return;
      if (FIGURES.includes(visit.scene) && !this.#mayGo(visit.question)) this.#tell(this.#now);
      else this.go({ scene: visit.scene, question: visit.question ?? undefined }, { byGuide: true });
    });
  }

  get now() {
    return this.#now;
  }

  /** Where a step in the history leads. One without a mark was made before there were any. */
  #placeOf({ place, mark = this.#mark }) {
    if (mark === this.#mark) return place;
    this.#write({ scene: "arrive" });
    return { scene: "arrive" };
  }

  #write(place, way = "replaceState") {
    history[way]({ place, mark: this.#mark }, "", addressOf(place));
  }

  /**
   * The first place: where the visitor was before a reload, or where the address leads. `last` is for somebody who left
   * in the middle of the visit to sign in elsewhere, and is sent back to the page's own address.
   */
  start({ last = null } = {}) {
    this.go(
      (history.state?.place && this.#placeOf(history.state)) ??
        last ??
        this.#named(location.hash.slice(1)) ?? { scene: "arrive" },
      { replace: true },
    );
  }

  /** The end of a sign-in puts the address back, and with that it wipes the step. */
  markAgain() {
    if (!history.state?.place) this.#write(this.#now);
  }

  /**
   * Goes to a place. With `replace` the browser's back button skips the one before. `stays` is for more of what the
   * visitor has before them: neither the window nor the focus moves.
   */
  go(wanted, { replace = false, byGuide = false, stays = false } = {}) {
    const place = this.#fit(wanted);
    if (this.#now && same(place, this.#now)) return this.#look(place);
    // Nobody wants to go back to a screen that only waited.
    const skip = replace || !this.#now || this.#now.view === "listening";
    this.#write(place, skip ? "replaceState" : "pushState");
    this.#show(place, { byGuide, stays });
  }

  /** Somebody followed a link to an address on this page. One that leads nowhere changes nothing. */
  #open(hash) {
    const place = this.#named(hash.slice(1));
    this.#write(this.#now);
    if (place) this.go(place, { replace: true });
  }

  /** The page has turned into another language, and its words have another length now. */
  again() {
    const scene = this.#scenes[sectionOf(this.#now)];
    scene.leave?.();
    this.#onGo(this.#now);
    this.#draw(scene, this.#now);
  }

  #draw(scene, place) {
    try {
      scene.show(place);
    } catch (error) {
      if (scene === this.#scenes.arrive) throw error;
      report(error);
      return this.go({ scene: "arrive" }, { replace: true }); // no empty page. From there a tap leads back to their goals
    }
    document.title = scene.title ? `${scene.title} | A Hundred Like You` : "A Hundred Like You";
  }

  /** Tells the visit where the visitor is. */
  #tell({ scene, question = null }) {
    this.#going = true;
    this.#visit.go(scene, question);
    this.#going = false;
  }

  #show(place, { byGuide = false, stays = false } = {}) {
    const before = this.#now;
    const scene = this.#scenes[sectionOf(place)];
    const old = before && this.#scenes[sectionOf(before)];
    this.#now = place;
    if (old !== scene) old?.leave?.();
    const ground = groundNow();
    if (before) leave(old === scene ? null : old.section, { isSlow: this.#isSlow() });
    for (const { section } of Object.values(this.#scenes)) section.hidden = section !== scene.section;
    this.#tell(place);
    this.#onGo(place, before, byGuide);
    this.#draw(scene, place);
    if (place.part) this.#look(place, { from: before });
    else if (before && !stays) {
      scrollTo({ top: 0, behavior: "instant" });
      this.#focus(scene.section.querySelector("h1"));
      if (old === scene) next(scene.news?.() ?? []);
      else come(scene.section, { changes: groundNow() !== ground });
    }
    this.#opened(place.part ? null : scene.section);
  }

  /** Down to the part of the scene that was asked for. */
  #look({ part }, { from = this.#now } = {}) {
    if (!part) return;
    const near = from && sectionOf(from) === sectionOf(this.#now);
    const target = document.getElementById(part);
    target.scrollIntoView({ behavior: near && !calm() ? "smooth" : "instant", block: "start" });
    this.#focus(target.querySelector("h2"));
  }

  /** So whoever listens hears where they are now. But nobody who is writing to the guide again loses the cursor. */
  #focus(title) {
    const { id, value } = document.activeElement;
    if (id !== "guide-box" || !value) title.focus({ preventScroll: true });
  }
}
