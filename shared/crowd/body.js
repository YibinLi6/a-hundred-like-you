// The skeleton. A pose is a list of angles; this file turns it into joints on the picture plane.
//
// Every angle is measured against the world, not against the limb before it: 0 hangs straight down,
// 90 points forward, 180 points up. That way a hand stays where gravity would leave it when the
// back bends. Lengths are in body units: a person of average height is 100 tall.

const KEYS = [
  "yaw", "lean", "curl", "tilt", "nod", "look", "roll", "twist",
  "armR", "outR", "foreR", "inR", "armL", "outL", "foreL", "inL",
  "thighR", "wideR", "shinR", "footR", "thighL", "wideL", "shinL", "footL",
  "x", "lift",
];
export const K = Object.fromEntries(KEYS.map((key, i) => [key, i]));
export const SIZE = KEYS.length;

// Joints, three numbers each: x to the right, y down, d towards the viewer.
export const HIP = 0, WAIST = 1, NECK = 2, HEAD = 3;
export const R = 4, L = 12; // first joint of the right and the left side
export const SHOULDER = 0, ELBOW = 1, WRIST = 2, PALM = 3, SOCKET = 4, KNEE = 5, ANKLE = 6, TOE = 7;
export const JOINTS = 20;

const RAD = Math.PI / 180;
const { sin, cos, max, min, hypot, atan2, acos } = Math;

const STAND = {
  yaw: 90, lean: 1, curl: 2, armR: 0, outR: 9, foreR: 6, inR: 4, armL: 0, outL: 9, foreL: 6, inL: 4,
  thighR: 0, wideR: 4, shinR: -2, thighL: 0, wideL: 4, shinL: -2,
};

/** Makes a pose from the angles that differ from standing. */
export function pose(spec = {}, base = STAND) {
  const p = new Float64Array(SIZE);
  for (const key in base) p[K[key]] = base[key];
  for (const key in spec) if (key in K) p[K[key]] = spec[key];
  return p;
}

const PAIRS = KEYS.filter((k) => k.endsWith("R")).map((k) => [K[k], K[k.slice(0, -1) + "L"]]);

/** The same pose facing the other way. The person is not mirrored: they turn, and swap hands. */
export function turned(p) {
  const q = Float64Array.from(p);
  q[K.yaw] = 180 - p[K.yaw];
  for (const key of ["tilt", "look", "roll", "twist"]) q[K[key]] = -p[K[key]];
  for (const [r, l] of PAIRS) { q[r] = p[l]; q[l] = p[r]; }
  return q;
}

