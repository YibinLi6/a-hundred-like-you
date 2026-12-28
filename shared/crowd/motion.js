// How a person gets from one pose and place to the next, and the small things people do while waiting.
import { K, SIZE, mix, turned } from "./body.js";

const { cos, sin, exp, floor, min, max, hypot, PI } = Math;
export const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// --- Walking --------------------------------------------------------------------------------------------

// One double step, for one leg: when, thigh, bend of the knee, foot.
const STEP = [
  [0, 23, 4, 18],
  [0.12, 18, 14, 0],
  [0.3, 3, 6, 0],
  [0.5, -13, 8, -10],
  [0.62, -7, 40, -38],
  [0.76, 16, 58, -14],
  [0.9, 25, 20, 10],
  [1, 23, 4, 18],
];
function leg(p, first, phase) {
  phase -= floor(phase);
  let i = 1;
  while (STEP[i][0] < phase) i++;
  const a = STEP[i - 1],
    b = STEP[i],
    k = ease((phase - a[0]) / (b[0] - a[0]));
  const thigh = a[1] + (b[1] - a[1]) * k,
    bend = a[2] + (b[2] - a[2]) * k;
  p[first] = thigh;
  p[first + 1] = 0;
  p[first + 2] = thigh - bend;
  p[first + 3] = a[3] + (b[3] - a[3]) * k;
}
/** The body at a moment of the double step, 0 to 1. Facing right. */
function gait(phase, p) {
  p.fill(0);
  p[K.lean] = 3;
  p[K.curl] = 3;
  leg(p, K.thighR, phase);
  leg(p, K.thighL, phase + 0.5);
  const swing = cos(phase * 2 * PI);
  p[K.armR] = -4 - 20 * swing;
  p[K.foreR] = 12 - 24 * swing;
  p[K.armL] = -4 + 20 * swing;
  p[K.foreL] = 12 + 24 * swing;
  return p;
}
const STRIDE = 78; // how far a double step carries, in body units
const walking = new Float64Array(SIZE);

// --- Moving -----------------------------------------------------------------------------------------------

// The body does not move all at once: the head first, then the back, the legs, the arms.
const LAG = new Float64Array(SIZE);
LAG[K.yaw] = 0.04;
LAG[K.x] = LAG[K.lift] = 0.1;
for (const key of ["lean", "curl", "tilt", "roll", "twist"]) LAG[K[key]] = 0.06;
for (const key of ["thigh", "wide", "shin", "foot"]) {
  LAG[K[key + "R"]] = 0.08;
  LAG[K[key + "L"]] = 0.14;
}
for (const key of ["arm", "out", "fore", "in"]) {
  LAG[K[key + "R"]] = 0.2;
  LAG[K[key + "L"]] = 0.16;
}

/** So long people take to glide to another place when only their room has changed, in milliseconds. */
export const GLIDE = 300;
/** So long the picture of somebody takes to come into sight, or to go. */
const SHOWING = 400;
/** A gesture that could not begin this long after its time does not begin at all, in milliseconds. */
const LATE = 700;
/** So long a walk takes that has not begun yet, as a guess. */
const LONG = 1500;

/** Even speed with a gentle start and stop. */
const cruise = (t) => {
  const e = 0.14,
    v = 1 / (1 - e);
  return t < e ? (v * t * t) / (2 * e) : t > 1 - e ? 1 - (v * (1 - t) ** 2) / (2 * e) : v * (t - e / 2);
};

/** The same for somebody who comes in: they are walking already when one sees them. */
const coming = (t) => {
  const e = 0.22,
    v = 1 / (1 - e / 2);
  return t < 1 - e ? v * t : 1 - (v * (1 - t) ** 2) / (2 * e);
};
/** This share of a walk is walking. In the rest of it they turn on the spot, the head first. */
const ON_FOOT = 0.87;

/** All who come in at the beginning are there after this time, and nobody walks longer than so much of it. In milliseconds. */
const ARRIVED = 3300,
  STROLL = 2450;
/**
 * When each of a hundred people sets off who come in for the first time: { start, within }. They come in twos and threes who will
 * stand side by side, each of these at a time of their own, and whoever has far to go sets off sooner. A few who
 * can hardly wait go ahead of all others. So they are a loose stream, and not a wall. `far` is how far each of them has to go, in body units.
 */
