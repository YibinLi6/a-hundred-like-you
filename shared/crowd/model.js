// Who is being drawn: their joints, their colours, and where the front, back and sides of the body lie
// on the picture. Clothes, head and limbs all build on this. Drawing one person never interrupts
// another, so the current one can live here, which keeps a hundred of them cheap.
import { JOINTS, HIP, WAIST, NECK, KNEE, R, L } from "./body.js";
import { disc, loft, poly } from "./shapes.js";
import { g, rule } from "./ink.js";

const { cos, sin, hypot, atan2, abs, min, ceil, PI } = Math;
export const E = JOINTS * 3,
  DEG = 180 / PI,
  SIDES = [-1, 1];

export let who, S, tint;
export let c, s, hc, hs; // cos and sin of the turn of the body, and of the head

export function sit(person, frame, colours) {
  who = person;
  S = frame;
  tint = colours;
  c = S[E];
  s = S[E + 1];
  hc = S[E + 2];
  hs = S[E + 3];
  bendBack();
}

export const X = (j) => S[j * 3],
  Y = (j) => S[j * 3 + 1],
  D = (j) => S[j * 3 + 2];

/** Where a direction lies between the left edge, 0, and the right edge, 180. More is out of sight. */
const along = (turn, right) => (((turn - right + 180) % 360) + 360) % 360;
/** Is this direction on the side we can see? `right` is the direction of the right edge. */
export const inView = (turn, right) => along(turn, right) <= 180;
/** The same direction, or the nearest edge if it is out of sight. */
export function seen(turn, right) {
  const rel = along(turn, right);
  return right - 180 + (rel <= 180 ? rel : rel < 270 ? 180 : 0);
}

// --- The body: rungs along the bent back ----------------------------------------------------------

export const CX = new Float64Array(12),
  CY = new Float64Array(12),
  NX = new Float64Array(12),
  NY = new Float64Array(12);
export const LEFT = new Float64Array(12),
  RIGHT = new Float64Array(12);
let mx, my; // control point of the back's curve
export let bodyRight; // direction of the body's right edge

function bendBack() {
  const { low, up } = who.body,
    t = low / (low + up),
    a = (1 - t) * (1 - t),
    b = 2 * t * (1 - t),
    d = t * t;
  mx = (X(WAIST) - a * X(HIP) - d * X(NECK)) / b;
  my = (Y(WAIST) - a * Y(HIP) - d * Y(NECK)) / b;
  bodyRight = atan2(10 * s, 8.5 * c) * DEG;
}

/** Middle and direction of the body at height t: 0 hip, 1 neck, below 0 the hem of a jacket. */
export function rung(i, t) {
  let dx, dy;
  if (t >= 0) {
    const u = 1 - t;
    CX[i] = u * u * X(HIP) + 2 * u * t * mx + t * t * X(NECK);
    CY[i] = u * u * Y(HIP) + 2 * u * t * my + t * t * Y(NECK);
    dx = 2 * u * (mx - X(HIP)) + 2 * t * (X(NECK) - mx);
    dy = 2 * u * (my - Y(HIP)) + 2 * t * (Y(NECK) - my);
  } else {
    // A hem hangs with the back, and gives a little towards the thighs.
    const bx = X(HIP) - mx,
      by = Y(HIP) - my,
      bl = hypot(bx, by) || 1;
    const kx = (X(R + KNEE) + X(L + KNEE)) / 2 - X(HIP),
      ky = (Y(R + KNEE) + Y(L + KNEE)) / 2 - Y(HIP),
      kl = hypot(kx, ky) || 1;
    let ex = bx / bl + (0.4 * kx) / kl,
      ey = by / bl + (0.4 * ky) / kl;
    const el = hypot(ex, ey) || 1,
      len = -t * (who.body.low + who.body.up);
    ex /= el;
    ey /= el;
    CX[i] = X(HIP) + ex * len;
    CY[i] = Y(HIP) + ey * len;
    dx = -ex;
    dy = -ey;
  }
  const len = hypot(dx, dy) || 1;
  NX[i] = -dy / len;
  NY[i] = dx / len;
}

/** How far a cross-section reaches to the right (sign 1) or to the left (-1) on the picture. */
export const span = (front, back, side, k, n, sign) => hypot(side * n, (k * sign > 0 ? front : back) * k);

export function body(shape) {
  for (let i = 0; i < shape.length; i++) {
    const [t, f, b, l] = shape[i];
    rung(i, t);
    RIGHT[i] = span(f, b, l, c, s, 1);
    LEFT[i] = span(f, b, l, c, s, -1);
  }
  // Where the body bends sharply at the hip, the hem must not fold over itself.
  const dx = CX[0] - CX[1],
    dy = CY[0] - CY[1],
    fold = (NX[0] * dx + NY[0] * dy) / (dx * dx + dy * dy);
  if (fold < 0) RIGHT[0] = min(RIGHT[0], -1 / fold);
  else if (fold > 0) LEFT[0] = min(LEFT[0], 1 / fold);
  loft(g, shape.length, CX, CY, NX, NY, LEFT, RIGHT);
}

export function between(shape, t) {
  let i = 1;
  while (i < shape.length - 1 && shape[i][0] < t) i++;
  const a = shape[i - 1],
    b = shape[i],
    k = (t - a[0]) / (b[0] - a[0]);
  return [t, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
}

/** A point on the clothes: height t, direction in degrees from the front towards the left arm. */
export function onBody(t, turn, over = 1) {
  const [, f, b, l] = between(who.top.shape, t),
    a = seen(turn, bodyRight) / DEG,
    k = cos(a);
  rung(11, t);
  const w = over * ((k > 0 ? f : b) * k * c + l * sin(a) * s);
  return [CX[11] + NX[11] * w, CY[11] + NY[11] * w];
}
export const onClothes = (list) => list.flatMap(([t, turn]) => onBody(t, turn));
const BRIM = 19; // this close to an edge a direction is as good as on it: a strip there would be thin as a hair
/** A piece of cloth on the body. What lies out of sight ends at the edge where the piece goes round. */
export function patch(list) {
  const front = list.find(([, turn]) => inView(turn, bodyRight)),
    P = [];
  if (!front) return;
  let edge = null,
    from,
    to; // the edge the piece runs along just now, and the heights where it began and is
  // It follows the curve of the outline, a touch over the edge, or a hair of the cloth below would show.
  const follow = () => {
    if (edge !== null)
      for (let i = 0, n = ceil(abs(to - from) / 0.15) || 1; i <= n; i++)
        P.push(...onBody(from + ((to - from) * i) / n, edge, 1.04));
  };
  for (const [t, turn] of list) {
    const rel = along(turn, bodyRight),
      hidden = rel > 180,
      right = hidden ? turn > front[1] : rel > 180 - BRIM;
    const now = right ? bodyRight : hidden || rel < BRIM ? bodyRight - 180 : null;
    if (now !== edge) {
      follow();
      edge = now;
      from = t;
    }
    to = t;
    if (now === null) P.push(...onBody(t, turn));
  }
  follow();
  poly(g, P);
}
export const button = (t, turn, r) => {
  if (inView(turn, bodyRight)) disc(g, ...onBody(t, turn), r);
};
/** A seam from the neck down, seen only when the front is. */
export const seam = (colour, width, list) => {
  if (abs(c) < 0.96) rule(colour, width, onClothes(list));
};

/** A stripe around the body between two heights. */
export const hoop = (t0, t1) =>
  body([between(who.top.shape, t0), between(who.top.shape, (t0 + t1) / 2), between(who.top.shape, t1)]);
