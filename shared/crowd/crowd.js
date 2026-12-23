// A hundred drawn people who show with their bodies what happened to a hundred people.
//
//   const crowd = new Crowd(element, { seed, reducedMotion, idleFor, onReady });   they walk in and stand about
//   crowd.area({ top: 400 });                       keep this many pixels free of people
//   crowd.area({ from: 500, to: 940 });             leave a gap for somebody while people arrive
//   crowd.area({}, { walk: true });                 and close it: they hurry together
//   crowd.scene("kneel", { joint: "knee" });        change place and colours; everyone is unknown again
//   crowd.scene("ease", { joint: "hip", question: "hip-sudden" });      a few questions have poses of their own
//   crowd.known(0.4);                               share of the desks that have answered
//   await crowd.show({ counted: 13 });              13 do it, 87 don't
//   await crowd.show({ counted: 12, partly: 30 });  12 do it, 30 more do it with more trouble, 58 don't
//   await crowd.among({ like: 42 });                42 step forward, the others step back
//   await crowd.gather();                           those in front stay, others like them come in
//   crowd.point(4); crowd.at(x, y);                 mark one person; find the one at a point, and their group
//   crowd.toSVG({ width, height, mono });           the same picture for print
//   crowd.palette                                   { ground, ink, accent, quiet, pale } of the scene
//
// Every call may come while the last one is still moving. Its promise resolves when people have
// settled, or as soon as a newer call has taken over. At rest one of them looks round or digs on now
// and then. With `idleFor` that ends so many seconds after the last change, for readers who find
// movement beside a text hard. Whoever has asked their computer for more contrast gets the groups
// further apart.
import { FRAME, HEAD, HIP, KNEE, L, R, joints } from "./body.js";
import { hundred, random, shuffle } from "./people.js";
import { Actor, ease } from "./motion.js";
import { COUNT, arrange, costume } from "./stage.js";
import { between, bolder, paintCrowd, print } from "./paint.js";
import { SCENES } from "./scenes.js";
import { picture } from "./draw.js";

export { SCENES, sceneOf } from "./scenes.js";
export { icon, picture, row } from "./draw.js";

const whole = (n) => Math.min(COUNT, Math.max(0, Math.round(Number(n) || 0)));
const FADE = 420; // how long the colours of one scene take to become those of the next
const HASTE = 2.2; // so many times as fast as usual they close a gap

export class Crowd {
  #element; #canvas; #pen; #watch; #sight; #ready; #still; #seed;
  #everyone; #actors; #leaving = []; #order; #waiting = []; #bold;
  #name = "arrive"; #joint = "knee"; #question; #state = { mode: "arrive", share: 1, front: 0 };
  #free = { top: 0, left: 0, right: 0, bottom: 0, from: 0, to: 0 }; #size = { w: 0, h: 0, d: 1 };
  #frame = 0; #due = false; #timer = 0; #paused = false; #hidden = false; #change = null; #marked = null; #calm = null; #idleFor;

