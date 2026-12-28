// A hundred drawn people who show with their bodies what happened to a hundred people.
//
//   const crowd = new Crowd(element, { seed, reducedMotion, lively, slow, onReady });   they walk in and stand about
//   crowd.area({ top: 400 });                       keep this many pixels free of people: they glide aside
//   crowd.area({ from: 500, to: 940 }, { now: true });      leave a gap for somebody while people arrive, at once
//   crowd.area({}, { walk: true });                 and close it: they hurry together
//   crowd.scene("kneel", { joint: "knee" });        change place and colours; everyone is unknown again
//   crowd.scene("ease", { joint: "hip", question: "hip-sudden" });      a few questions have poses of their own
//   crowd.known(0.4);                               share of the desks that have answered
//   await crowd.show({ counted: 13 });              13 do it, 87 don't
//   await crowd.show({ counted: 12, partly: 30 });  12 do it, 30 more do it with more trouble, 58 don't
//   await crowd.among({ like: 42 });                42 step forward, the others step back
//   await crowd.gather();                           those in front stay, others like them come in
//   crowd.attend(x, y);                             those near a point turn their heads to it, and away again
//   crowd.greet(x, y);                              they look up, and one of them waves
//   crowd.play(["kneel"], x, y);                    in the first scene a few near a point do what they hear of
//   crowd.stir();                                   somebody makes a small gesture, and one beside them looks
//   crowd.point(4); crowd.at(x, y);                 mark one person; find the one at a point, and their group
//   crowd.toSVG({ width, height, mono });           the same picture for print
//   crowd.palette                                   { ground, ink, accent, quiet, pale, paper, pen } of the scene
//
// Every call may come while the last one is still moving. Its promise resolves when people have
// settled, or as soon as a newer call has taken over. While the last ones settle, a few others look round,
// say hello or dig on, and soon after that everybody is at rest: movement beside a text is hard on some
// readers, so it ends within five seconds. From then on nobody moves unless a call asks for it. With
// `lively: false` they leave out these small gestures. Whoever has asked their computer for more contrast gets the groups
// further apart. Where a device can't keep up with a hundred people on their feet, only those walk whom
// a number is about, and the others come into sight where they belong. The crowd finds that out by
// itself, or `slow` says it.
import { FRAME, HEAD, HIP, K, KNEE, L, R, joints } from "./body.js";
import { hundred, random, shuffle } from "./people.js";
import { Actor, ease, strolls, turns } from "./motion.js";
import { COUNT, arrange, costume, playing } from "./stage.js";
import { between, bolder, paintCrowd, print } from "./paint.js";
import { SCENES } from "./scenes.js";
import { sight } from "./sight.js";
import { picture } from "./draw.js";

export { beats } from "./motion.js";
export { SCENES, sceneOf } from "./scenes.js";
export { icon, picture, row } from "./draw.js";

const whole = (n) => Math.min(COUNT, Math.max(0, Math.round(Number(n) || 0)));
const FADE = 320; // how long the colours of one scene take to become those of the next
const SLIDE = 240; // how long the picture slides if people were seen where words are now
const TOO_LONG = 30; // so many milliseconds may lie between two frames in which everybody moves
const AT_A_TIME = 8; // so many new pictures of people are made in one go, so that no frame takes long
const DOOR = 22; // the same for those who come in at the beginning: they are in sight at once
const WINGS = 40; // so far beyond the edge somebody waits who is about to come in, in units of their size
const ALIVE = 4700; // so long after a call the last small gesture has ended, in milliseconds
const MOMENTS = [0, 380, 640]; // when each of three small moments begins after the first one
const SMALL = 2250; // so long one of them takes at most
const REACH = 135; // so far from their heads people notice something, in units of their size
const PLAYERS = 4; // no more than so many people do what somebody writes about
const NEAR = 24; // so many pixels above their place heads are still clear of the words there

export class Crowd {
  #element;
  #canvas;
  #pen;
  #proof;
  #watch;
  #sight;
  #ready;
  #still;
  #seed;
  #everyone;
  #actors;
  #leaving = [];
  #order;
  #waiting = [];
  #bold;
  #name = "arrive";
  #joint = "knee";
  #question;
  #state = { mode: "arrive", share: 1, front: 0 };
  #free = { top: 0, left: 0, right: 0, bottom: 0, from: 0, to: 0 };
  #size = { w: 0, h: 0, d: 1 };
  #frame = 0;
  #due = false;
  #timer = 0;
  #paused = false;
  #hidden = false;
  #change = null;
  #marked = null;
  #lively;
  #chance;
  #seen = 0;
  #look; // how far down the screen the element was seen last, and what notes that
  #slow;
  #pauses = [];
  #last = 0;
  #onFoot = 0;
  #later = 0; // whether this device keeps up, the pauses between its last busy frames, when the last frame was, how many people were drawn anew in it, and the work that waits until nobody moves
  #walk = false;
  #way = {};
  #slide = null;
  #rows = {};
  #plays = new Map(); // whether people close a gap from the next frame on, how they were sent last, the slide of the picture, and how many stand in a row in each mode of this scene, and who plays what: { scene, nth, x }

