// Everything a body does here, by name. People face right; `stance` can turn them round.
// A stance is { pose, hold }: `hold` names the things in the right (nearer) and left hand, behind and
// before the person.
import { FRAME, L, R, SHOULDER, joints, pose, reach, turned } from "./body.js";

const SIDE = { yaw: 0, lean: 1, curl: 2, thighR: 3, shinR: -1, thighL: -4, shinL: -7, armR: -2, foreR: 10, armL: 4, foreL: 14 };
const KNEES = { shinR: -88, footR: -100, shinL: -88, footL: -100 };
const SEAT = { thighR: 87, shinR: 3, thighL: 83, shinL: 9 };
const READ = { yaw: 46, thighR: 88, thighL: 85, shinR: 2, shinL: 9, lean: -5, curl: 5, nod: 9 };
const STRIDE = { thighR: 23, shinR: 15, footR: 16, thighL: -14, shinL: -34, footL: -26 };

// Hands reach for points [forward, up] from the ground between the feet, worked out on an average body.
// Feet can stand on points too, on a stair for example, with the hip above them.
const AVERAGE = { thigh: 23, shin: 22, low: 13, up: 18, neck: 10.6, upper: 15.6, fore: 13.8, shoulder: 9.4, hip: 5.4, stoop: 6 };
const S = new Float64Array(FRAME);
function hands(spec, base, [right, left]) {
  joints(AVERAGE, pose({ ...spec, yaw: 0 }, base), S);
  const out = { ...spec };
  for (const [first, key, to] of [[R, "R", right], [L, "L", left]]) if (to) {
    const at = (first + SHOULDER) * 3;
    [out["arm" + key], out["fore" + key]] = reach(AVERAGE.upper, AVERAGE.fore + 3.6, to[0] - S[at], to[1] + S[at + 1], -1);
  }
  return out;
}

export const RISE = 12; // height of a stair, in body units
const onStep = ([hf, hu], right, left) => {
  const spec = {};
  for (const [key, [f, u, turn = 0]] of [["R", right], ["L", left]]) [spec["thigh" + key], spec["shin" + key], spec["foot" + key]] = [...reach(AVERAGE.thigh, AVERAGE.shin, f - hf, u + 4 - hu, 1), turn];
  return { ...spec, x: hf };
};

/**
 * A stance from angles, from where the hands should be, and from things. `shift` centres wide poses
 * on their place; `via`, `time` and `idle` say how to get there and what to do there, see motion.js.
 * `clear` is for things on the ground ahead, which somebody further forward would hide.
 */
const make = (base) => (spec, { at, via, time, idle, clear = false, shift = 0, ...things } = {}) => ({ pose: pose(at ? hands(spec, base, at) : spec, base), hold: Object.keys(things).length ? things : null, via, time, idle, clear, shift });
const front = make(undefined), side = make(SIDE);

