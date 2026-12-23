// Head, hair, hats and glasses: patches on a round skull. No faces, as in Arntz's figures.
import { NECK, HEAD } from "./body.js";
import { disc, oval, taper, loft, drape, poly, blob, through } from "./shapes.js";
import { g, paint, detail, rule } from "./ink.js";
import { who, tint, S, E, DEG, SIDES, X, Y, hc, hs, CX, CY, NX, NY, LEFT, RIGHT, inView, seen, span, onBody } from "./model.js";

const { sin, cos, hypot, atan2, abs, sqrt, max, min, PI } = Math;

const SKULL = [[-9.2, 3.4, -1.5, 2.8], [-7.6, 5.8, 1.6, 4.7], [-4, 6.8, 5.6, 6.3], [0.5, 6.9, 7.9, 7.1], [5, 5.9, 7.2, 6.4], [8, 3.3, 4.2, 3.9], [9.3, 0.4, 0.8, 0.8]];
let hx, hy, ux, uy, headRight, tilt; // centre of the head, its upward direction, direction of its right edge, its lean

const headX = (x, u) => hx - uy * x + ux * u, headY = (x, u) => hy + ux * x + uy * u;
/** Points beside the middle of the head, as they lie on the picture. */
const local = (...xy) => xy.map((_, i) => (i % 2 ? headY(xy[i - 1], xy[i]) : headX(xy[i], xy[i + 1])));

/** Point of the head at height u, `turn` degrees from the nose towards the left ear, `off` above the skin. */
function onHead(turn, u, off = 0) {
  const a = seen(turn, headRight) / DEG, k = cos(a), round = sqrt(max(0, 1 - (u / 10.2) ** 2));
  const f = ((k > 0 ? 7.2 : 8) * round + off) * k, l = (7.3 * round + off) * sin(a), n = S[E + 5];
  const v = u * cos(n) - f * sin(n), x = (f * cos(n) + u * sin(n)) * hc + l * hs;
  return [headX(x, v), headY(x, v)];
}
const headPatch = (list, off = 0.2) => poly(g, list.flatMap(([turn, u, o = off]) => onHead(turn, u, o)));

function shell(shape) {
  for (let i = 0; i < shape.length; i++) {
    const [u, f, b, l] = shape[i];
    CX[i] = headX(0, u); CY[i] = headY(0, u); NX[i] = -uy; NY[i] = ux;
    RIGHT[i] = span(max(f, 0), max(b, 0), l, hc, hs, 1); LEFT[i] = span(max(f, 0), max(b, 0), l, hc, hs, -1);
  }
  loft(g, shape.length, CX, CY, NX, NY, LEFT, RIGHT);
}

const nose = () => { if (abs(hc) > 0.45) poly(g, local(5.4 * hc, 3.4, 9.9 * hc, -1.2, 9.3 * hc, -2.5, 5 * hc, -3)); };

function skull() {
  shell(SKULL); nose();
  if (abs(hs) > 0.5) for (const k of SIDES) disc(g, ...local(k * 7.2 * abs(hs), -0.6), 1.9);
}

const HX = new Float64Array(12), HY = new Float64Array(12);

/** Height of a hairline at a direction, from a list that runs from the nose to the nape. */
function height(edge, turn) {
  const a = ((((turn + 180) % 360) + 360) % 360) - 180, at = edge[0][0] < 0 ? a : abs(a);
  let i = 1;
  while (i < edge.length - 1 && edge[i][0] < at) i++;
  const [t0, u0] = edge[i - 1], [t1, u1] = edge[i], k = min(1, max(0, (at - t0) / (t1 - t0)));
  return u0 + (u1 - u0) * k * k * (3 - 2 * k);
}

/** Hair or cloth above a line around the head: `off` its thickness, `puff` the size of its curls, `back` how far it swells backwards. */
function crown(edge, off, tall = 0, puff = 0, back = 0) {
  const n = 11;
  for (let i = 0; i < n; i++) {
    const turn = headRight - 180 + (180 * i) / (n - 1), p = onHead(turn, height(edge, turn), off);
    HX[i] = p[0]; HY[i] = p[1];
  }
  const rx = hypot(7.6 * hc, 7.3 * hs) + off, ry = 9.4 + off + tall, [x0, y0] = local((-0.4 - back) * hc, 0), ct = cos(tilt), st = sin(tilt);
  const angle = (x, y) => atan2((-(x - x0) * st + (y - y0) * ct) / ry, ((x - x0) * ct + (y - y0) * st) / rx);
  let from = angle(HX[0], HY[0]), to = angle(HX[n - 1], HY[n - 1]);
  if (from < PI / 2) from += 2 * PI; // from the left side, over the top, to the right side
  while (to < from) to += 2 * PI;
  if (puff) for (let i = 0; i <= 8; i++) {
    const a = from + ((to - from) * i) / 8, x = cos(a) * (rx - puff * 0.35), y = sin(a) * (ry - puff * 0.35);
    disc(g, x0 + x * ct - y * st, y0 + x * st + y * ct, puff);
  }
  g.moveTo(HX[0], HY[0]);
  g.ellipse(x0, y0, rx, ry, tilt, from, to);
  g.lineTo(HX[n - 1], HY[n - 1]);
  through(g, HX, HY, n - 1, 0);
}

