// How a person gets from one pose and place to the next, and the small things people do while waiting.
import { K, SIZE, mix, turned } from "./body.js";

const { cos, sin, floor, min, max, hypot, PI } = Math;
export const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// --- Walking --------------------------------------------------------------------------------------------

// One double step, for one leg: when, thigh, bend of the knee, foot.
const STEP = [[0, 23, 4, 18], [0.12, 18, 14, 0], [0.3, 3, 6, 0], [0.5, -13, 8, -10], [0.62, -7, 40, -38], [0.76, 16, 58, -14], [0.9, 25, 20, 10], [1, 23, 4, 18]];
function leg(p, first, phase) {
  phase -= floor(phase);
  let i = 1;
  while (STEP[i][0] < phase) i++;
  const a = STEP[i - 1], b = STEP[i], k = ease((phase - a[0]) / (b[0] - a[0]));
  const thigh = a[1] + (b[1] - a[1]) * k, bend = a[2] + (b[2] - a[2]) * k;
  p[first] = thigh; p[first + 1] = 0; p[first + 2] = thigh - bend; p[first + 3] = a[3] + (b[3] - a[3]) * k;
}
/** The body at a moment of the double step, 0 to 1. Facing right. */
function gait(phase, p) {
  p.fill(0);
  p[K.lean] = 3; p[K.curl] = 3;
  leg(p, K.thighR, phase); leg(p, K.thighL, phase + 0.5);
  const swing = cos(phase * 2 * PI);
  p[K.armR] = -4 - 20 * swing; p[K.foreR] = 12 - 24 * swing;
  p[K.armL] = -4 + 20 * swing; p[K.foreL] = 12 + 24 * swing;
  return p;
}
const STRIDE = 78; // how far a double step carries, in body units
const walking = new Float64Array(SIZE);

// --- Moving -----------------------------------------------------------------------------------------------

// The body does not move all at once: the head first, then the back, the legs, the arms.
const LAG = new Float64Array(SIZE);
LAG[K.yaw] = 0.04; LAG[K.x] = LAG[K.lift] = 0.1;
for (const key of ["lean", "curl", "tilt", "roll", "twist"]) LAG[K[key]] = 0.06;
for (const key of ["thigh", "wide", "shin", "foot"]) { LAG[K[key + "R"]] = 0.08; LAG[K[key + "L"]] = 0.14; }
for (const key of ["arm", "out", "fore", "in"]) { LAG[K[key + "R"]] = 0.2; LAG[K[key + "L"]] = 0.16; }

/** So long people take to glide to another place when only their room has changed, in milliseconds. */
export const GLIDE = 300;
/** So long the picture of somebody takes to come into sight, or to go. */
const SHOWING = 400;

/** Even speed with a gentle start and stop. */
const cruise = (t) => { const e = 0.14, v = 1 / (1 - e); return t < e ? (v * t * t) / (2 * e) : t > 1 - e ? 1 - (v * (1 - t) ** 2) / (2 * e) : v * (t - e / 2); };

// Small gestures: what moves, by how much, and how often it goes to and fro.
export const GESTURES = {
  look: [1700, 0.5, { look: 34, nod: 2 }], nod: [1100, 1, { nod: 9 }], sway: [2100, 1, { tilt: 2.4, roll: -2 }],
  dig: [1500, 1.5, { armR: -7, foreR: -15, lean: 2 }], sweep: [1500, 1, { armR: 9, foreR: 10, armL: 9, foreL: 12, lean: 3 }],
  wave: [1500, 2.5, { inR: 17 }], talk: [1500, 1.5, { foreL: 20, nod: -4 }], breathe: [2600, 0.5, { roll: 3 }], scrub: [1700, 2, { armR: 9, foreR: 13, nod: 3 }],
};

