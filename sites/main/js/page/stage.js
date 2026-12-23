// The crowd behind the words. A scene marks the free place it keeps for people with `data-stand`.
// The stage is as large as the screen and always ends at the foot of that place, wherever the words
// put it, so people keep their footing from scene to scene. When the guide's bar grows over that place,
// people move up, because what they do is the answer and nothing may cover it. The page takes its four
// colours from the crowd's world.

import { Crowd } from "../../crowd/crowd.js";

/** People do not move up any further than to a stage of this height, in pixels. */
const LOWEST = 88;
/** Whoever does one of these has done something on the page. */
const DEEDS = ["pointerdown", "keydown", "wheel", "touchmove"];
/** So long after a deed the crowd may still plan a gesture for it, in milliseconds. */
const AT_ONCE = 250;

export class Stage {
  #element;
  #bar; // the guide's bar at the foot of the screen
  #stand = null;
  #watch;
  #world = null; // the id of the question whose world it is, null for the first scene
  #cast = null; // "woman" or "man" while all hundred are that, null for everyone
  #forward = null; // { like, sex } while some people stand in front of the others

  /** `element` is hidden at first, so that people do not come in before they know where to stand. */
  constructor(element, { bar }) {
    this.#element = element;
    this.#bar = bar;
    // Movement beside a text is hard on some readers. So everybody stands still once they have come in or
    // have shown what they had to show. After that, one of them makes one small gesture each time somebody
    // has done something on the page. The crowd reads idleFor before every gesture.
    let deed = -Infinity;
    this.crowd = new Crowd(element, { idleFor: { valueOf: () => (performance.now() - deed < AT_ONCE ? Infinity : 0) } });
    for (const kind of DEEDS) {
      addEventListener(kind, () => {
        deed = performance.now();
        this.crowd.resume();
      }, { capture: true, passive: true });
    }
    this.#watch = new ResizeObserver(() => this.fit());
    for (const part of [document.body, bar]) this.#watch.observe(part);
  }

  /** Everybody stands about in the first scene. */
  arrive() {
    this.#enter("arrive");
    this.#cast = null;
  }

  /** The world of a question of the catalogue: its place and its colours, with the hundred still unknown. */
  worldOf({ id, scene, joint }) {
    this.#enter(scene, { joint, question: id });
  }

  /** Changes the crowd's world, and the colours of the page with it. */
  #enter(name, options) {
    this.crowd.scene(name, options);
    this.#world = options?.question ?? null;
    this.#forward = null;
    const root = document.documentElement.style;
    for (const [key, colour] of Object.entries(this.crowd.palette)) root.setProperty(`--${key}`, colour);
    document.querySelector('meta[name="theme-color"]').content = this.crowd.palette.ground;
  }

  /** Those who said the same as the visitor step forward: `like` of a hundred, and with `sex` only women or men. */
  among({ like, sex = null }) {
    this.#forward = { like, sex };
    this.#cast = null;
    this.crowd.among({ like, sex });
  }

  /**
   * To the world of the question that is answered next. When people have just stepped forward in it,
   * they stay, and others like them come in: only women, or men, with `sex`. Then it returns a promise
   * that resolves when all hundred are there, otherwise null.
   */
  gather(question, { sex = null } = {}) {
    const front = this.#forward;
    if (!front || this.#world !== question.id) {
      this.worldOf(question);
      return null;
    }
    if (front.sex !== sex) this.crowd.among({ like: front.like, sex });
    this.#forward = null;
    this.#cast = sex;
    return this.crowd.gather();
  }

  /** `counted` of the hundred do it. With `sex` all of them are women or men, as those who were counted. */
  show({ counted, sex = null }) {
    if (sex !== this.#cast) this.crowd.among({ like: 100, sex });
    this.#cast = sex;
    this.crowd.show({ counted });
  }

  /** The place where people may stand from now on. Without one the crowd is away for a while. */
  stand(place) {
    if (this.#stand) this.#watch.unobserve(this.#stand);
    this.#stand = place;
    this.#element.hidden = !place;
    if (!place) return;
    this.#watch.observe(place);
    this.fit();
  }

  fit() {
    if (!this.#stand?.isConnected) return;
    const { left, right, top, bottom: end } = this.#stand.getBoundingClientRect();
    if (end - top < 1) return;
    // Where the bar begins when nobody has scrolled. A place further down is the whole height for people.
    const bar = innerHeight - this.#bar.offsetHeight - scrollY;
    const bottom = top < bar ? Math.min(end, Math.max(bar, top + LOWEST)) : end;
    const { offsetWidth: width, offsetHeight: height } = this.#element;
    // A scene may let the crowd go on below the edge by a share of its place, to cut the front row off.
    const cut = Number(getComputedStyle(this.#stand).getPropertyValue("--cut")) || 0;
    this.#element.style.top = `${Math.round(bottom + scrollY - height)}px`;
    this.crowd.area({ top: Math.round(height - (bottom - top)), left: Math.round(left), right: Math.round(width - right), bottom: -Math.round(cut * (bottom - top)) });
  }
}