export function strolls(moves, chance) {
  const parties = new Map(),
    first = moves.map(({ far }) => far).sort((a, b) => b - a)[5];
  return moves.map(({ actor, goal, far }) => {
    const party = `${goal.row} ${Math.floor((goal.col + goal.row) / 3)}`,
      { temper } = actor.who;
    if (!parties.has(party)) parties.set(party, { late: max(0, chance() * 1.3 - 0.3), pace: 0.8 + chance() * 0.4 });
    if (far >= first) return { start: temper * 260, within: [1500 + temper * 500, 1500 + temper * 500] };
    const { late, pace } = parties.get(party),
      time = min(STROLL, (650 + far * 11) * pace);
    return { start: late * (ARRIVED - 200 - time) + temper * 200, within: [time, time] };
  });
}

// Small gestures: what moves, by how much, and how often it goes to and fro. Half a time means there and back.
export const GESTURES = {
  look: [1500, 0.5, { look: 34, nod: 2 }],
  hello: [1900, 0.5, { nod: -6, roll: -3 }],
  nod: [1100, 1, { nod: 9 }],
  sway: [2100, 1, { tilt: 2.4, roll: -2 }],
  dig: [1500, 1.5, { armR: -7, foreR: -15, lean: 2 }],
  sweep: [1500, 1, { armR: 9, foreR: 10, armL: 9, foreL: 12, lean: 3 }],
  wave: [1500, 2.5, { inR: 17 }],
  talk: [1500, 1.5, { foreL: 20, nod: -4 }],
  breathe: [2100, 0.5, { roll: 3 }],
  scrub: [1700, 2, { armR: 9, foreR: 13, nod: 3 }],
};

/**
 * When the groups of a number take their colours, in milliseconds after it: the first of the counted ones moves with
 * the number itself, then those in the middle turn pale, then the others step into the shade. Whoever writes about the
 * three can say each of them in its moment. `again` is for another number after the first one.
 */
export const beats = ({ again = false } = {}) => (again ? { partly: 150, others: 280 } : { partly: 300, others: 560 });

/**
 * When each of these moves begins, in milliseconds from now, and the least and the most time it takes.
 * The counted ones begin one after the other. Those in the middle and the others take their tone `early`, each
 * group in its beat, so that one sees soon who belongs together. Those in the middle move when most of the counted
 * ones have, and closer together, but so that nothing moves beside a text for five seconds. The others
 * move nearly together, and at once: they make room. `again` is for another number when they already
 * show one: whoever compares the two should not have to wait. `soon` is for people who come in while somebody waits for a number: nobody takes longer than that. With `together` all of them set off and
 * get there at nearly the same time.
 */
export function turns(moves, { again = false, soon: hurry = false, together = false } = {}) {
  if (together) return moves.map(({ actor }) => ({ within: [1200, 1200], start: actor.who.temper * 130 }));
  const many = (group) => moves.filter((move) => move.group === group).length,
    first = many("counted");
  const [row, wait, rest, most] = again ? [360, 100, 250, 1700] : [1300, 500, 500, 2100],
    within = again || hurry ? [0, most] : undefined;
  const pause = min(45, row / max(1, first)),
    after = first ? first * pause + wait : 0,
    next = min(20, rest / max(1, many("partly"))),
    beat = beats({ again });
  let counted = 0,
    partly = 0;
  return moves.map(({ actor, goal, group }) => {
    const own = actor.who.temper * (again ? 130 : 260),
      soon = own + (goal.col ?? 0) * 9; // everybody has their own pace
    if (group === "counted")
      return counted++ ? { within, start: own + (counted - 1) * pause } : { within: [0, 850], start: 0 }; // the first one with the number, and at once
    const early = group ? beat[group] + soon / 2 : undefined;
    if (group === "partly") return { within: [0, most], start: own + after + partly++ * next, early };
    return { within, start: soon, early };
  });
}

/** Half a gesture is there soon, stays for a moment, and takes its time to go back. */
const there = (t) => ease(t / 0.24) * (1 - ease((t - 0.62) / 0.38));
// Whoever says hello lifts this hand in front of them, so that it does not go through a neighbour, and it waves.
const LIFTED = { armR: 158, outR: 24, foreR: 180 },
  WAVES = 16;
/** So long a head needs to follow what it looks at, in milliseconds. */
const FOLLOWS = 105;