/**
 * When each of these moves begins, in milliseconds from now, and the least and the most time it takes.
 * The counted ones begin one after the other. Those in the middle take their tone `early`, together
 * with the others, so that one sees at once who belongs together; they move when most of the counted
 * ones have, and closer together, but so that nothing moves beside a text for five seconds. The others
 * move nearly together, and at once: they make room. `again` is for another number when they already
 * show one: whoever compares the two should not have to wait. With `together` all of them set off and
 * get there at nearly the same time.
 */
export function turns(moves, { again = false, together = false } = {}) {
  if (together) return moves.map(({ actor }) => ({ within: [1200, 1200], start: actor.who.temper * 130 }));
  const many = (group) => moves.filter((move) => move.group === group).length, first = many("counted");
  const [row, wait, rest, most] = again ? [360, 100, 250, 1700] : [1300, 500, 500, 2100], within = again ? [0, most] : undefined;
  const pause = min(45, row / max(1, first)), after = first ? first * pause + wait : 0, next = min(20, rest / max(1, many("partly")));
  let counted = 0, partly = 0;
  return moves.map(({ actor, goal, group }) => {
    const own = actor.who.temper * (again ? 130 : 260), soon = own + (goal.col ?? 0) * 9; // everybody has their own pace
    if (group === "counted") return { within, start: own + counted++ * pause };
    if (group === "partly") return { within: [0, most], start: own + after + partly++ * next, early: soon };
    return { within, start: soon };
  });
}

/** One person on the stage: where they are now and where they are going. */
export class Actor {
  constructor(who) {
    this.who = who;
    this.pose = new Float64Array(SIZE);
    this.x = this.y = this.z = this.tone = this.pale = 0; this.k = 1; // `tone` and `pale` are explained in paint.js
    this.goal = this.next = null; // where to: { x, y, z, k, tone, pale, pose, hold, via, under, joined }, and where to after that
    this.from = null; this.part = 0; this.early = null; // where they set off, how much of the way is done, and since when they change colour if that is not when they set off
    this.hold = null; this.holds = ""; this.grip = 1; // the things around the person, from which stance, how much is there
    this.moving = this.waits = this.stays = this.fresh = false; this.gesture = null; // `waits`: it is not yet their turn to move
    this.print = null; // a ready picture of them, for as long as they look like that. With `old` it is about to be made again
    this.fade = null; // while they come into sight at another place: how they were seen before (`past`), since when the new picture is there, and how much of it one sees (`part`)
    this.slip = null; // while they glide: how far from their place they are seen, { x, y, k }, since when, and how much of that is `left`
  }

  /**
   * Sets off for `goal` at the time `start`, and gets there `within` so much time. Whoever is still on
   * the move carries on until then. With `early` they change colour from that time on, unless they are
   * on their way to somewhere.
   */
  send(goal, start, { early = null, within } = {}) { if (this.moving && (early === null || !this.stays)) this.next = { goal, start, within }; else this.go(goal, start, { early, within }); }

  /** `time` is how long a change on the spot takes. */
  go(goal, start, { time = 900, early = null, within: [least, most] = [0, Infinity] } = {}) {
    this.next = this.fade = null; this.early = early; this.waits = false;
    const far = hypot(goal.x - this.x, (goal.y - this.y) * 1.6) / goal.k;
    this.stays = far < 1 && this.goal?.name === goal.name; // only the colours change
    this.from = { x: this.x, y: this.y, z: this.z, k: this.k, tone: this.tone, pale: this.pale, grip: this.grip, pose: Float64Array.from(this.pose), via: this.goal?.via, under: this.under };
    this.goal = goal; this.start = start; this.part = 0; this.gesture = null;
    this.walks = far > 30;
    this.steps = far / STRIDE;
    this.time = max(least, min(most, this.walks ? min(3400, 500 + far * 13) + (goal.time ?? 0) * 0.5 : goal.time ?? time));
    this.moving = true; this.fresh = this.fresh && this.holds === goal.name && this.grip < 1;
    if (this.holds === goal.name) this.hold = goal.hold;
  }