export const POSES = {
  // --- Standing about: what people do when nobody has asked them anything ------------------------------
  stand: front({}),
  look: front({ look: 24, roll: 3 }),
  three: front({ yaw: 58 }),
  profile: side({}),
  clasped: front({ yaw: 76, inR: -42, inL: -42, foreR: 34, foreL: 30, outR: 14, outL: 14 }),
  behind: side({ yaw: 12, curl: 0, lean: -1 }, { at: [[-9, 47], [-8, 49]] }),
  akimbo: front({ yaw: 68, outR: 40, inR: -50, foreR: 4 }),
  folded: front({ yaw: 72, armR: 16, foreR: 74, outR: 12, inR: -56, armL: 20, foreL: 70, outL: 12, inL: -56 }),
  bag: front({ yaw: 62, armR: 2, foreR: 74, outR: 10, inR: -14 }, { [R]: "handbag" }),
  stick: front({ yaw: 62 }, { at: [[15, 47]], [R]: "stick" }),
  ground: front({ yaw: 60, nod: 14 }), // a glance at the ground
  // Only in colour, and only where people arrive.
  chat: side({ yaw: 16, nod: -4, armL: 14, foreL: 136 }, { idle: "talk" }),
  listen: side({ yaw: 14, nod: 3, roll: 3 }, { at: [[-9, 47], [-8, 49]] }),
  wave: front({ yaw: 82, outR: 146, inR: 170 }, { idle: "wave" }),
  // What somebody does among the others, with hardly more room than they stand in, when they hear of it.
  tread: side({ yaw: 8, thighR: 62, shinR: -8, footR: 2, thighL: -2, shinL: -4, lean: 5, curl: 3, nod: 8, armR: -14, foreR: 4, armL: 16, foreL: 42 }), // a foot goes up as on a stair
  dream: front({ roll: 24, tilt: 2, nod: 4, armR: 51, outR: -49, foreR: 187, inR: -36, armL: 43, foreL: 184, inL: 7 }), // the head on two hands
  paper: front({ yaw: 66, nod: 8, armR: 26, foreR: 96, armL: 26, foreL: 96, inR: -6, inL: -6 }, { before: "paper" }),
  dog: side({ yaw: 10 }, { at: [null, [17, 50]], [L]: "dog" }),

  atSteps: front({ yaw: 60, nod: 5, x: -30 }, { behind: "stepsAhead" }), // waiting at the foot of the stairs
  atStop: front({ yaw: 62, look: -10 }, { behind: "busStop" }),
  // --- Kneeling ----------------------------------------------------------------------------------------
  kneel: side({ ...KNEES, lean: 22, curl: 14, nod: 14, thighR: 9, thighL: 15, x: -8 }, { at: [[21, 17], [25, 25]], [R]: "trowel", before: "flowers", via: "kneelOne", time: 1300, idle: "dig" }),
  kneelOne: side({ ...KNEES, lean: 18, curl: 14, nod: 16, thighR: -6, thighL: 86, shinL: 4, footL: 0, x: -10 }, { at: [[19, 18], [26, 34]], [R]: "trowel", before: "flowers", time: 1100, idle: "dig" }),
  kneelReach: side({ ...KNEES, lean: 34, curl: 15, nod: 6, thighR: 20, thighL: 26, x: -12 }, { at: [[21, 16], [28, 13]], [R]: "trowel", before: "flowers", via: "kneelOne", time: 1300, idle: "dig" }),

  kneelRest: side({ ...KNEES, lean: 7, curl: 8, nod: 10, thighR: 68, thighL: 74, x: -22 }, { at: [[17, 27], [20, 33]], [R]: "trowel", before: "flowers", via: "kneelOne", time: 1300, idle: "nod" }), // back on the heels, to look at what is done
  kneelBrow: side({ ...KNEES, yaw: 14, lean: 3, curl: 5, nod: -3, thighR: 3, thighL: 9, x: -8 }, { at: [[7, 71], [18, 30]], before: "flowers", via: "kneelOne", time: 1300, idle: "nod" }), // the back of a hand on the forehead

  kneelPush: side({ ...KNEES, lean: 15, curl: 10, nod: 12, thighR: -4, thighL: 86, shinL: 4, footL: 0, x: -10 }, { at: [[11, 31], [15, 31]], time: 1500 }),
  kneelLow: side({ ...KNEES, lean: 27, curl: 14, nod: 20, thighR: -10, thighL: 84, shinL: 2, footL: 0, x: -10 }, { at: [[11, 31], [15, 31]], time: 1600 }),
  kneelRise: side({ lean: 21, curl: 8, nod: -8, thighR: -22, shinR: -70, footR: -62, thighL: 66, shinL: 2, footL: 0, x: -8 }, { at: [[11, 31], [15, 31]], via: "kneelPush", time: 1700 }), // the knee has just left the ground
  kneelTurned: side({ ...KNEES, yaw: 28, lean: 9, curl: 8, nod: 5, thighR: -4, thighL: 86, shinL: 4, footL: 0, x: -10 }, { at: [[11, 31], [15, 31]], time: 1500 }),

  // --- Asleep on the side, and awake -------------------------------------------------------------------
  sleep: front({ tilt: -104, roll: -32, wideR: -46, wideL: 42, thighR: 80, thighL: 80, shinR: -80, shinL: -80, outR: -80, inR: 100, outL: 78, inL: -62, lift: 10 }, { behind: "bed", before: "blanket", asleep: true, shift: 6, via: "sitDown", time: 2600, idle: "breathe" }),
  sitDown: front({ thighR: 84, thighL: 84, shinR: 0, shinL: 0, nod: 6, outR: 16, inR: -10, outL: 16, inL: -10 }),
  awake: side({ yaw: 24, lean: -7, curl: 5, nod: 3, thighR: 91, shinR: 89, thighL: 90, shinL: 90, x: -37, lift: 10 }, { at: [[-13, 27], [-9, 27]], behind: "bedUpright", before: "lapBlanket", via: "sitDown", time: 2400 }),

  // --- Sitting and getting up --------------------------------------------------------------------------
  sit: side({ ...SEAT, yaw: 14, lean: -1, curl: 3 }, { at: [[14, 33], [16, 33]], behind: "chair" }),
  bench: front({ yaw: 40, thighR: 87, thighL: 84, shinR: 3, shinL: 8, lean: -3 }, { at: [[14, 33], [15, 33]], behind: "bench" }),
  rise: side({ lean: 17, curl: 8, nod: -6, thighR: 47, shinR: -9, thighL: 38, shinL: -27, footL: -8, x: -6 }, { at: [[24, 49], [24, 49]], behind: "leftChair" }),
  up: side({ yaw: 10, lean: -1, thighR: 9, shinR: 1, thighL: -3, shinL: -7 }, { at: [[-10, 45]], behind: "leftChair" }),
  upAside: front({ yaw: 40, outL: 40, inL: -50, foreL: 4 }, { behind: "leftChair" }),
  deckChair: side({ thighR: 82, shinR: 40, footR: 24, thighL: 82, shinL: 40, footL: 6, lean: -40, curl: 6, nod: 10, armR: 150, foreR: 250, armL: 150, foreL: 250 }, { behind: "deckChair" }),
  pushUp: side({ lean: 27, curl: 9, nod: -12, thighR: 63, shinR: -4, thighL: 57, shinL: -14, footL: -2, x: -9 }, { at: [[-13, 37], [-13, 37]], behind: "leftChair" }),
  deckKnee: side({ thighR: 88, shinR: 34, footR: 20, thighL: 82, shinL: 40, footL: 6, lean: -32, curl: 10, nod: 14 }, { at: [[15, 31], [12, 31]], behind: "deckChair" }),
  deckHip: side({ thighR: 82, shinR: 40, footR: 24, thighL: 82, shinL: 40, footL: 6, lean: -32, curl: 10, nod: 14 }, { at: [[0, 29], [10, 31]], behind: "deckChair" }),
  armchairHip: front({ ...READ, nod: 14 }, { at: [[-2, 33], [17, 33]], behind: "armchair" }),
  read: front(READ, { at: [[21, 50], [23, 50]], behind: "armchairTea", before: "paper", shift: -10, idle: "nod", clear: true }),
  readOnly: front(READ, { at: [[21, 50], [23, 50]], behind: "armchair", before: "paper", idle: "nod" }),
  ride: side({ ...SEAT, lean: 0, curl: 3, lift: -5 }, { at: [[14, 47], [9, 34]], behind: "busBack", before: "busFront", inside: true }),
  rideHold: side({ ...SEAT, lean: 6, curl: 5, nod: 6, lift: -5 }, { at: [[14, 43], [14, 50]], behind: "busBack", before: "busFront", inside: true }),

  // --- On foot -----------------------------------------------------------------------------------------
  walk: side({ ...STRIDE, armR: -22, foreR: -4, armL: 20, foreL: 42 }),
  walkOther: side({ thighL: 23, shinL: 15, footL: 16, thighR: -14, shinR: -34, footR: -26, armL: -22, foreL: -4, armR: 20, foreR: 42 }), // with the other foot in front
  walkScarf: side({ ...STRIDE, armR: -22, foreR: -4, armL: 20, foreL: 42 }, { before: "scarf" }),
  walkDog: side({ ...STRIDE, armR: -22, foreR: -4 }, { at: [null, [19, 49]], [L]: "dog", clear: true }),
  walkStick: side({ thighR: 17, shinR: 8, footR: 8, thighL: -10, shinL: -28, footL: -20, lean: 3, armL: 12, foreL: 26 }, { at: [[19, 47]], [R]: "stick" }),
  stroll: side({ thighR: 13, shinR: 5, footR: 6, thighL: -8, shinL: -23, footL: -16, lean: 2, armL: 10, foreL: 22 }, { at: [[-7, 50]] }),
  shortStep: side({ yaw: 6, thighR: 12, shinR: 4, footR: 5, thighL: -7, shinL: -21, footL: -14, lean: 3, curl: 2, nod: 5, armL: -10, foreL: 6 }, { at: [[9, 45]] }),
  walkFrame: side({ thighR: 14, shinR: 4, thighL: -8, shinL: -22, footL: -12, lean: 7, curl: 5, nod: 4 }, { at: [[17, 46], [19, 46]], before: "walker" }),
  // With a limp one foot drags. People keep their backs straight, and a hand on the hip or on the leg.
  limp: side({ lean: 3, curl: 1, nod: 2, thighR: 11, shinR: -10, thighL: -6, shinL: -14 }, { at: [[17, 47]], [R]: "stick" }),
  limpHip: side({ yaw: 6, lean: 3, curl: 1, nod: 3, thighR: 12, shinR: 0, thighL: -6, shinL: -34, footL: -34, armL: 10, foreL: 24 }, { at: [[-6, 52]] }),
  limpLeg: side({ yaw: 6, lean: 4, curl: 1, nod: 3, thighR: 14, shinR: 6, footR: 2, thighL: -4, shinL: -26, footL: -26, armL: -14, foreL: 2 }, { at: [[9, 44]] }),
  carry: side({ ...STRIDE, armR: -5, foreR: 1, armL: 8, foreL: 12 }, { [R]: "shopping", [L]: "shopping" }),
  carryOther: side({ thighL: 21, shinL: 13, footL: 14, thighR: -13, shinR: -31, footR: -23, armR: 6, foreR: 11, armL: -3, foreL: 3 }, { [R]: "shopping", [L]: "shopping" }),
  pullTrolley: side({ thighR: 14, shinR: 6, footR: 6, thighL: -9, shinL: -25, footL: -18, lean: 5, armL: 10, foreL: 24 }, { at: [[-14, 41]], [R]: "trolley", shift: 10 }),
  emptyBag: front({ yaw: 56, nod: 8 }, { [R]: "emptyBag" }),
  down: side({ ...onStep([3, 46], [19, 0, -4], [-3, RISE]), lean: 1, curl: 2, nod: 10, armL: -8, foreL: 12 }, { at: [[24, 53]], behind: "steps" }),
  climb: side({ ...onStep([5, 47], [17, RISE], [-6, 0, -12]), lean: 5, curl: 3, armL: -10, foreL: 10 }, { at: [[22, 56]], behind: "steps" }),
  // One step at a time: both feet on the same one, both hands on the rail. The front foot is a hair lower, or higher: that tells the stairs which way they go.
  downHold: side({ ...onStep([0, 48 + RISE], [5, RISE - 0.4], [-3, RISE]), lean: 4, curl: 3, nod: 12 }, { at: [[16, 62], [22, 60]], behind: "steps" }),
  climbHold: side({ ...onStep([0, 48], [5, 0.4], [-3, 0]), lean: 6, curl: 3, nod: 3 }, { at: [[16, 55], [22, 58]], behind: "steps" }),

  // --- The rest of the day -----------------------------------------------------------------------------
  holdKnee: side({ ...SEAT, lean: -6, curl: 5, nod: 13, thighR: 93, shinR: 40, footR: 28, thighL: 83, shinL: -3 }, { at: [[24, 35], [22, 33]], behind: "chair" }),
  holdHip: side({ yaw: 16, lean: 4, curl: 2, nod: 8 }, { at: [[-6, 52]] }),
  bath: side({ lean: -13, curl: 9, nod: 2, thighR: 128, shinR: 50, thighL: 124, shinL: 46, x: -13, lift: 9 }, { at: [[14, 48], [27, 53]], [R]: "sponge", before: "tub", inside: true, bare: true, time: 1700, idle: "scrub" }),
  bathHold: side({ lean: 4, curl: 9, nod: 8, thighR: 128, shinR: 50, thighL: 124, shinL: 46, x: -13, lift: 9 }, { at: [[19, 38], [25, 38]], before: "tubOnly", inside: true, bare: true, time: 1700 }),
  towel: front({ yaw: 72, armR: 6, foreR: 80, outR: 10, inR: -30, armL: 2, foreL: 60, inL: -40 }, { [R]: "towel" }),
  sweep: side({ lean: 8, curl: 6, nod: 8, thighR: 12, shinR: 4, thighL: -10, shinL: -16 }, { at: [[20, 62], [27, 45]], before: "broom", idle: "sweep" }),
  sweepOne: side({ lean: 5, curl: 4, nod: 8, thighR: 9, shinR: 3, thighL: -7, shinL: -13 }, { at: [[-7, 51], [23, 53]], before: "broomOne" }),
  barrow: side({ ...STRIDE, lean: 5, curl: 4 }, { at: [[14, 36], [16, 36]], before: "barrow", clear: true }),
  cook: front({ yaw: 40, armL: 4, outL: 34, inL: -44 }, { at: [[20, 56]], [R]: "pan" }),
  restBroom: front({ yaw: 76, armR: 12, outR: 56, foreR: 70, inR: 14 }, { [R]: "broomAside" }),
  firm: front({ wideR: 14, wideL: 14, outR: 46, inR: -40, foreR: 4, outL: 46, inL: -40, foreL: 4 }),
  balance: front({ yaw: 62, nod: 6, thighR: 30, shinR: -30, footR: -24, outR: 30, inR: 14, foreR: 6, outL: 34, inL: 18, foreL: 8 }), // on one leg, arms a little out
  holdOn: side({ yaw: 14, lean: 4, curl: 2, nod: 8, thighR: 3, shinR: -1, thighL: -3, shinL: -6 }, { at: [[17, 55], [19, 55]], behind: "chairAhead", shift: -14 }),
  buckle: side({ lean: 4, curl: 3, nod: 6, thighR: 44, shinR: -34, footR: -10, thighL: 2, shinL: -20, footL: -4, armL: 22, foreL: 64 }, { at: [[15, 34]] }),
  pullSock: side({ ...SEAT, lean: 40, curl: 22, nod: 2, thighR: 98, shinR: 24, footR: 14 }, { at: [[33, 22], [36, 20]], behind: "stool", feet: { [R]: "sock", [L]: "sock" } }),
  sockReach: side({ ...SEAT, lean: 24, curl: 14, nod: 6, thighR: 90, shinR: 34, footR: 30 }, { at: [[31, 31], [33, 30]], [R]: "sock", behind: "stool", feet: { [R]: "bare", [L]: "sock" } }),
  bareFoot: side({ ...SEAT, lean: 0, curl: 5, nod: 14 }, { at: [[17, 48], [16, 34]], [R]: "sock", behind: "stool", feet: { [R]: "bare", [L]: "sock" } }),
  dance: side({ yaw: 20, lean: -4, curl: 1, thighR: 6, shinR: -58, footR: -48, thighL: 0, shinL: -2 }, { at: [[19.6, 56], [16, 95]], idle: "sway" }),
  danceAlone: side({ yaw: 52, lean: -2, curl: 1, tilt: 3, thighR: 8, shinR: -52, footR: -44, thighL: 0, shinL: -2, armR: -14, foreR: 78, outR: 22, inR: -12, armL: 16, foreL: 96, outL: 20, inL: -10 }, { idle: "sway" }),
  clap: front({ yaw: 56, lean: 1, nod: 4, armR: 16, foreR: 112, outR: 6, inR: -16, armL: 16, foreL: 112, outL: 6, inL: -16 }, { idle: "sway" }),
  handHalf: front({ yaw: 80, armR: 8, outR: 22, foreR: 172, inR: 8 }),
  handUp: front({ yaw: 84, armR: 166, outR: 19, foreR: 180, inR: 3 }), // the arm goes up in front, not through the neighbours
  give: side({ yaw: 8, lean: 7, curl: 3, nod: 8, thighR: 17, shinR: 9, footR: 9, thighL: -12, shinL: -26, footL: -16, armR: 36, foreR: 90, armL: -20, foreL: 6 }), // holds something out, on the way to somebody
  take: side({ yaw: 6, lean: 5, curl: 4, nod: 9, thighR: 10, shinR: 2, thighL: -9, shinL: -17 }, { at: [[27, 63], [25, 58]] }), // both hands at a paper that somebody holds out
  pull: side({ yaw: 8, lean: -14, curl: 6, nod: 12, thighR: 30, shinR: 14, footR: 10, thighL: 22, shinL: -16 }, { at: [[25, 62], [20, 61]] }), // with both hands and the whole weight
  attend: side({ yaw: 14, lean: 3, curl: 3, nod: 5, thighR: 4, shinR: 0, thighL: -5, shinL: -9 }, { at: [[20, 46], [17, 47]] }), // waits behind a desk, with the hands on it
  hung: side({ yaw: 16, lean: 0, curl: 1, nod: 2, thighR: -2, shinR: -4, thighL: 16, shinL: -8, footL: -4 }, { at: [[-6, 52], [23, 73]] }), // has just hung something up: one hand still at it, the other on the hip
  holdBoard: front({ armR: 14, foreR: 62, outR: 16, inR: -4, armL: 14, foreL: 62, outL: 16, inL: -4 }),
  liftBoard: front({ outR: 152, inR: 176, outL: 152, inL: 176 }),
  holdUp: front({ yaw: 90, armR: 150, outR: 44, foreR: 172, inR: 6, armL: 150, outL: 44, foreL: 172, inL: 6 }), // a sheet of paper over the head, with both hands
};

for (const [name, found] of Object.entries(POSES)) { found.name = name; if (found.via) found.via = POSES[found.via].pose; }

/** The stance `name`, facing "right" or "left". */
export function stance(name, facing = "right") {
  const found = POSES[name];
  if (!found) throw new Error(`There is no pose "${name}". There are: ${Object.keys(POSES).join(", ")}.`);
  if (facing === "right") return found;
  const { pose: p, hold: h, via } = found;
  return found.left ??= { ...found, name: `${name}, left`, via: via && turned(via), pose: turned(p), hold: h && { ...h, [R]: h[L], [L]: h[R], feet: h.feet && { [R]: h.feet[L], [L]: h.feet[R] } } };
}