export function mix(a, b, t, out = new Float64Array(SIZE)) {
  for (let i = 0; i < SIZE; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  return out;
}

const FOOT = { heel: -3.4, toe: 9.2, drop: 4 };
const KNEE_PAD = 5;

/** Where the legs end below the hip, so that the lowest point rests on the ground. */
function reachDown(b, p) {
  let low = 0;
  for (const side of [K.thighR, K.thighL]) {
    const th = p[side] * RAD, w = cos(p[side + 1] * RAD), sh = p[side + 2] * RAD, ft = p[side + 3] * RAD;
    const knee = -b.thigh * cos(th) * w, ankle = knee - b.shin * cos(sh) * w;
    const base = ankle - FOOT.drop * cos(ft);
    low = min(low, knee - KNEE_PAD, base + FOOT.heel * sin(ft), base + FOOT.toe * sin(ft));
  }
  return -low;
}

/**
 * Joints of body `b` in pose `p`, written to `S` (a Float64Array of FRAME numbers).
 * After the joints: cos and sin of the body's turn, cos and sin of the head's turn, the angle of
 * the head in the picture plane, how far it nods towards us, cos and sin of the right and left foot.
 */
export function joints(b, p, S) {
  const yaw = p[K.yaw] * RAD, c = cos(yaw), s = sin(yaw);
  const put = (j, f, u, l) => { S[j * 3] = f * c + l * s; S[j * 3 + 1] = -u; S[j * 3 + 2] = f * s - l * c; };
  const f0 = p[K.x], u0 = reachDown(b, p) + p[K.lift];

  // Back: two bends, and a lean to the side.
  const a1 = (p[K.lean] + b.stoop * 0.3) * RAD, a2 = (p[K.lean] + p[K.curl] + b.stoop) * RAD, t = p[K.tilt] * RAD;
  const f1 = f0 + b.low * sin(a1), u1 = u0 + b.low * cos(a1) * cos(t * 0.5), l1 = b.low * sin(t * 0.5);
  const f2 = f1 + b.up * sin(a2), u2 = u1 + b.up * cos(a2) * cos(t), l2 = l1 + b.up * sin(t);
  put(HIP, f0, u0, 0); put(WAIST, f1, u1, l1); put(NECK, f2, u2, l2);

  // Head: the neck carries on from the back, the nod is the head's own.
  const nod = p[K.nod] * RAD, roll = p[K.roll] * RAD, a3 = a2 * 0.55 + nod * 0.5 + 0.1, t3 = t * 0.6 + roll * 0.8;
  put(HEAD, f2 + b.neck * sin(a3), u2 + b.neck * cos(a3) * cos(t3), l2 + b.neck * sin(t3));
  const face = yaw + p[K.look] * RAD, hc = cos(face), hs = sin(face);

  const tw = p[K.twist] * RAD;
  for (const [side, sign, arm, leg] of [[R, -1, K.armR, K.thighR], [L, 1, K.armL, K.thighL]]) {
    // Shoulders sit a little below the neck, across the back.
    const w = b.shoulder * sign, fs = f2 - 6.2 * sin(a2) + w * sin(tw), us = u2 - 6.2 * cos(a2) * cos(t) - w * sin(t), ls = l2 - 6.2 * sin(t) + w * cos(tw) * cos(t);
    const ua = p[arm] * RAD, uo = p[arm + 1] * RAD, fa = p[arm + 2] * RAD, fo = p[arm + 3] * RAD;
    const fe = fs + b.upper * sin(ua) * cos(uo), ue = us - b.upper * cos(ua) * cos(uo), le = ls + sign * b.upper * sin(uo);
    const df = sin(fa) * cos(fo), du = -cos(fa) * cos(fo), dl = sign * sin(fo);
    put(side + SHOULDER, fs, us, ls);
    put(side + ELBOW, fe, ue, le);
    put(side + WRIST, fe + b.fore * df, ue + b.fore * du, le + b.fore * dl);
    put(side + PALM, fe + (b.fore + 3.6) * df, ue + (b.fore + 3.6) * du, le + (b.fore + 3.6) * dl);
    const th = p[leg] * RAD, wd = p[leg + 1] * RAD, sh = p[leg + 2] * RAD, ft = p[leg + 3] * RAD, hw = b.hip * sign;
    const fk = f0 + b.thigh * sin(th), uk = u0 - b.thigh * cos(th) * cos(wd), lk = hw + sign * b.thigh * sin(wd);
    const fn = fk + b.shin * sin(sh), un = uk - b.shin * cos(sh) * cos(wd), ln = lk + sign * b.shin * sin(wd);
    put(side + SOCKET, f0, u0, hw);
    put(side + KNEE, fk, uk, lk);
    put(side + ANKLE, fn, un, ln);
    put(side + TOE, fn + 9 * cos(ft), un + 9 * sin(ft), ln + sign * 2.5);
  }
  const e = JOINTS * 3;
  S[e] = c; S[e + 1] = s; S[e + 2] = hc; S[e + 3] = hs;
  S[e + 4] = (nod + a3 * 0.35) * hc + (t * 0.5 + roll) * s; S[e + 5] = nod * hs;
  S[e + 6] = cos(p[K.footR] * RAD); S[e + 7] = sin(p[K.footR] * RAD);
  S[e + 8] = cos(p[K.footL] * RAD); S[e + 9] = sin(p[K.footL] * RAD);
  return S;
}

export const FRAME = JOINTS * 3 + 10;

/** Angles that bring a two-part limb of lengths `a` and `b` from (0,0) to (f,u). `bend` 1: knee, -1: elbow. */
export function reach(a, b, f, u, bend) {
  const far = min(max(hypot(f, u), Math.abs(a - b) + 0.01), a + b - 0.01);
  const line = atan2(f, -u), inner = acos((a * a + far * far - b * b) / (2 * a * far)), first = line + inner * bend;
  const kf = a * sin(first), ku = -a * cos(first), k = far / (hypot(f, u) || 1);
  return [first / RAD, atan2(f * k - kf, -(u * k - ku)) / RAD];
}