const PARTING = [[-180, -6.4], [-105, -4.6], [-88, -1.6], [-60, 2.4], [-26, 6.6], [6, 4.4], [50, 2.8], [88, -1.6], [105, -4.6], [180, -6.4]];
const HAIR = {
  short: [[[0, 5.2], [34, 7], [62, 2.8], [88, -1.4], [105, -4.4], [180, -6]], 0.9],
  side: [PARTING, 1.1],
  thin: [[[0, 8.4], [40, 7.6], [66, 3], [88, -1.4], [105, -4.4], [180, -6]], 0.6],
  waves: [PARTING, 1.8, 0, 2.6],
  curls: [[[0, 4.4], [50, 3], [84, -2.6], [110, -5], [180, -6.4]], 2.2, 0.6, 3.6],
  bun: [[[0, 5.6], [46, 4.6], [84, -1], [105, -3.6], [180, -5]], 0.8],
  bob: [PARTING, 1.7],
  crop: [[[0, 5.8], [48, 5.4], [60, 2.4], [88, -1], [105, -3.6], [180, -5]], 0.5],
};
const RING = [[[0, 5], [50, 5], [84, -1.4], [105, -4.6], [180, -6]], [[0, 0], [50, 0.5], [90, 2], [180, 3.6]]];

function hair() {
  const { style } = who.hair;
  if (HAIR[style]) paint(tint.hair, crown, ...HAIR[style]);
  if (style === "ring") { paint(tint.hair, crown, RING[0], 0.9); detail(tint.skin, crown, RING[1], 0.95); }
  if (style !== "bob" && abs(hc) > 0.5) detail(tint.skin, () => disc(g, ...onHead(headRight - 90, -1), 1.9));
}

/** Half the width of the head as we see it. */
const wide = () => hypot(7.6 * hc, 7.3 * hs);
/** A line of cloth around the head, from edge to edge. */
const band = (front, back, off) => Array.from({ length: 7 }, (_, i) => headRight - 180 + i * 30).flatMap((a) => onHead(a, front + (back - front) * (1 - cos(a / DEG)) / 2, off));

/** A fold of a turban on side `k`, from the middle of the forehead to the back of the head. */
function fold(k, end, bow) {
  const P = [];
  for (let i = 0; i <= 9; i++) {
    const t = i / 9, turn = (k * 168 * t) / DEG, v = 0.42 + (end - 0.42) * t + bow * sin(PI * t), f = cos(v) * (cos(turn) * 10.6 - 2.4 * t), l = cos(v) * sin(turn) * 10.3;
    if (t && !inView(turn * DEG, headRight)) break;
    P.push(...local(f * hc + l * hs, 12 * sin(v)));
  }
  return P;
}

const HATS = {
  cap() {
    paint(tint.hat, headPatch, [[-62, 5.4, 1.2], [-40, 4.6, 3.4], [0, 3.6, 5.8], [40, 4.6, 3.4], [62, 5.4, 1.2], [30, 6.6, 1.6], [-30, 6.6, 1.6]]);
    paint(tint.hat, crown, [[0, 5.6], [60, 5], [100, 3.4], [180, 1.6]], 1.8, -1.2);
    rule(tint.ground, 0.9, band(5.8, 1.8, 1.6));
  },
  beanie() {
    paint(tint.trim, () => disc(g, ...local(-0.6 * hc, 14), 3));
    paint(tint.hat, crown, [[0, 4], [90, 1.6], [180, -1]], 1.5, 2);
    detail(tint.trim, () => { const top = band(7.4, 3.4, 1.7), low = band(4, -1, 1.7), P = [...top]; for (let i = low.length - 2; i >= 0; i -= 2) P.push(low[i], low[i + 1]); poly(g, P); });
  },
  trilby() {
    const w = wide() + 4.6, r = wide() + 0.6;
    paint(tint.hat, () => { blob(g, local(-w, 5.6, 0, 6.4, w, 4.6, 0, 4)); poly(g, local(-r, 5, -r + 1.8, 12.4, -1, 11.4, r - 2, 12.8, r, 5)); });
    detail(tint.trim, () => poly(g, local(-r, 5.6, -r + 0.6, 8, r - 0.6, 8, r, 5.6)));
  },
  turban() {
    paint(tint.hat, crown, [[0, 5], [46, 3.6], [84, 1.4], [120, -1.6], [180, -2.4]], 3.2, 3, 0, 2);
    // The cloth is wound from the forehead to the back, one fold above the other.
    for (const k of SIDES) for (const [end, bow] of [[-0.02, 0.16], [0.34, 0.26], [0.72, 0.34], [1.12, 0.36]]) rule(tint.ground, 0.9, fold(k, end, bow));
  },
  kufi() { paint(tint.hat, crown, [[0, 6], [90, 5.4], [180, 4.4]], 1, 0.6); },
  hijab() {
    paint(tint.hat, () => {
      shell([[-10, 6.5, 7.6, 7.6], [-5, 5.6, 9, 8.6], [1, 5.6, 9.6, 8.9], [6, 5.6, 8.6, 7.7], [9.4, 3.4, 5, 4.6], [10.8, 0.4, 1, 1]]);
      drape(g, [...local(1.5 * hc, -9), 7, ...onBody(0.8, 0), 2, ...onBody(0.86, 180), 1.5, ...onBody(0.9, 90), 1.6, ...onBody(0.9, -90), 1.6]);
    });
  },
  kerchief() {
    paint(tint.hat, () => {
      shell([[-7, 1.5, 5, 6.4], [-4, 2.6, 8.4, 8.2], [1, 4.4, 9.2, 8.4], [6, 5.4, 8.2, 7.4], [9.4, 3.4, 5, 4.6], [10.6, 0.4, 1, 1]]);
      poly(g, [...onHead(-120, 2, 1), ...onHead(180, 0, 1.4), ...onHead(120, 2, 1), ...onBody(0.86, 180)]);
      const [x, y] = local(4.4 * hc, -10); // the knot under the chin
      poly(g, [x, y - 1.6, x - 4, y + 3.4, x - 0.4, y + 1.6, x + 3.4, y + 4.4]);
    });
  },
};