  constructor(element, { seed = 7, reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches, moreContrast = matchMedia("(prefers-contrast: more), (forced-colors: active)").matches, idleFor = Infinity, onReady } = {}) {
    this.#element = element; this.#seed = seed; this.#still = reducedMotion; this.#bold = moreContrast; this.#idleFor = idleFor; this.#ready = onReady;
    this.#canvas = document.createElement("canvas");
    this.#canvas.setAttribute("aria-hidden", "true");
    Object.assign(this.#canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
    if (getComputedStyle(element).position === "static") element.style.position = "relative";
    element.append(this.#canvas);
    this.#pen = this.#canvas.getContext("2d", { alpha: false });
    this.#everyone = hundred(seed).map((who) => new Actor(who));
    this.#actors = [...this.#everyone];
    this.#order = shuffle([...Array(COUNT).keys()], random(seed + 3)); // who gets their colours first
    this.#watch = new ResizeObserver(() => this.#resize());
    this.#watch.observe(element);
    this.#sight = new IntersectionObserver(([entry]) => { this.#hidden = !entry.isIntersecting; if (!this.#hidden) this.#run(); });
    this.#sight.observe(element);
    this.#resize();
  }

  get palette() { const { ground, ink, accent, quiet, pale } = SCENES[this.#name]; return { ground, ink, accent, quiet, pale }; }

  /**
   * Pixels along each edge that stay free of people. The ground still fills the whole element. While
   * people arrive they also leave a gap, if there is one: `from` and `to` pixels from the left edge.
   * Whoever stands is at once where they belong now. With `walk` they hurry there, so that one sees
   * how a gap closes.
   */
  area({ top = 0, left = 0, right = 0, bottom = 0, from = 0, to = 0 } = {}, { walk = false } = {}) {
    const now = { top, left, right, bottom, from, to };
    if (Object.keys(now).every((edge) => now[edge] === this.#free[edge])) return;
    this.#free = now;
    this.#place(!walk && !this.#actors.some((actor) => actor.moving), walk ? HASTE : 1);
  }

  /** Changes place and colours. In every scene but `arrive` the hundred are still unknown. */
  scene(name, { joint = "knee", question } = {}) {
    if (!SCENES[name]) throw new Error(`There is no scene "${name}". There are: ${Object.keys(SCENES).join(", ")}.`);
    if (name !== this.#name) this.#change = { from: this.#colours(performance.now()), start: performance.now() };
    this.#name = name; this.#joint = joint; this.#question = question; this.#marked = null;
    this.#state = name === "arrive" ? { mode: "arrive", share: 1, front: 0 } : { mode: "ask", share: 0, front: 0 };
    if (name === "arrive") this.#cast(this.#everyone);
    return this.#place();
  }

  /** The share of the desks that have answered, 0 to 1. That many people get their colours. */
  known(share) {
    this.#state = { mode: "ask", share: Math.min(1, Math.max(0, Number(share) || 0)), front: 0 };
    return this.#place();
  }

  /** `counted` people do it, the next `partly` do it with more trouble, the others don't. */
  show({ counted, partly = 0 }) {
    const front = whole(counted);
    this.#state = { mode: "show", share: 1, front, partly: Math.min(whole(partly), COUNT - front) };
    return this.#place();
  }
  /** Short for show({ counted }). */
  split(counted) { return this.show({ counted }); }

  /**
   * `like` people step forward out of the crowd of everyone, the others step back. With `sex`
   * ("woman" or "man") only women, or only men, stand in front.
   */
  among({ like, sex }) {
    const front = whole(like);
    let line = this.#everyone;
    if (sex) {
      const fits = line.filter((a) => a.who.sex === sex), others = line.filter((a) => a.who.sex !== sex);
      const more = this.#newcomers(front - fits.length, sex, fits);
      line = [...fits.slice(0, front), ...more, ...[...fits.slice(front), ...others]].slice(0, COUNT);
    }
    this.#cast(line);
    this.#state = { mode: "among", share: 1, front, sex };
    return this.#place();
  }

  /** The ones in front stay, others like them come in until there are a hundred. */
  gather() {
    const { mode, front, sex } = this.#state;
    if (mode === "among") {
      const stay = this.#actors.slice(0, front);
      this.#cast([...stay, ...this.#newcomers(COUNT - front, sex, stay)]);
    }
    this.#state = { mode: "ask", share: 1, front: 0 };
    return this.#place();
  }

  /** Marks one person, by their place (0 is the front row's left end), or nobody with null. */
  point(index) {
    this.#marked = Number.isInteger(index) && index >= 0 && index < COUNT ? index : null;
    this.#run(true);
  }
  /**
   * The person at a point of the element, or null: { place, group }. While the hundred show something,
   * `group` is "counted", "partly" or "others", at other times null.
   */
  at(x, y) {
    let place = null, z = -Infinity;
    this.#actors.forEach((actor, i) => {
      const { left, right, top } = extent(actor);
      if (x > left && x < right && y > top && y < actor.y + 4 && actor.z > z) { z = actor.z; place = i; }
    });
    return place === null ? null : { place, group: this.#group(place) };
  }

  /** Everybody is where they are going, at once. Call it before printing or a screenshot. */
  finish() {
    this.#leaving = []; this.#change = null;
    this.#element.querySelector("[data-crowd-old]")?.remove();
    for (const actor of this.#actors) actor.settle(actor.next?.goal);
    this.#draw(performance.now()); this.#settled();
  }

  /** The picture on the stage as SVG, laid out again for this size. `mono` is for black and white print. */
  toSVG({ width = this.#size.w, height = this.#size.h, mono = false, ground = !mono } = {}) {
    const { mode, share, front, partly } = this.#state;
    return picture({ scene: this.#name, joint: this.#joint, question: this.#question, mode, share, front, partly, width, height, mono, ground, people: this.#actors.map((a) => a.who), order: this.#order, seed: this.#seed });
  }

  pause() { this.#paused = true; this.#stop(); }
  resume() { this.#paused = false; this.#run(); }
  destroy() { this.pause(); this.#watch.disconnect(); this.#sight.disconnect(); this.#canvas.remove(); this.#settled(); }

  /** What the person in a place belongs to while the hundred show something, otherwise null. */
  #group(place) {
    const { mode, front, partly = 0 } = this.#state;
    return mode !== "show" ? null : place < front ? "counted" : place < front + partly ? "partly" : "others";
  }

  // --- Who is on stage ------------------------------------------------------------------------------------

  /** People from other casts, who are not on stage yet. */
  #newcomers(n, sex, taken) {
    if (n <= 0) return [];
    const names = new Set(taken.map((a) => a.who));
    return hundred(this.#seed + 1000, sex).filter((who) => !names.has(who)).slice(0, n).map((who) => new Actor(who));
  }

  /** Puts these hundred on stage. The others fade, those who are new come in from the sides. */
  #cast(line) {
    const next = new Set(line);
    for (const actor of this.#actors) if (!next.has(actor) && actor.goal) this.#leaving.push(actor);
    const here = new Set(this.#actors);
    this.#leaving = this.#leaving.filter((actor) => !next.has(actor));
    for (const actor of line) if (!here.has(actor)) actor.goal = null;
    this.#actors = [...line];
  }

  /** Sends everybody to where the present state wants them, or puts them there `now`. */
  #place(now = false, haste = 1) {
    const { w, h } = this.#size, f = this.#free;
    if (!w || !h) return Promise.resolve();
    const box = { x: f.left, y: f.top, w: Math.max(80, w - f.left - f.right), h: Math.max(80, h - f.top - f.bottom), gap: f.to > f.from ? { from: f.from, to: f.to } : null };
    const goals = arrange({ name: this.#name, joint: this.#joint, question: this.#question, ...this.#state }, this.#actors.map((a) => a.who), this.#order, box, this.#seed);
    const time = performance.now(), fading = this.#still && !now ? this.#snapshot() : null, moves = [];
    this.#actors.forEach((actor, i) => {
      const goal = Object.assign(goals[i], { haste });
      if (now || this.#still) return actor.settle(goal);
      if (!actor.goal) { // not on stage yet: in from the nearer side, with empty hands
        const side = goal.x < box.x + box.w / 2 ? -1 : 1, out = (side < 0 ? goal.x - box.x : box.x + box.w - goal.x) + goal.k * 40;
        actor.settle({ ...goal, x: goal.x + side * out, hold: null, name: null });
      }
      if (!same(actor, goal)) moves.push([actor, goal, this.#group(i)]);
    });
    this.#calm = null;
    // Those who count begin one after the other, the rest nearly together. The middle group gets its
    // tone with the rest, so that one sees at once who belongs together. They move when most of the
    // counted ones have, closer together.
    const many = (group) => moves.filter(([, , one]) => one === group).length, first = many("counted"), pause = Math.min(45, 1300 / Math.max(1, first)), after = first ? first * pause + 500 : 0, next = Math.min(20, 500 / Math.max(1, many("partly")));
    let turn = 0, second = 0;
    for (const [actor, goal, group] of moves) {
      const start = time + actor.who.temper * 260, soon = start + (goal.col ?? 0) * 9;
      if (group === "counted") actor.send(goal, start + turn++ * pause); else if (group === "partly") actor.send(goal, start + after + second++ * next, soon); else actor.send(goal, soon);
    }
    if (now || this.#still) this.#leaving = [];
    for (const actor of this.#leaving) if (!actor.fading) { actor.fading = true; actor.go({ ...actor.goal, tone: -1, pale: 0 }, time + actor.who.temper * 200, { time: 500 }); }
    this.#settled();
    if (now) this.#draw(time); // in the same frame as whatever has taken their place
    const settled = new Promise((done) => { this.#waiting.push(done); this.#run(true); });
    return fading ? Promise.all([settled, fading]).then(() => {}) : settled;
  }

  #settled() { for (const done of this.#waiting.splice(0)) done(); }

  // --- Frames ---------------------------------------------------------------------------------------------

  #resize() {
    const w = this.#element.clientWidth, h = this.#element.clientHeight, d = Math.min(3, devicePixelRatio || 1);
    if (!w || !h || (w === this.#size.w && h === this.#size.h && d === this.#size.d)) return;
    const first = !this.#size.w;
    this.#size = { w, h, d };
    this.#canvas.width = Math.round(w * d); this.#canvas.height = Math.round(h * d);
    const stand = !first && !this.#actors.some((actor) => actor.moving);
    this.#place(stand);
    if (!stand) this.#draw(performance.now()); // a canvas is empty once its size has changed
    if (first) this.#ready?.();
  }

  #stop() { cancelAnimationFrame(this.#frame); clearTimeout(this.#timer); this.#frame = this.#timer = 0; }

  /**
   * Runs frames for as long as somebody moves, then waits for the next small gesture. With `draw` the
   * next frame is painted even if nobody moves, also when that frame is already waiting or comes only
   * after a pause.
   */
  #run(draw = false) {
    this.#due ||= draw;
    if (this.#paused || this.#frame) return;
    clearTimeout(this.#timer); this.#timer = 0;
    this.#frame = requestAnimationFrame((now) => {
      this.#frame = 0;
      let moving = Boolean(this.#change);
      for (const actor of this.#actors) moving = actor.update(now) || moving;
      this.#leaving = this.#leaving.filter((actor) => { actor.update(now); if (!actor.moving) actor.fading = false; return actor.moving; });
      if (moving || this.#due) this.#draw(now);
      if (moving) return this.#run();
      this.#settled();
      this.#calm ??= now; // since when everybody has been where they belong
      this.#rest(now);
    });
  }

  /** Now and then one person looks round or digs on. Never with reduced motion or out of sight. */
  #rest(now) {
    const wait = 2400 + Math.random() * 3600;
    if (this.#still || this.#hidden || this.#paused || now + wait - this.#calm > this.#idleFor * 1000) return;
    this.#timer = setTimeout(() => {
      this.#timer = 0;
      if (this.#hidden) return;
      if (document.hidden) return this.#rest(performance.now());
      const { mode, front } = this.#state, among = mode === "show" && front > 0 && Math.random() < 0.7 ? front : COUNT;
      this.#actors[Math.floor(Math.random() * among)].fidget(performance.now());
      this.#run();
    }, wait);
  }

  /** The colours of the scene, as this visitor needs them. */
  get #scene() { return this.#bold ? bolder(SCENES[this.#name]) : SCENES[this.#name]; }

  #colours(now) {
    const scene = this.#scene;
    if (!this.#change) return scene;
    const t = (now - this.#change.start) / FADE;
    if (t < 1 && !this.#still) return between(this.#change.from, scene, ease(t));
    this.#change = null;
    return scene;
  }

  #draw(now) {
    this.#due = false;
    const { w, h, d } = this.#size, g = this.#pen, base = this.#scene, scene = this.#colours(now);
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = scene.ground; g.fillRect(0, 0, w, h);
    let prints = 8; // new ones in this frame, so that no frame takes long
    const items = [...this.#leaving, ...this.#actors].map((a) => {
      const item = { who: costume(a.who, this.#name), pose: a.pose, x: a.x, y: a.y, z: a.z, k: a.k, tone: a.tone, pale: a.pale, hold: a.hold && { ...a.hold, size: a.grip }, under: a.under, joined: a.goal.joined && a.grip > 0.5 };
      if (a.moving || a.gesture || scene !== base) return item;
      if (a.print?.goal !== a.goal || a.print.scene !== base || a.print.d !== d) a.print = prints-- > 0 ? { ...print(item, base, d), goal: a.goal, scene: base, d } : null;
      return { ...item, print: a.print };
    });
    paintCrowd(g, items, scene, d);
    const marked = this.#marked === null ? null : this.#actors[this.#marked];
    if (marked) this.#mark(g, marked, scene, d);
  }

  /** A small arrow above the head of the person somebody points at. */
  #mark(g, actor, scene, d) {
    const { head, top } = extent(actor), size = Math.max(7, 10 * actor.k);
    g.setTransform(d, 0, 0, d, 0, 0);
    g.beginPath(); g.moveTo(head - size, top - 3 - size * 1.3); g.lineTo(head + size, top - 3 - size * 1.3); g.lineTo(head, top - 3);
    g.closePath(); g.fillStyle = scene.ink; g.fill();
  }

  /** With reduced motion the old picture fades over the new one. */
  #snapshot() {
    this.#element.querySelector("[data-crowd-old]")?.remove();
    const old = document.createElement("canvas");
    old.width = this.#canvas.width; old.height = this.#canvas.height;
    old.style.cssText = this.#canvas.style.cssText;
    old.setAttribute("aria-hidden", "true"); old.setAttribute("data-crowd-old", "");
    old.getContext("2d").drawImage(this.#canvas, 0, 0);
    this.#canvas.after(old);
    return old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-out", fill: "forwards" }).finished.then(() => old.remove(), () => old.remove());
  }
}

const S = new Float64Array(FRAME);
/** Where somebody's head is, and how far they reach on the picture. */
function extent({ who, pose, x, y, k }) {
  joints(who.body, pose, S);
  const scale = k * who.tall, xs = [HEAD, HIP, R + KNEE, L + KNEE].map((joint) => x + S[joint * 3] * scale);
  return { head: xs[0], left: Math.min(...xs) - 10 * scale, right: Math.max(...xs) + 10 * scale, top: y + (S[HEAD * 3 + 1] - 13) * scale };
}

/** Is this person already doing just that? */
const same = (actor, goal) => {
  const old = actor.next?.goal ?? actor.goal;
  if (!old || old.name !== goal.name || old.tone !== goal.tone || old.pale !== goal.pale || old.under?.tone !== goal.under?.tone || old.x !== goal.x || old.y !== goal.y || old.k !== goal.k) return false;
  Object.assign(old, { z: goal.z, hold: goal.hold, under: goal.under, joined: goal.joined });
  if (!actor.moving) Object.assign(actor, { z: goal.z, hold: goal.hold });
  actor.print = null;
  return true;
};