  /** Are they on their way, or about to be seen elsewhere? */
  get busy() { return this.moving || Boolean(this.next || this.fade); }

  /** The steps somebody stands on. New ones rise before they get there, old ones sink when they leave. */
  get under() {
    const { goal, from, moving, part } = this;
    if (!moving) return goal?.under ?? null;
    const t = ease(part * 2.2), old = from.under?.row.grown ?? (from.under ? 1 : 0), grown = goal.under ? old + (1 - old) * t : old * (1 - t), under = goal.under ?? from.under;
    const before = (from.under ?? under)?.tone;
    return under && grown > 0.02 ? { ...under, tone: before + (under.tone - before) * t, row: { ...under.row, grown } } : null;
  }

  /** The stage has moved under them: they and their way are so many pixels further down on it, until they get a new goal. */
  shift(by) { this.#carry(0, by); this.#leaves(by); }
  #carry(right, down, grown = 1) {
    const { from, goal, next } = this;
    for (const thing of [this, goal, goal?.under, from, from?.under, next?.goal, next?.goal?.under]) if (thing) { thing.x += right; thing.y += down; thing.z += down; thing.k *= grown; }
  }
  /** The picture of them before that still fades goes on where it was seen. */
  #leaves(by) { const past = this.fade?.past; if (past) { past.y += by; past.z += by; } }

  /**
   * Their place is elsewhere now, and `goal` says where. Nobody gets up for that. They go on with what they
   * do, or are about to do, and glide there from where they are seen, `by` pixels further down on the stage.
   */
  glide(goal, now, by = 0) {
    const last = this.next?.goal ?? this.goal, { x, y, k } = this.seen();
    this.#carry(goal.x - last.x, goal.y - last.y, goal.k / last.k);
    this.#leaves(by);
    if (this.print) this.print.old = true;
    if (this.next) this.next.goal = goal;
    else if (last.name !== goal.name && (!this.moving || this.part > 0)) this.send(goal, now); // with more or less room some do it in another way
    else {
      this.goal = goal;
      if (this.holds === goal.name) this.hold = goal.hold;
      if (!this.moving) ({ x: this.x, y: this.y, z: this.z, k: this.k } = goal);
    }
    this.slip = { x: x - this.x, y: y + by - this.y, k: k / this.k, start: null, left: 1 };
  }

  /** Where they are seen, or a `thing` of theirs, as long as they are not where they belong: { x, y, z, k }. */
  seen({ x, y, z, k } = this, slip = this.slip) {
    if (!slip) return { x, y, z, k };
    const part = slip.left ** 3, grown = 1 + (slip.k - 1) * part, down = slip.y * part;
    return { x: this.x + slip.x * part + (x - this.x) * grown, y: this.y + down + (y - this.y) * grown, z: z + down, k: k * grown };
  }

  /** Is there at once. */
  settle(goal = this.goal) {
    const { x, y, z, k, tone, pale = 0, hold, name } = goal;
    Object.assign(this, { goal, x, y, z, k, tone, pale, hold, holds: name, grip: 1, moving: false, waits: false, gesture: null, next: null, slip: null, print: null, fade: null });
    this.pose.set(goal.pose);
  }