/** The face that a headscarf leaves free. */
const FACE = [[-20, 5.4], [-44, 3], [-52, -0.6], [-44, -4.6], [-24, -8], [0, -9.2], [24, -8], [44, -4.6], [52, -0.6], [44, 3], [20, 5.4], [0, 6]];
const BEARD = [[-88, 0.4], [-58, -3.6], [-24, -4.2], [0, -3.4], [24, -4.2], [58, -3.6], [88, 0.4], [72, -6.6], [36, -8.8], [0, -9.2], [-36, -8.8], [-72, -6.6]];
const MOUSTACHE = [[-36, -5], [-14, -3], [0, -3.3], [14, -3], [36, -5], [12, -5.3], [-12, -5.3]];

function face(asleep) {
  const { glasses, moustache, beard } = who.face;
  if (beard) detail(tint.hair, () => blob(g, BEARD.flatMap(([turn, u], i) => {
    const [x, y] = onHead(turn, u, 1), long = i > 6 ? beard * cos(turn / DEG) : 0;
    return [x - ux * long, y - uy * long];
  })));
  if (moustache) detail(tint.hair, headPatch, MOUSTACHE, 1);
  if (asleep) { for (const k of SIDES) if (inView(k * 27, headRight)) rule(tint.line, 0.9, [-13, -5, 5, 13].flatMap((a, i) => onHead(k * 27 + a, i % 3 ? -1.5 : -0.5, 0.4))); }
  else if (glasses) {
    const eyes = SIDES.filter((k) => inView(k * 27, headRight)), flat = (k) => max(0.4, cos((k * 27 - headRight + 90) / DEG));
    detail(tint.line, () => {
      for (const k of eyes) {
        oval(g, ...onHead(k * 27, 0.4, 0.5), 3.3 * flat(k), 3.2, tilt);
        taper(g, ...onHead(k * 40, 1, 0.4), 0.6, ...onHead(k * 88, 0.8, 0.3), 0.5);
      }
      if (eyes.length > 1) taper(g, ...onHead(-12, 1.2, 0.5), 0.6, ...onHead(12, 1.2, 0.5), 0.6);
    });
    detail(tint.lens, () => { for (const k of eyes) oval(g, ...onHead(k * 27, 0.4, 0.5), 3.3 * flat(k) - 1, 2.2, tilt); });
  }
}

export function head(asleep) {
  const { hat, hair: { style } } = who, veiled = hat === "hijab" || hat === "kerchief", back = abs(hs);
  tilt = S[E + 4]; hx = X(HEAD); hy = Y(HEAD); ux = sin(tilt); uy = -cos(tilt);
  headRight = atan2(7.3 * hs, 7.4 * hc) * DEG;
  if (!veiled && style === "bun") paint(tint.hair, () => disc(g, ...local(-10 * hc, 4.6 + 4 * back), 4.1));
  if (!veiled && style === "bob") paint(tint.hair, () => {
    const l = -wide() - 1.6, r = wide() + 1.6, f = 5 * abs(hc), a = hc < 0 ? l + f + 2 : l, b = hc > 0 ? r - f - 2 : r;
    blob(g, local(a + 0.6, 4, a, -3, a + 0.4, -9.4, (a + b) / 2, -10.4, b - 0.4, -9.4, b, -3, b - 0.6, 4, (a + b) / 2, 8));
  });
  if (hat !== "hijab") paint(tint.skin, () => taper(g, X(NECK), Y(NECK) + 1.5, 4.2, ...local(-0.8 * hc, -4), 3.8));
  if (veiled) {
    HATS[hat]();
    paint(tint.skin, () => { headPatch(FACE, 0.3); nose(); });
  } else {
    paint(tint.skin, skull);
    hair();
    if (hat) HATS[hat]();
  }
  face(asleep);
}