/** One person on the stage: where they are now and where they are going. */
export class Actor {
  constructor(who) {
    this.who = who;
    this.pose = new Float64Array(SIZE);
    this.x = this.y = this.z = this.tone = this.pale = 0;
    this.k = 1; // `tone` and `pale` are explained in paint.js
    this.goal = this.next = null; // where to: { x, y, z, k, tone, pale, pose, hold, via, under, joined }, and where to after that
    this.from = null;
    this.part = 0;
    this.early = null; // where they set off, how much of the way is done, and since when they change colour if that is not when they set off
    this.hold = null;
    this.holds = "";
    this.grip = 1; // the things around the person, from which stance, how much is there
    this.moving = this.waits = this.stays = this.fresh = false; // `waits`: it is not yet their turn to move
    this.gesture = null; // { name, start, to }: what they do on the spot, from `start` on, and where a look goes: { look, nod }
    this.gaze = null; // { to, since, until, look, nod }: what their head follows between these times, and how far it has turned
    this.print = null; // a ready picture of them, for as long as they look like that. With `old` it is about to be made again
    this.fade = null; // while they come into sight at another place: how they were seen before (`past`), since when the new picture is there, and how much of it one sees (`part`)
    this.slip = null; // while they glide: how far from their place they are seen, { x, y, k }, since when, and how much of that is `left`
  }

  /**
   * Sets off for `goal` at the time `start`, and gets there `within` so much time. Whoever is still on
   * the move carries on until then. With `early` they change colour from that time on, unless they are
   * on their way to somewhere.
   */
  send(goal, start, { early = null, within, enters = false } = {}) {
    this.gesture = null;
    if (this.moving && (early === null || !this.stays)) this.next = { goal, start, within };
    else this.go(goal, start, { early, within, enters });
  }

  /** `time` is how long a change on the spot takes. */
  go(goal, start, { time = 900, early = null, within: [least, most] = [0, Infinity], enters = false } = {}) {
    this.next = this.fade = null;
    this.early = early;
    this.waits = false;
    const far = hypot(goal.x - this.x, (goal.y - this.y) * 1.6) / goal.k;
    this.stays = far < 1 && this.goal?.name === goal.name; // only the colours change
    this.from = {
      x: this.x,
      y: this.y,
      z: this.z,
      k: this.k,
      tone: this.tone,
      pale: this.pale,
      grip: this.grip,
      pose: Float64Array.from(this.pose),
      via: this.goal?.via,
      under: this.under,
    };
    this.goal = goal;
    this.start = start;
    this.enters = enters;
    this.part = 0;
    this.gaze = null;
    this.walks = far > 30;
    this.steps = far / STRIDE;
    this.time = max(
      least,
      min(most, this.walks ? min(3400, 500 + far * 13) + (goal.time ?? 0) * 0.5 : (goal.time ?? time)),
    );
    this.moving = true;
    this.fresh = this.fresh && this.holds === goal.name && this.grip < 1;
    if (this.holds === goal.name) this.hold = goal.hold;
  }

  /** Are they on their way, or about to be seen elsewhere? */
  get busy() {
    return this.moving || Boolean(this.next || this.fade);
  }
  /** When they will be there, as far as one can say now. */
  get ends() {
    const { next } = this;
    return next ? next.start + min(next.within?.[1] ?? LONG, LONG) : this.moving ? this.start + this.time : 0;
  }
  /** Do they move on the spot, so that no ready picture will do? */
  get lively() {
    return Boolean(this.gaze || this.gesture?.begun);
  }

  /** The steps somebody stands on. New ones rise before they get there, old ones sink when they leave. */
  get under() {
    const { goal, from, moving, part } = this;
    if (!moving) return goal?.under ?? null;
    const t = ease(part * 2.2),
      old = from.under?.row.grown ?? (from.under ? 1 : 0),
      grown = goal.under ? old + (1 - old) * t : old * (1 - t),
      under = goal.under ?? from.under;
    const before = (from.under ?? under)?.tone;
    return under && grown > 0.02
      ? { ...under, tone: before + (under.tone - before) * t, row: { ...under.row, grown } }
      : null;
  }