  constructor(
    element,
    {
      seed = 7,
      reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches,
      moreContrast = matchMedia("(prefers-contrast: more), (forced-colors: active)").matches,
      lively = true,
      slow = null,
      onReady,
    } = {},
  ) {
    this.#element = element;
    this.#seed = seed;
    this.#still = reducedMotion;
    this.#bold = moreContrast;
    this.#lively = lively;
    this.#chance = random(seed + 5);
    this.#slow = slow;
    this.#ready = onReady;
    this.#canvas = document.createElement("canvas");
    this.#canvas.setAttribute("aria-hidden", "true");
    Object.assign(this.#canvas.style, {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      display: "block",
    });
    if (getComputedStyle(element).position === "static") element.style.position = "relative";
    element.append(this.#canvas);
    this.#pen = this.#canvas.getContext("2d", { alpha: false });
    this.#proof = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d");
    this.#everyone = hundred(seed).map((who) => new Actor(who));
    this.#actors = [...this.#everyone];
    this.#order = shuffle([...Array(COUNT).keys()], random(seed + 3)); // who gets their colours first
    this.#watch = new ResizeObserver(() => this.#resize());
    this.#watch.observe(element);
    this.#sight = new IntersectionObserver((changes) => {
      this.#hidden = !changes.at(-1).isIntersecting;
      if (!this.#hidden) this.#run();
    }); // a busy phone tells of several at once
    this.#sight.observe(element);
    this.#look = () => {
      if (!this.#walk) this.#seen = element.getBoundingClientRect().top;
    }; // whoever is about to walk sets off from where they were seen
    addEventListener("scroll", this.#look, { capture: true, passive: true });
    this.#resize();
  }