  /**
   * Stops where they are. From the time `start` on they are at their goal, but nobody sees them get there: the
   * picture of them there comes into sight, and the one of before goes. Without a goal they only go.
   */
  appear(goal, start) { Object.assign(this, { moving: false, waits: false, gesture: null, next: { goal, start, fades: true } }); }
  #turn(now) {
    const { goal } = this.next, past = this.fade?.part < 0.5 ? this.fade.past : { ...this.seen(), print: this.print, under: this.under, name: this.goal.name };
    if (goal) this.settle(goal); else this.next = null;
    this.fade = { past, stays: past.x === goal?.x && past.y === goal.y && past.name === goal.name, leaves: !goal, since: goal ? null : now, part: 0 };
  }

  /** Moves on to the time `now`. True while there is something new to paint. */
  update(now) {
    const { slip } = this;
    if (slip) {
      slip.start ??= now; // it begins with the first frame, however long that took
      slip.left = 1 - (now - slip.start) / GLIDE;
      if (slip.left <= 0) this.slip = null;
    }
    if (this.next?.fades) { // there has to be a picture of them first
      if (now < this.next.start || !this.print) return true;
      this.#turn(now);
    }
    if (this.fade) {
      const { since, leaves } = this.fade;
      this.fade.part = since === null ? 0 : (now - since) / SHOWING;
      if (this.fade.part < 1) return true;
      this.fade = null;
      return !leaves;
    }
    if (this.gesture) return this.#gesture(now);
    if (!this.moving) return slip !== null;
    if (this.next && now >= this.next.start) this.go(this.next.goal, this.next.start, this.next);
    const t = (now - this.start) / this.time, { from, goal, pose } = this, dyed = ease(this.early === null ? t * 1.7 : (now - this.early) / 530);
    this.tone = from.tone + (goal.tone - from.tone) * dyed;
    this.pale = from.pale + ((goal.pale ?? 0) - from.pale) * dyed;
    this.part = min(1, t);
    this.waits = t <= 0 && dyed <= 0;
    if (!this.waits) this.print = null;
    if (t <= 0) return true;
    if (t >= 1) {
      const { next, slip } = this;
      this.settle();
      this.slip = slip;
      if (next) this.go(next.goal, next.start, next);
      return true;
    }
    const s = this.walks ? cruise(t) : ease(t), u = this.walks ? (t - 0.7) / 0.3 : t;
    this.x = from.x + (goal.x - from.x) * s;
    this.y = from.y + (goal.y - from.y) * s;
    this.k = from.k + (goal.k - from.k) * s;
    this.z = this.y + goal.z - goal.y;
    // Some movements pass through another pose: down on one knee first, then on both.
    const via = goal.via ?? from.via;
    for (let i = 0; i < SIZE; i++) {
      const e = ease((u - LAG[i]) / (1 - LAG[i])), a = from.pose[i], b = goal.pose[i], middle = via ? 2 * via[i] - (a + b) / 2 : (a + b) / 2;
      pose[i] = (1 - e) * (1 - e) * a + 2 * e * (1 - e) * middle + e * e * b;
    }
    if (this.walks) {
      gait(s * this.steps + this.who.temper, walking);
      mix(pose, goal.x < from.x ? turned(walking) : walking, min(ease(t / 0.12), 1 - ease((t - 0.8) / 0.2)), pose);
    }
    // Things are put away first and picked up last.
    if (this.holds !== goal.name) {
      this.grip = this.hold ? from.grip * (1 - ease(t * 5)) : 0;
      if (this.grip <= 0) { this.holds = goal.name; this.hold = goal.hold; this.fresh = true; }
    } else if (this.fresh) this.grip = ease((u - 0.3) / 0.7);
    return true;
  }

  /** Starts a small gesture on the spot. */
  fidget(now) {
    const name = this.goal.idle ?? (this.who.temper < 0.45 ? "look" : this.who.temper < 0.75 ? "nod" : "sway");
    this.gesture = { name, start: now };
  }
  #gesture(now) {
    const [time, times, change] = GESTURES[this.gesture.name], t = (now - this.gesture.start) / time;
    if (t >= 1) { this.gesture = null; this.pose.set(this.goal.pose); return true; }
    const swing = sin(t * times * 2 * PI) * (times === 0.5 ? 1 : sin(t * PI)), side = this.goal.pose[K.yaw] > 90 ? -1 : 1;
    for (const key in change) {
      // Somebody who faces left has swapped hands.
      const at = side < 0 && /[RL]$/.test(key) ? key.slice(0, -1) + (key.endsWith("R") ? "L" : "R") : key;
      this.pose[K[at]] = this.goal.pose[K[at]] + change[key] * swing * (key === "look" ? side : 1);
    }
    return true;
  }
}