  /** The stage has moved under them: they and their way are so many pixels further down on it, until they get a new goal. */
  shift(by) {
    this.#carry(0, by);
    this.#leaves(by);
  }
  #carry(right, down, grown = 1) {
    const { from, goal, next } = this;
    for (const thing of [this, goal, goal?.under, from, from?.under, next?.goal, next?.goal?.under])
      if (thing) {
        thing.x += right;
        thing.y += down;
        thing.z += down;
        thing.k *= grown;
      }
  }
  /** The picture of them before that still fades goes on where it was seen. */
  #leaves(by) {
    const past = this.fade?.past;
    if (past) {
      past.y += by;
      past.z += by;
    }
  }

  /**
   * Their place is elsewhere now, and `goal` says where. Nobody gets up for that. They go on with what they
   * do, or are about to do, and glide there from where they are seen, `by` pixels further down on the stage.
   */
  glide(goal, now, by = 0) {
    const last = this.next?.goal ?? this.goal,
      { x, y, k } = this.seen();
    this.#carry(goal.x - last.x, goal.y - last.y, goal.k / last.k);
    this.#leaves(by);
    if (this.print) this.print.old = true;
    if (this.next) this.next.goal = goal;
    else if (last.name !== goal.name && (!this.moving || this.part > 0))
      this.send(goal, now); // with more or less room some do it in another way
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
    const part = slip.left ** 3,
      grown = 1 + (slip.k - 1) * part,
      down = slip.y * part;
    return {
      x: this.x + slip.x * part + (x - this.x) * grown,
      y: this.y + down + (y - this.y) * grown,
      z: z + down,
      k: k * grown,
    };
  }

  /** Is there at once. */
  settle(goal = this.goal) {
    const { x, y, z, k, tone, pale = 0, hold, name } = goal;
    Object.assign(this, {
      goal,
      x,
      y,
      z,
      k,
      tone,
      pale,
      hold,
      holds: name,
      grip: 1,
      moving: false,
      waits: false,
      gesture: null,
      gaze: null,
      next: null,
      slip: null,
      print: null,
      fade: null,
    });
    this.pose.set(goal.pose);
  }

  /**
   * Stops where they are. From the time `start` on they are at their goal, but nobody sees them get there: the
   * picture of them there comes into sight, and the one of before goes. Without a goal they only go.
   */
  appear(goal, start) {
    Object.assign(this, { moving: false, waits: false, gesture: null, gaze: null, next: { goal, start, fades: true } });
  }
  #turn(now) {
    const { goal } = this.next,
      past =
        this.fade?.part < 0.5
          ? this.fade.past
          : { ...this.seen(), print: this.print, under: this.under, name: this.goal.name };
    if (goal) this.settle(goal);
    else this.next = null;
    this.fade = {
      past,
      stays: past.x === goal?.x && past.y === goal.y && past.name === goal.name,
      leaves: !goal,
      since: goal ? null : now,
      part: 0,
    };
  }

  /** Moves on to the time `now`. True while there is something new to paint. */
  update(now) {
    const { slip } = this;
    if (slip) {
      slip.start ??= now; // it begins with the first frame, however long that took
      slip.left = 1 - (now - slip.start) / GLIDE;
      if (slip.left <= 0) this.slip = null;
    }
    if (this.next?.fades) {
      // there has to be a picture of them first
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
    if (!this.moving) return this.#live(now) || slip !== null;
    if (this.next && now >= this.next.start) this.go(this.next.goal, this.next.start, this.next);
    const t = (now - this.start) / this.time,
      { from, goal, pose } = this,
      dyed = ease(this.early === null ? t * 1.7 : (now - this.early) / 530);
    this.tone = from.tone + (goal.tone - from.tone) * dyed;
    this.pale = from.pale + ((goal.pale ?? 0) - from.pale) * dyed;
    this.part = min(1, t);
    this.waits = t <= 0 && dyed <= 0;
    if (!this.waits) this.print = null;
    if (t <= 0) return true;
    if (t >= 1) {
      const { next, slip, gesture } = this;
      this.settle();
      Object.assign(this, { slip, gesture });
      if (next) this.go(next.goal, next.start, next);
      return true;
    }
    const s = this.walks ? (this.enters ? coming : cruise)(min(1, t / ON_FOOT)) : ease(t),
      u = this.walks ? (t - 0.7) / 0.3 : t;
    this.x = from.x + (goal.x - from.x) * s;
    this.y = from.y + (goal.y - from.y) * s;
    this.k = from.k + (goal.k - from.k) * s;
    this.z = this.y + goal.z - goal.y;
    // Some movements pass through another pose: down on one knee first, then on both.
    const via = goal.via ?? from.via;
    for (let i = 0; i < SIZE; i++) {
      const e = ease((u - LAG[i]) / (1 - LAG[i])),
        a = from.pose[i],
        b = goal.pose[i],
        middle = via ? 2 * via[i] - (a + b) / 2 : (a + b) / 2;
      pose[i] = (1 - e) * (1 - e) * a + 2 * e * (1 - e) * middle + e * e * b;
    }
    if (this.walks) {
      gait(s * this.steps + this.who.temper, walking);
      const { [K.yaw]: yaw, [K.look]: look } = pose,
        way = goal.x < from.x ? turned(walking) : walking,
        sets = this.enters ? 1 : ease(t / 0.12);
      mix(pose, way, min(sets, 1 - ease((t - ON_FOOT + 0.1) / 0.13)), pose);
      // The last step ends, the head turns to where they will look, and the body goes after it.
      const turns = min(sets, 1 - ease((t - ON_FOOT + 0.07) / (1 - ON_FOOT + 0.07))),
        faces = min(sets, 1 - ease((t - ON_FOOT + 0.1) / 0.14));
      pose[K.yaw] = yaw + (way[K.yaw] - yaw) * turns;
      pose[K.look] = (yaw + look - way[K.yaw]) * (1 - faces) + way[K.yaw] - pose[K.yaw];
    }
    // Things are put away first and picked up last.
    if (this.holds !== goal.name) {
      this.grip = this.hold ? from.grip * (1 - ease(t * 5)) : 0;
      if (this.grip <= 0) {
        this.holds = goal.name;
        this.hold = goal.hold;
        this.fresh = true;
      }
    } else if (this.fresh) this.grip = ease((u - 0.3) / 0.7);
    return true;
  }

  /** What somebody would do now if nobody told them anything. */
  get habit() {
    return this.goal.idle ?? (this.who.temper < 0.45 ? "look" : this.who.temper < 0.75 ? "nod" : "sway");
  }

  /** Makes a small gesture on the spot at the time `start`, or as soon as they are there. A look can go to a point, see `towards`. */
  fidget(start, { name = this.habit, to = null } = {}) {
    this.gesture = { name, start, to, begun: false };
  }

  /** Follows a point with the head `since` a time `until` another one. Whoever follows one already goes on with that. */
  heed(to, since, until) {
    this.gaze = { look: 0, nod: 0, last: since, ...this.gaze, to, until, since: this.gaze?.since ?? since };
  }
  /** Looks away soon, at the time `until`. */
  tire(until) {
    if (this.gaze) this.gaze.until = min(this.gaze.until, until);
  }

  /** How far the head has to turn so that somebody looks at a point of the stage. Nobody can look behind their back. */
  towards(x, y) {
    const { pose, k } = this.goal,
      right = max(-1, min(1, (x - this.x) / (k * 70))),
      up = (this.y - 88 * k * this.who.tall - y) / (k * 100);
    return { look: max(-64, min(64, 90 - 78 * right - pose[K.yaw])), nod: max(-13, min(12, -13 * up)) };
  }

  /** The small things on top of what they do. True while there is something new to paint, or while a gesture is about to begin. */
  #live(now) {
    const { gesture, gaze, goal, pose } = this;
    if (!gesture && !gaze) return false;
    if (gesture && !gesture.begun) {
      if (now < gesture.start) {
        if (!gaze) return true;
      } else if (now - gesture.start > LATE)
        this.gesture = null; // the moment has passed
      else Object.assign(gesture, { begun: true, start: now });
    }
    pose.set(goal.pose);
    const gestures = this.gesture !== null && (!gesture.begun || this.#gesture(now)),
      gazes = gaze !== null && this.#gaze(now);
    return gestures || gazes || (gesture !== null && this.gesture === null) || (gaze !== null && this.gaze === null);
  }

  #gesture(now) {
    const { name, start, to } = this.gesture,
      [time, times, change] = GESTURES[name],
      t = (now - start) / time,
      { goal, pose } = this;
    if (t >= 1) {
      this.gesture = null;
      return true;
    }
    const swing = times === 0.5 ? there(t) : sin(t * times * 2 * PI) * sin(t * PI),
      side = goal.pose[K.yaw] > 90 ? -1 : 1;
    // Somebody who faces left has swapped hands.
    const own = (key) => K[side < 0 && /[RL]$/.test(key) ? key.slice(0, -1) + (key.endsWith("R") ? "L" : "R") : key];
    if (to) for (const key in to) pose[K[key]] += to[key] * swing;
    else for (const key in change) pose[own(key)] += change[key] * swing * (key === "look" ? side : 1);
    if (name === "hello") {
      for (const key in LIFTED) {
        const at = own(key);
        pose[at] += (LIFTED[key] - pose[at]) * swing;
      }
      pose[own("inR")] += WAVES * sin(t * 3 * 2 * PI) * swing;
    }
    return true;
  }

  #gaze(now) {
    const { gaze, pose } = this,
      { to, since, until, last } = gaze,
      follows = now >= since && now < until,
      part = 1 - exp(-max(0, now - last) / FOLLOWS);
    gaze.last = now;
    let far = 0;
    for (const key of ["look", "nod"]) {
      const left = (follows ? to[key] : 0) - gaze[key];
      gaze[key] += Math.abs(left) < 0.5 ? left : left * part;
      far = max(far, Math.abs(left));
      pose[K[key]] += gaze[key];
    }
    if (now >= until && far === 0) {
      this.gaze = null;
      return true;
    }
    return now < since || far > 0;
  }
}