  get palette() {
    const { ground, ink, accent, quiet, pale, paper, pen } = SCENES[this.#name];
    return { ground, ink, accent, quiet, pale, paper, pen };
  }

  /**
   * Pixels along each edge that stay free of people. The ground still fills the whole element. While
   * people arrive they also leave a gap, if there is one: `from` and `to` pixels from the left edge.
   * When their room changes nobody gets up: everybody goes on with what they do and glides to their new
   * place, also if only the page has moved the element. For a new scene there is `now`: whoever stands is
   * there at once, and whoever moves goes on to there. With `walk` they hurry there, so that one sees how
   * a gap closes. They set off from where they were seen last, even if the page has moved the element
   * since then, or scrolls in the same moment. With reduced motion they are there at once.
   */
  area({ top = 0, left = 0, right = 0, bottom = 0, from = 0, to = 0 } = {}, { walk = false, now = false } = {}) {
    const next = { top, left, right, bottom, from, to },
      changes = Object.keys(next).some((edge) => next[edge] !== this.#free[edge]);
    this.#free = next;
    if (walk) this.#plays.clear();
    if (walk && !this.#still) {
      if (this.#keep() || changes) {
        this.#walk = true;
        this.#run(true);
      }
    } else if (changes || (!now && Math.abs(this.#moved) >= 0.5)) this.#refit({ now });
    else this.#look();
  }

  /** Changes place and colours. In every scene but `arrive` the hundred are still unknown. */
  scene(name, { joint = "knee", question } = {}) {
    if (!SCENES[name]) throw new Error(`There is no scene "${name}". There are: ${Object.keys(SCENES).join(", ")}.`);
    if (name !== this.#name) this.#change = { from: this.#colours(performance.now()), start: null }; // it begins with the next frame, as that of the page does
    if (name !== this.#name || question !== this.#question) this.#rows = {};
    this.#plays.clear();
    this.#name = name;
    this.#joint = joint;
    this.#question = question;
    this.#marked = null;
    this.#state = name === "arrive" ? { mode: "arrive", share: 1, front: 0 } : { mode: "ask", share: 0, front: 0 };
    if (name === "arrive") this.#cast(this.#everyone);
    return this.#place({ now: name !== "arrive" && this.#isSlow });
  }

  /** The share of the desks that have answered, 0 to 1. That many people get their colours. */
  known(share) {
    this.#state = { mode: "ask", share: Math.min(1, Math.max(0, Number(share) || 0)), front: 0 };
    return this.#place();
  }

  /** `counted` people do it, the next `partly` do it with more trouble, the others don't. */
  show({ counted, partly = 0 }) {
    const front = whole(counted),
      again = this.#state.mode === "show";
    this.#state = { mode: "show", share: 1, front, partly: Math.min(whole(partly), COUNT - front) };
    return this.#place({ again });
  }
  /** Short for show({ counted }). */
  split(counted) {
    return this.show({ counted });
  }

  /**
   * `like` people step forward out of the crowd of everyone, the others step back. With `sex`
   * ("woman" or "man") only women, or only men, stand in front.
   */
  among({ like, sex }) {
    const front = whole(like);
    let line = this.#everyone;
    if (sex) {
      const fits = line.filter((a) => a.who.sex === sex),
        others = line.filter((a) => a.who.sex !== sex);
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
    return this.#place({ soon: true });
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
    let place = null,
      z = -Infinity;
    this.#actors.forEach((actor, i) => {
      const { left, right, top, foot, depth } = extent(actor);
      if (x > left && x < right && y > top && y < foot + 4 && depth > z) {
        z = depth;
        place = i;
      }
    });
    return place === null ? null : { place, group: this.#group(place) };
  }

  /**
   * Those nearest to a point of the element turn their heads to it, at most `most` of them, and look away again when
   * nothing more comes. The others who still looked somewhere look away. `reach` is how far away they notice it, in pixels.
   */
  attend(x, y, { most = 7, reach } = {}) {
    if (!this.#answers) return;
    const now = performance.now(),
      near = this.#around(x, y, reach).slice(0, most),
      those = new Set(near.map(({ actor }) => actor));
    for (const { actor, far } of near) {
      const { temper } = actor.who;
      actor.heed(actor.towards(x, y), now + far * 170 + temper * 120, now + 1300 + temper * 1100);
    }
    for (const actor of this.#actors)
      if (actor.gaze && !those.has(actor)) actor.tire(now + 150 + actor.who.temper * 450);
    if (this.#actors.some((actor) => actor.gaze)) this.#run();
  }

  /** Those next to a point look up to it, and one of them who has a hand free waves. */
  greet(x, y) {
    if (!this.#answers) return;
    const near = this.#around(x, y, 1.6 * REACH * this.#actors[0].k).slice(0, 6),
      now = performance.now();
    this.attend(x, y - 30, { most: 6, reach: 1.6 * REACH * this.#actors[0].k });
    near.find(({ actor }) => isFree(actor) && !actor.gesture)?.actor.fidget(now + 260, { name: "hello" });
  }

  /**
   * While people stand about, a few of them near a point do what `scenes` are about, each on the spot, and those next
   * to them look. Whoever would disappear behind them steps aside. Whoever does something of it already goes on. With an
   * empty list all of them stand about again.
   */
  play(scenes, x, y) {
    if (this.#name !== "arrive" || (scenes.length && !this.#answers)) return;
    if (!scenes.length && !this.#plays.size) return; // to find out who is in sight takes a slow phone a moment
    const wanted = [...new Set(scenes)].slice(0, PLAYERS),
      each = Math.max(1, Math.floor(PLAYERS / Math.max(1, wanted.length)));
    const now = performance.now(),
      { goals, box } = this.#goals(new Map()),
      players = () => [...this.#plays].filter(([, play]) => play.scene),
      of = (scene) => players().filter(([, play]) => play.scene === scene);
    const does = (actor) => {
        const { scene, aside } = this.#plays.get(actor) ?? {};
        return scene ?? aside?.join();
      },
      names = this.#actors.map(does),
      before = players();
    const { step } = sight(
      goals,
      this.#actors.map(({ who }) => who),
      box,
    );
    /** Lets somebody play, if nobody is hidden then. */
    const plays = (i, play) => {
      const goal = !this.#plays.has(this.#actors[i]) && playing(goals[i], play.scene, play.nth, play.x, box),
        aside = goal && step(i, goal);
      if (!aside) return;
      this.#plays.set(this.#actors[i], play);
      for (const [j, { x, y }] of aside)
        this.#plays.set(this.#actors[j], {
          aside: [x - goals[j].x, y - goals[j].y].map((way) => way / goals[j].k),
          beside: this.#actors[i],
        });
    };
    this.#plays.clear();
    for (const [actor, play] of before)
      if (wanted.includes(play.scene) && of(play.scene).length < each) plays(this.#actors.indexOf(actor), play);
    // In front, where all of them is to be seen, and not side by side.
    const near = this.#actors
      .map((actor, i) => ({
        actor,
        i,
        goal: goals[i],
        far: Math.hypot(goals[i].x - x, goals[i].y - y) + goals[i].row * 60 * goals[i].k,
      }))
      .filter(({ actor, goal }) => goal.row < 2 && !actor.busy && !goal.hold)
      .sort((a, b) => a.far - b.far);
    const isClear = (goal) =>
      players().every(([other]) => Math.hypot(other.goal.x - goal.x, other.goal.y - goal.y) > 58 * goal.k);
    for (const scene of wanted) {
      for (const { i, goal } of near) {
        const nth = of(scene).length;
        if (nth >= each) break;
        if (isClear(goal)) plays(i, { scene, nth, x });
      }
    }
    if (this.#actors.every((actor, i) => does(actor) === names[i])) return;
    const line = players().map(([actor]) => actor);
    this.#goals().goals.forEach((goal, i) => {
      const actor = this.#actors[i];
      if (does(actor) === names[i]) return;
      const nth = line.indexOf(this.#plays.get(actor)?.beside ?? actor),
        start = now + 60 + Math.max(0, nth) * 170 + actor.who.temper * 90;
      actor.send(goal, start, { within: [0, 1100] });
      if (line.includes(actor)) actor.fidget(start + 1250);
    });
    for (const actor of line) {
      const { x: left, y: foot, k } = actor.goal;
      for (const { actor: other } of this.#around(left, foot - 60 * k).slice(1, 3))
        if (!this.#plays.has(other))
          other.heed(
            other.towards(left, foot - 45 * k),
            now + 350 + other.who.temper * 200,
            now + 2100 + other.who.temper * 500,
          );
    }
    this.#run();
  }

  /** One small moment: somebody does what they do here, and somebody beside them looks. */
  stir() {
    if (!this.#answers || this.#actors.some((actor) => actor.gesture || actor.busy)) return;
    this.#moment(this.#actors[Math.floor(this.#chance() * this.#doing)], performance.now() + 60);
    this.#run();
  }

  /** Everybody is where they are going, at once. Call it before printing or a screenshot. */
  finish() {
    this.#measure(); // in a tab behind others the browser has no next frame
    if (!this.#size.w) return;
    if (this.#walk) this.#send({ walk: true });
    this.#leaving = [];
    this.#change = this.#slide = null;
    this.#element.querySelector("[data-crowd-old]")?.remove();
    for (const actor of this.#actors) actor.settle(actor.next?.goal);
    this.#draw(performance.now());
    this.#settled();
  }

  /** The picture on the stage as SVG, laid out again for this size. `mono` is for black and white print. */
  toSVG({ width = this.#size.w, height = this.#size.h, mono = false, ground = !mono } = {}) {
    const { mode, share, front, partly } = this.#state;
    return picture({
      scene: this.#name,
      joint: this.#joint,
      question: this.#question,
      mode,
      share,
      front,
      partly,
      width,
      height,
      mono,
      ground,
      people: this.#actors.map((a) => a.who),
      order: this.#order,
      seed: this.#seed,
    });
  }

  pause() {
    this.#paused = true;
    this.#stop();
  }
  resume() {
    this.#paused = false;
    this.#run();
  }
  destroy() {
    this.pause();
    this.#watch.disconnect();
    this.#sight.disconnect();
    removeEventListener("scroll", this.#look, { capture: true });
    this.#canvas.remove();
    this.#settled();
  }

  /** What the person in a place belongs to while the hundred show something, otherwise null. */
  #group(place) {
    const { mode, front, partly = 0 } = this.#state;
    return mode !== "show" ? null : place < front ? "counted" : place < front + partly ? "partly" : "others";
  }

  /**
   * The page has moved the element, but people stay where they were seen, and walk from there. Where
   * words are now they can't stay: then they walk from below these, and the picture slides there. So
   * nobody jumps, and nobody is behind the words for longer than a glance. False if the element is
   * where it was.
   */
  #keep() {
    const seen = this.#seen,
      now = performance.now(),
      everybody = [...this.#actors, ...this.#leaving];
    this.#seen = this.#element.getBoundingClientRect().top;
    if (this.#hidden || !this.#size.w || Math.abs(seen - this.#seen) < 0.5) return false;
    const by = seen - this.#seen + this.#offset(now),
      high = this.#free.top - NEAR - by - Math.min(...everybody.map((actor) => extent(actor).top));
    for (const actor of everybody) actor.shift(by + Math.max(0, high));
    this.#slide = high > 0 ? { by: -high, start: Infinity } : null; // it starts with the next frame
    this.#draw(now);
    return true;
  }

  /**
   * Whether a hundred people on their feet are too much for this device. Then a new question is there at
   * once, because in it all stand in the shade: the old picture fades over the new one. And when the number
   * is shown, only those walk whom it is about. Of the others a picture comes into sight where they are now.
   * Others may be at work at the same time, so only the quickest of the last busy frames counts.
   */
  get #isSlow() {
    return this.#slow ?? (this.#pauses.length > 5 && Math.min(...this.#pauses) > TOO_LONG);
  }

  /** The same for the page, which can spare such a device some work, too. */
  get slow() {
    return this.#isSlow;
  }

  /** So many pixels the page has moved the element up the screen since people were seen there. */
  get #moved() {
    return this.#seen - this.#element.getBoundingClientRect().top;
  }

  /** So far from their place the whole picture is while it slides, in pixels. */
  #offset(now) {
    const left = this.#slide ? Math.min(1, 1 - (now - this.#slide.start) / SLIDE) : 0;
    if (left <= 0) this.#slide = null;
    return left > 0 ? this.#slide.by * left ** 3 : 0;
  }

  // --- Who is on stage ------------------------------------------------------------------------------------

  /** People from other casts, who are not on stage yet. */
  #newcomers(n, sex, taken) {
    if (n <= 0) return [];
    const names = new Set(taken.map((a) => a.who));
    return hundred(this.#seed + 1000, sex)
      .filter((who) => !names.has(who))
      .slice(0, n)
      .map((who) => new Actor(who));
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

  /**
   * Sends everybody to where the present state wants them, or puts them there `now`. `again` is for
   * another number of the same picture, and `soon` for people who come in while somebody waits for a number. The promise resolves when all of them have settled.
   */
  #place({ again = false, now = false, soon = false } = {}) {
    if (!this.#size.w) return Promise.resolve();
    now ||= this.#still;
    const changes = (now || !this.#walk) && this.#send({ again, now, soon }); // whoever is about to walk goes to what is wanted then
    const fading = now && (changes || this.#change) ? this.#snapshot() : null;
    if (now) this.#change = null;
    this.#settled();
    const settled = new Promise((done) => {
      this.#waiting.push(done);
      this.#run(true);
    });
    return fading ? Promise.all([settled, fading]).then(() => {}) : settled;
  }

  /**
   * The same picture in another place, for instance because the words beside it have become more. `now`
   * is for the words of a new scene.
   */
  #refit({ now = false } = {}) {
    if (!this.#size.w) return;
    const moving = this.#actors.some((actor) => actor.busy);
    if (this.#walk || (moving && this.#way.walk)) this.#walk = true;
    else if (!now && !this.#still && !this.#hidden) this.#glide();
    else {
      if (now) this.#rows = {}; // the best ones for this place
      this.#send(moving ? this.#way : { now: true });
    }
    this.#look();
    this.#draw(performance.now()); // in the same frame as whatever has taken their place. And a canvas is empty once its size has changed
    this.#run();
  }

  /** Everybody goes on with what they do, and glides to where they do that now. */
  #glide() {
    const by = this.#moved,
      now = performance.now(),
      { goals } = this.#goals();
    this.#actors.forEach((actor, i) => actor.glide(goals[i], now, by));
    for (const actor of this.#leaving) actor.shift(by);
  }

  /** What everybody should be doing in the present state, and where. In one scene they keep to their rows. */
  #goals(plays = this.#plays) {
    const { w, h } = this.#size,
      f = this.#free;
    const box = {
      x: f.left,
      y: f.top,
      w: Math.max(80, w - f.left - f.right),
      h: Math.max(80, h - f.top - f.bottom),
      gap: f.to > f.from ? { from: f.from, to: f.to } : null,
      floor: h,
    };
    const goals = arrange(
      {
        name: this.#name,
        joint: this.#joint,
        question: this.#question,
        ...this.#state,
        cols: this.#rows[this.#state.mode],
      },
      this.#actors.map((a) => a.who),
      this.#order,
      box,
      this.#seed,
    );
    this.#rows[this.#state.mode] = goals.cols;
    if (plays.size)
      this.#actors.forEach((actor, i) => {
        const { scene, nth, x, aside } = plays.get(actor) ?? {},
          goal = goals[i];
        if (scene) Object.assign(goal, playing(goal, scene, nth, x, box));
        else if (aside) Object.assign(goal, { x: goal.x + aside[0] * goal.k, y: goal.y + aside[1] * goal.k });
      });
    return { goals, box };
  }

  /**
   * Puts everybody there `now`, or tells them when to go. With `walk` all of them take the same time.
   * `since` is when they were told, if meanwhile only their place has changed: everybody keeps their
   * turn, so that it does not take longer. False if everybody does all that already.
   */
  #send({ now = false, again = false, walk = false, soon = false, since = performance.now() }) {
    this.#walk = false;
    this.#way = { again, walk, soon, since };
    const { goals, box } = this.#goals(),
      slow = this.#isSlow;
    /** On a slow device nobody walks who is to stand in the shade. */
    const appears = ({ tone, pale, under }) => slow && !tone && !pale && !under;
    const time = performance.now(),
      after = (wait) => Math.max(time, since + wait),
      moves = [];
    const strolling = this.#state.mode === "arrive" && !walk && this.#actors.every((actor) => !actor.goal);
    let changes = false;
    this.#actors.forEach((actor, i) => {
      const goal = goals[i];
      if (!(this.#change && appears(goal)) && same(actor, goal)) return;
      changes = true;
      if (now || this.#still) return actor.settle(goal);
      let far = 0;
      if (!actor.goal) {
        // not on stage yet: in from the nearer side, with empty hands
        const side = goal.x < box.x + box.w / 2 ? -1 : 1,
          out = (side < 0 ? goal.x - box.x : box.x + box.w - goal.x) + goal.k * (strolling ? DOOR : WINGS);
        far = out / goal.k;
        actor.settle({ ...goal, x: goal.x + side * out, hold: null, name: null });
      }
      moves.push({ actor, goal, far, group: this.#group(i) });
    });
    (strolling ? strolls(moves, this.#chance) : turns(moves, { again, soon, together: walk })).forEach(
      ({ start, early, within }, i) => {
        const { actor, goal } = moves[i];
        if (appears(goal)) actor.appear(goal, after(start));
        else
          actor.send(goal, after(start), {
            early: early === undefined ? null : after(early),
            within,
            enters: moves[i].far > 0,
          });
      },
    );
    if (now || this.#still) this.#leaving = [];
    for (const actor of this.#leaving)
      if (actor.next?.goal !== null && !actor.fade?.leaves) actor.appear(null, time + actor.who.temper * 200);
    if (changes && !again && !walk && this.#answers) this.#enliven(Math.max(time, since));
    return changes;
  }

  // --- Small gestures ---------------------------------------------------------------------------------------

  /** Whether people do more than they have to. Never with reduced motion, out of sight or where a frame takes long. */
  get #answers() {
    return (
      this.#lively &&
      !this.#still &&
      !this.#hidden &&
      !this.#paused &&
      !this.#isSlow &&
      this.#actors.every((actor) => actor.goal)
    );
  }

  /** So many people, from the first one on, the picture is about. */
  get #doing() {
    const { mode, front } = this.#state;
    return mode !== "arrive" && front > 0 ? front : COUNT;
  }

  /** The heads near a point, the nearest first: { actor, far }, from 0 to 1. Whoever sleeps or walks notices nothing. */
  #around(x, y, reach) {
    return this.#actors
      .filter((actor) => !actor.busy && !actor.goal.hold?.asleep)
      .map((actor) => {
        const { x: left, y: foot, k } = actor.seen();
        return { actor, far: Math.hypot(left - x, foot - 88 * k * actor.who.tall - y) / (reach ?? REACH * k) };
      })
      .filter(({ far }) => far < 1)
      .sort((a, b) => a.far - b.far);
  }

  /**
   * Three small moments in different parts of the crowd, one after the other. The first begins while the last ones are
   * still on their way, among those who are there already, and all of it has ended `ALIVE` after the call.
   */
  #enliven(since) {
    const last = Math.max(...this.#actors.map((actor) => actor.ends)),
      start = Math.min(last - 500, since + ALIVE - MOMENTS.at(-1) - SMALL),
      taken = new Set();
    const { w } = this.#size,
      some = this.#actors.slice(0, this.#doing),
      thirds = shuffle([0, 1, 2], this.#chance);
    MOMENTS.forEach((wait, i) => {
      const at = start + wait,
        here = some.filter((actor) => !taken.has(actor) && actor.ends < at),
        third = here.filter(({ goal }) => Math.floor((3 * goal.x) / w) === thirds[i]);
      const from = third.length ? third : here;
      if (from.length)
        this.#moment(from[Math.floor(this.#chance() * from.length)], at, {
          hello: i === 0 && this.#state.mode === "arrive",
          taken,
        });
    });
  }

  /** Somebody does what they do here, or says `hello`, and the two next to them look at them, one a little later than the other. */
  #moment(actor, at, { hello = false, taken = new Set() } = {}) {
    const { x, y, k } = actor.goal,
      says = hello && isFree(actor);
    actor.fidget(at, says ? { name: "hello" } : {});
    taken.add(actor);
    const beside = this.#actors
      .filter((one) => !taken.has(one) && one.ends < at && !one.goal.hold?.asleep)
      .map((one) => ({ one, far: Math.hypot(one.goal.x - x, 1.7 * (one.goal.y - y)) }))
      .filter(({ far }) => far < 110 * k)
      .sort((a, b) => a.far - b.far)
      .slice(0, 2);
    beside.forEach(({ one }, i) => {
      // Those who do the same go on with it. The others look.
      one.fidget(
        at + 240 + i * 330 + one.who.temper * 140,
        one.goal.idle && one.goal.idle === actor.goal.idle ? {} : { name: "look", to: one.towards(x, y - 60 * k) },
      );
      taken.add(one);
    });
  }

  #settled() {
    for (const done of this.#waiting.splice(0)) done();
  }

  // --- Frames ---------------------------------------------------------------------------------------------

  /**
   * Takes the size as it is now. The browser tells a new one only with its next frame, and then only if
   * it is not the one that it told last. A scroll bar may go and come back until then, so it is asked again.
   */
  #measure() {
    this.#resize();
    this.#watch.unobserve(this.#element);
    this.#watch.observe(this.#element);
  }

  #resize() {
    const w = this.#element.clientWidth,
      h = this.#element.clientHeight,
      d = Math.min(3, devicePixelRatio || 1);
    if (!w || !h || (w === this.#size.w && h === this.#size.h && d === this.#size.d)) return;
    const first = !this.#size.w;
    this.#size = { w, h, d };
    this.#canvas.width = Math.round(w * d);
    this.#canvas.height = Math.round(h * d);
    if (!first) return this.#refit();
    this.#place();
    this.#draw(performance.now());
    this.#ready?.();
  }

  #stop() {
    cancelAnimationFrame(this.#frame);
    clearTimeout(this.#timer);
    clearTimeout(this.#later);
    this.#frame = this.#timer = this.#later = this.#last = 0;
  }

  /**
   * Runs frames for as long as somebody moves. Heads that look at something need none until they turn away. With `draw` the
   * next frame is painted even if nobody moves, also when that frame is already waiting or comes only
   * after a pause.
   */
  #run(draw = false) {
    this.#due ||= draw;
    if (this.#paused || this.#frame) return;
    clearTimeout(this.#timer);
    clearTimeout(this.#later);
    this.#timer = 0;
    this.#frame = requestAnimationFrame((now) => {
      this.#frame = 0;
      if (this.#walk) {
        this.#measure();
        this.#keep();
        this.#send({ walk: true });
      } // the page may have scrolled since it told them to, or have become wider
      if (this.#change) this.#change.start ??= now;
      if (this.#slide?.start === Infinity) this.#slide.start = now;
      this.#look();
      if (this.#last && this.#onFoot > COUNT / 2) this.#pauses = [now - this.#last, ...this.#pauses.slice(0, 5)];
      this.#leaving = this.#leaving.filter((actor) => actor.update(now));
      let moving = Boolean(this.#change || this.#slide || this.#leaving.length),
        busy = moving;
      for (const actor of this.#actors) {
        moving = actor.update(now) || moving;
        busy ||= actor.busy || actor.slip !== null;
      }
      if (moving || this.#due) this.#draw(now);
      this.#last = moving ? now : 0;
      if (!busy) this.#settled(); // small gestures may still go on
      if (moving) return this.#run();
      this.#develop();
      const tired = Math.min(...this.#actors.map(({ gaze }) => gaze?.until ?? Infinity));
      if (tired < Infinity) this.#timer = setTimeout(() => this.#run(), Math.max(0, tired - now));
    });
  }

  /** Makes the pictures that are missing, a few at a time, once nobody moves. The next movement begins with them. */
  #develop() {
    if (this.#still) return;
    this.#later = setTimeout(() => {
      const missing = this.#actors.filter((actor) => !actor.lively && !this.#fits(actor.print));
      if (this.#hidden || !missing.length) return;
      for (const actor of missing.slice(0, AT_A_TIME / 2)) this.#develops(actor);
      this.#develop();
    }, 40);
  }
  /** Makes the picture of somebody as they are now. Browsers put off the painting until a picture is needed, and then a hundred would be due in one frame. So each is needed at once. */
  #develops(actor, scene = this.#scene) {
    const { d } = this.#size;
    actor.print = { ...print(this.#item(actor, 0, null), scene, d), scene, d };
    this.#proof.drawImage(actor.print.image, 0, 0);
  }
  /** Can a picture stand for somebody who stands still? */
  #fits(picture) {
    return picture?.scene === this.#scene && picture.d === this.#size.d && !picture.old;
  }

  /** The colours of the scene, as this visitor needs them. */
  get #scene() {
    return this.#bold ? bolder(SCENES[this.#name]) : SCENES[this.#name];
  }

  #colours(now) {
    const scene = this.#scene;
    if (!this.#change) return scene;
    const t = this.#change.start === null ? 0 : (now - this.#change.start) / FADE;
    if (t < 1 && !this.#still) return between(this.#change.from, scene, ease(t));
    this.#change = null;
    return scene;
  }

  /** What there is to paint of somebody at this moment, `off` pixels below their place. With `slip` null they have got there already. */
  #item(a, off = 0, slip = a.slip) {
    const place = (thing) => {
      const at = a.seen(thing, slip);
      return { ...thing, ...at, y: at.y + off, z: at.z + off };
    };
    return place({
      who: costume(a.who, this.#name),
      pose: a.pose,
      x: a.x,
      y: a.y,
      z: a.z,
      k: a.k,
      tone: a.tone,
      pale: a.pale,
      hold: a.hold && { ...a.hold, size: a.grip },
      under: a.under && place(a.under),
      joined: a.goal.joined && a.grip > 0.5,
    });
  }

  #draw(now) {
    this.#due = false;
    if (!this.#size.w) return; // nobody has a place yet
    const { w, h, d } = this.#size,
      g = this.#pen,
      base = this.#scene,
      scene = this.#colours(now),
      off = this.#offset(now),
      items = [];
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = scene.ground;
    g.fillRect(0, 0, w, h);
    let left = this.#still ? 0 : AT_A_TIME;
    this.#onFoot = 0;
    for (const a of [...this.#leaving, ...this.#actors]) {
      if (!a.under && !a.fade && (a.x <= -a.k * WINGS || a.x >= w + a.k * WINGS)) continue; // nobody sees them yet
      const item = this.#item(a, off),
        { fade } = a,
        goes = a.next?.fades,
        calm = scene === base && !a.lively,
        rests = fade ? !fade.leaves : calm && !a.moving;
      if ((goes ? !a.print : rests && !this.#fits(a.print)) && left-- > 0) this.#develops(a, goes ? scene : base);
      // For whoever is about to go any picture will do, and for whoever glides the one from before. For the others it has to fit.
      const print =
        goes || (rests && a.slip && a.print?.scene === base) || ((rests || (calm && a.waits)) && this.#fits(a.print))
          ? a.print
          : null;
      if (fade) {
        const { past, part, stays } = fade;
        if (print) fade.since ??= now;
        items.push({
          ...item,
          ...past,
          y: past.y + off,
          under: past.under && { ...past.under, row: { ...past.under.row, grown: 1 - part } },
          joined: false,
          clear: stays ? 1 : 1 - part,
        });
        if (print) items.push({ ...item, print, clear: part });
      } else {
        items.push({ ...item, print });
        if (!print) this.#onFoot++;
      }
    }
    paintCrowd(g, items, scene, d);
    const marked = this.#marked === null ? null : this.#actors[this.#marked];
    if (marked) this.#mark(g, marked, scene, d);
  }

  /** A small arrow above the head of the person somebody points at. */
  #mark(g, actor, scene, d) {
    const { head, top } = extent(actor),
      size = Math.max(7, 10 * actor.k);
    g.setTransform(d, 0, 0, d, 0, 0);
    g.beginPath();
    g.moveTo(head - size, top - 3 - size * 1.3);
    g.lineTo(head + size, top - 3 - size * 1.3);
    g.lineTo(head, top - 3);
    g.closePath();
    g.fillStyle = scene.ink;
    g.fill();
  }

  /** The old picture fades over the new one: with reduced motion, and where a hundred people can't walk. */
  #snapshot() {
    this.#element.querySelector("[data-crowd-old]")?.remove();
    const old = document.createElement("canvas");
    old.width = this.#canvas.width;
    old.height = this.#canvas.height;
    old.style.cssText = this.#canvas.style.cssText;
    old.setAttribute("aria-hidden", "true");
    old.setAttribute("data-crowd-old", "");
    old.getContext("2d").drawImage(this.#canvas, 0, 0);
    this.#canvas.after(old);
    const how = this.#still
      ? { duration: 220, easing: "ease-out" }
      : { duration: FADE, easing: "cubic-bezier(.3333, 0, .6667, 1)" }; // just as the ground of the page changes
    return old.animate([{ opacity: 1 }, { opacity: 0 }], { ...how, fill: "forwards" }).finished.then(
      () => old.remove(),
      () => old.remove(),
    );
  }
}

const S = new Float64Array(FRAME);
/** Where somebody's head is, how far they reach on the picture, and how far in front they are. */
function extent(actor) {
  const { who, pose } = actor,
    { x, y, z, k } = actor.seen();
  joints(who.body, pose, S);
  const scale = k * who.tall,
    xs = [HEAD, HIP, R + KNEE, L + KNEE].map((joint) => x + S[joint * 3] * scale);
  return {
    head: xs[0],
    left: Math.min(...xs) - 10 * scale,
    right: Math.max(...xs) + 10 * scale,
    top: y + (S[HEAD * 3 + 1] - 13) * scale,
    foot: y,
    depth: z,
  };
}

/** Can this person lift a hand to wave? */
const isFree = ({ goal }) =>
  !goal.hold && !goal.under && goal.pose[K.thighR] < 30 && goal.pose[K.thighL] < 30 && goal.pose[K.shinR] > -60;

/** Is this person already doing just that? */
const same = (actor, goal) => {
  const old = actor.next?.goal ?? actor.goal;
  if (
    !old ||
    old.name !== goal.name ||
    old.tone !== goal.tone ||
    old.pale !== goal.pale ||
    old.under?.tone !== goal.under?.tone ||
    old.x !== goal.x ||
    old.y !== goal.y ||
    old.k !== goal.k
  )
    return false;
  Object.assign(old, { z: goal.z, hold: goal.hold, under: goal.under, joined: goal.joined });
  if (!actor.moving) Object.assign(actor, { z: goal.z, hold: goal.hold });
  if (goal.hold) actor.print = null;
  return true;
};
