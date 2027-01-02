// The things people hold, sit on and work with. Each is drawn in its own small frame: x forward, y up,
// in body units, from the hand or from the ground between the feet.
import { HIP, NECK, HEAD, WRIST, PALM, ELBOW, ANKLE, R, L } from "./body.js";
import { disc, oval, taper, poly, blob, drape } from "./shapes.js";
import { g, paint, detail, stroke, apart } from "./ink.js";
import { X, Y, c, tint, who } from "./model.js";
import { RISE } from "./poses.js";

let ox, oy, dir, z, cell; // where the frame starts, which way is forward, how far the thing has grown, its place in a row

const put = (xy) => xy.map((v, i) => (i % 2 ? oy - v * z : ox + dir * v * z));
const shape = (colour, ...xy) => paint(colour, () => poly(g, put(xy)));
const soft = (colour, ...xy) => paint(colour, () => blob(g, put(xy)));
const line = (colour, width, ...xy) => paint(colour, stroke, width, put(xy));
const dot = (colour, x, y, r) => paint(colour, () => disc(g, ...put([x, y]), r * z));
const mark = (colour, ...xy) => detail(colour, () => poly(g, put(xy)));
const from = (x, y) => { ox = x; oy = y; };
const palm = (side) => [X(side + PALM), Y(side + PALM)];

const leaf = (x, y, dx, dy) => soft(tint.leaf, x, y, x + dx * 0.5 - dy * 0.24, y + dy * 0.5 + dx * 0.24, x + dx, y + dy, x + dx * 0.5 + dy * 0.24, y + dy * 0.5 - dx * 0.24);
// A sunflower is known by its outline: a yellow head with a toothed edge and a dark middle, on a stem with leaves.
const sunflower = (x, h, r, teeth) => {
  line(tint.leaf, 1.8, x, 0, x, h);
  const head = Array.from({ length: 2 * teeth }, (_, i) => {
    const a = (i * Math.PI) / teeth, d = i % 2 ? r * 0.72 : r;
    return [x + d * Math.cos(a), h + d * Math.sin(a)];
  }).flat();
  apart(shape, tint.petal, ...head); // its own edge, where one head stands before the other
  detail(tint.heart, () => disc(g, ...put([x, h]), r * 0.46 * z));
};
/** A stuffed shape around a few circles: x, y, r, x, y, r, ... */
const cushion = (colour, ...C) => paint(colour, () => drape(g, C.flatMap((v, i) => (i % 3 ? [] : [...put([v, C[i + 1]]), C[i + 2] * z]))));
const seat = (...lines) => paint(tint.seat, () => { for (const [w, ...xy] of lines) stroke(w, put(xy)); });

// A bed is this high. The blanket over somebody who lies on their side: shoulder, waist, hip, knees, feet.
const BED = 9;
const HEM = 4, HUMP = [[-30, 31], [-20, 34.6], [-10, 32.4], [0, 29], [11, 27.6], [21, 21.6], [31, 15.6], [39, 13.6], [44, 6]];
const LAP = [[-30, 13], [-24, 16], [-8, 16.4], [8, 14], [24, 12.4], [32, 12], [39, 13], [44, 6]]; // over the legs of somebody who sits up
let quilt = HUMP;
const slope = (i) => { const a = quilt[Math.max(0, i - 1)], b = quilt[Math.min(quilt.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
const hump = (x) => {
  let i = 1;
  while (i < quilt.length - 1 && quilt[i][0] < x) i++;
  const [x0, y0] = quilt[i - 1], [x1, y1] = quilt[i], w = x1 - x0, k = Math.min(1, Math.max(0, (x - x0) / w)), q = 1 - k;
  return BED + y0 * q * q * (1 + 2 * k) + y1 * k * k * (1 + 2 * q) + slope(i - 1) * w * k * q * q - slope(i) * w * q * k * k;
};
/** The part of the blanket from x0 to x1, between two shares of its height. */
const cover = (colour, x0, x1, low = 0, high = 1) => paint(colour, () => {
  const n = Math.max(1, Math.ceil((x1 - x0) / 4)), xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n), at = (x, share) => [ox + dir * x, oy - HEM - (hump(x) - HEM) * share];
  poly(g, [...xs.flatMap((x) => at(x, high)), ...xs.reverse().flatMap((x) => at(x, low))]);
});
/** Pulled up from the feet to `top`. */
function spread(outline, top) {
  const size = z, { wrap } = who, FOOT = 44, start = top + (1 - size) * (FOOT - top - 4);
  from(0, 0); z = 1; quilt = outline;
  apart(cover, tint.blanket, start, FOOT);
  if (wrap === "stripes") for (let x = -11; x < 40; x += 11) if (x > start) detail(tint.white, () => cover(tint.white, x, x + 4));
  if (wrap === "checks") {
    for (let x = -10; x < 38; x += 13) if (x > start) detail(tint.pattern, () => cover(tint.pattern, x, x + 5));
    for (const y of [0.2, 0.62]) detail(tint.pattern, () => cover(tint.pattern, Math.max(start, -14), FOOT, y, y + 0.18));
  }
  detail(tint.white, () => cover(tint.white, start, Math.min(FOOT, start + 6))); // the sheet turned over
}

const THINGS = {
  // --- in the hand ---------------------------------------------------------------------------------
  stick(side) {
    const [x, y] = palm(side), up = -y;
    from(x, 0);
    apart(() => { line(tint.tool, 2.3, -3.6, up + 1.2, 1.6, up + 1.6); line(tint.tool, 2.2, 1, up + 1.6, 4.6, 0.6); });
  },
  trowel(side) {
    const [x, y] = palm(side), dx = x - X(side + WRIST), dy = y - Y(side + WRIST), n = Math.hypot(dx, dy) || 1, u = (dx / n) * z, v = (dy / n) * z;
    paint(tint.tool, () => taper(g, x, y, 1.3, x + u * 6, y + v * 6, 1.2));
    paint(tint.steel, () => poly(g, [x + u * 6 - v * 3, y + v * 6 + u * 3, x + u * 9 - v * 2.8, y + v * 9 + u * 2.8, x + u * 16, y + v * 16, x + u * 9 + v * 2.8, y + v * 9 - u * 2.8, x + u * 6 + v * 3, y + v * 6 - u * 3]));
  },
  shopping(side) {
    from(...palm(side));
    apart(() => {
      if (side === R) {
        line(tint.white, 3, -2.4, -10, -5.4, 1.6);
        shape(tint.leaf, -7, 1, -10.6, 8.6, -7.6, 7, -6.4, 10.4, -4.6, 7, -2.6, 8, -3.8, 1.6);
      } else soft(tint.crust, 1.4, -9, 4.6, -9, 9.4, 5, 8.6, 7.4, 6.2, 6.4);
      line(tint.tool, 1.1, -4, -6, 0, 0, 4, -6);
      shape(side === R ? tint.accent : tint.white, -7, -5.6, 7, -5.6, 7.6, -22, -7.6, -22);
    });
    mark(side === R ? tint.white : tint.accent, -7.3, -12.6, 7.3, -12.6, 7.5, -16.6, -7.5, -16.6);
  },
  trolley(side) {
    const [x, y] = palm(side), up = -y;
    from(x, 0);
    apart(() => { line(tint.tool, 2, 1.8, up + 0.4, -4, up + 1.4, -14, 6); shape(tint.accent, -5.6, up - 5, -18.4, up - 9, -27, 8.4, -13, 5.4); dot(tint.tool, -17.6, 4.4, 4.4); });
  },
  emptyBag(side) {
    from(...palm(side));
    apart(() => { line(tint.tool, 1.1, -2.2, -6, 0, 0, 2.2, -6); shape(tint.accent, -3.4, -5.6, 3.2, -5.6, 4.4, -13, 2.4, -22, -1.6, -20.4, -3.6, -22.6, -4.6, -13); });
  },
  handbag(side) {
    from((X(side + ELBOW) + 2 * X(side + WRIST)) / 3, (Y(side + ELBOW) + 2 * Y(side + WRIST)) / 3);
    apart(() => { line(tint.line, 1.2, -4, -8, 0, 1, 4, -8); shape(tint.accent, -5.4, -7, 5.4, -7, 6.6, -17, -6.6, -17); });
    mark(tint.line, -1.4, -7, 1.4, -7, 1.4, -10, -1.4, -10);
  },
  sock(side) {
    from(...palm(side));
    apart(() => shape(tint.accent, -2.8, 1, 2.8, 1, 2.8, -9, 8, -12.6, 6.6, -16.4, 1.4, -15.6, -2.8, -12));
    mark(tint.white, -2.8, -3, 2.8, -3, 2.8, -5.6, -2.8, -5.6);
  },
  towel(side) {
    from((X(side + ELBOW) + X(side + WRIST)) / 2, (Y(side + ELBOW) + Y(side + WRIST)) / 2);
    apart(() => shape(tint.white, -6, 4.4, 6, 4.4, 6.4, -20, -6.4, -20));
    mark(tint.accent, -6.3, -13.4, 6.3, -13.4, 6.4, -16.4, -6.4, -16.4);
  },
  pan(side) {
    from(...palm(side));
    apart(() => { line(tint.tool, 2, 0, 0, 11, 1.4); shape(tint.line, 9, 2.6, 27, 2.6, 25, -1.8, 11, -1.8); });
    paint(tint.accent, () => oval(g, ...put([19, 13]), 7.4 * z, 2 * z, -0.24 * dir));
  },
  dog(side) {
    const [x, y] = palm(side);
    from(0, 0);
    paint(tint.tool, stroke, 0.9, [x, y, ...put([61, 20])]);
    apart(() => {
      for (const [a, b] of [[44, 45], [49, 50.5], [58, 57], [62, 63]]) line(tint.line, 2.6, a, 10, b, 0);
      soft(tint.line, 42, 11, 43, 19, 52, 19.4, 60, 21, 63, 14, 60, 9, 50, 10);
      line(tint.line, 2, 43.4, 17, 39.6, 24);
      soft(tint.line, 58, 18, 59.6, 26, 65, 27.4, 68, 24, 73.6, 22, 73, 19, 66, 17.6);
    });
    detail(tint.white, () => { blob(g, put([57, 20, 62.4, 18.6, 63, 13, 59, 9.8, 56, 13])); blob(g, put([66.6, 24, 73, 22, 72.6, 19.6, 66, 18.6])); stroke(2.4, put([57.6, 3, 57, 0])); stroke(2.4, put([45.4, 3, 45, 0])); });
  },
  sponge(side) {
    from(...palm(side));
    apart(() => soft(tint.sponge, -6, 1, -5, 4.6, 4, 5.4, 6.4, 1, 5, -3.4, -5, -3.6));
  },

  // --- in both hands -------------------------------------------------------------------------------
  broom() {
    const a = palm(R), b = palm(L), [[x0, y0], [x1, y1]] = a[1] < b[1] ? [a, b] : [b, a], n = Math.hypot(x1 - x0, y1 - y0) || 1, u = (x1 - x0) / n, v = (y1 - y0) / n, far = (-7 - y1) / v;
    apart(() => {
      paint(tint.tool, () => taper(g, x0 - u * 9, y0 - v * 9, 1.1, x1 + u * far, y1 + v * far, 1.1));
      from(x1 + u * far, 0);
      shape(tint.accent, -4, 9, 4, 9, 9, 0, -7, 0);
    });
    detail(tint.skin, () => { disc(g, x0, y0, 3); disc(g, x1, y1, 3); }); // fists around the stick
  },
  broomOne() {
    const [x1, y1] = palm(L), u = 0.3, v = 0.95, far = (-7 - y1) / v;
    apart(() => { paint(tint.tool, () => taper(g, x1 - u * 22, y1 - v * 22, 1.1, x1 + u * far, y1 + v * far, 1.1)); from(x1 + u * far, 0); shape(tint.accent, -4, 9, 4, 9, 9, 0, -7, 0); });
    paint(tint.skin, () => disc(g, x1, y1, 3));
  },
  broomAside(side) {
    const [x] = palm(side);
    from(x, 0);
    apart(() => { line(tint.tool, 2.2, 0, 74, 0, 8); shape(tint.accent, -4, 9, 4, 9, 7, 0, -7, 0); });
  },
  barrow() {
    from(0, 0);
    apart(() => {
      soft(tint.leaf, 27, 28, 27, 38, 32, 41, 37, 38, 42, 42, 48, 37, 47, 28);
      shape(tint.accent, 21, 31, 53, 29, 46, 13, 29, 13);
      line(tint.tool, 2.2, 15, 34.4, 30, 12, 50, 8); line(tint.tool, 2.2, 29, 13, 27, 0.8);
      dot(tint.tool, 52, 7, 7);
    });
    detail(tint.ground, () => disc(g, ...put([52, 7]), 2.6 * z));
    for (const [x, y] of [[30, 38], [38, 36], [45, 39]]) detail(tint.white, () => disc(g, ...put([x, y]), 2.2 * z));
  },
  walker() {
    from(0, 0);
    apart(() => { line(tint.tool, 2.2, 4, 0.8, 9, 45, 25, 45, 31, 0.8); line(tint.tool, 1.8, 7, 24, 27.6, 24); });
  },
  paper() {
    const [ax, ay] = palm(R), [bx, by] = palm(L);
    from((ax + bx) / 2, (ay + by) / 2);
    apart(() => shape(tint.white, -12, 11, -0.4, 9.6, 12, 11, 12, -7, -0.4, -8.4, -12, -7));
    for (const y of [6.4, 2.8, -0.8, -4.4]) mark(tint.quiet, -9, y + 0.8, -2, y, -2, y - 1.4, -9, y - 0.6);
    mark(tint.line, 2, 6.6, 9, 7.4, 9, -0.4, 2, -1.2);
    detail(tint.skin, () => { for (const x of [-12, 12]) { stroke(3, put([x, -2.6, x * 0.76, -1.6])); disc(g, ...put([x * 0.76, -1.6]), 1.5 * z); } }); // thumbs
  },

  // --- to sit, lie and stand on ----------------------------------------------------------------------
  chair() { from(0, 0); seat([3.6, -12, 18, 15, 18], [3.4, -10.4, 17, -13.6, 53], [2.4, -10, 17, -11.4, 1.2], [2.4, 13.4, 17, 13.8, 1.2]); },
  leftChair() { from(-dir * 20, 0); seat([3.6, -12, 18, 13, 18], [3.4, -10.4, 17, -13.6, 53], [2.4, -10, 17, -11.4, 1.2], [2.4, 11.4, 17, 11.8, 1.2], [2.8, -12, 34, 8, 33, 8.6, 17]); },
  chairAhead() { from(dir * 31, 0); seat([3.6, -12, 18, 15, 18], [3.4, -10.4, 17, -13.6, 53], [2.4, -10, 17, -11.4, 1.2], [2.4, 13.4, 17, 13.8, 1.2]); },
  stool() { from(0, 0); seat([4, -11, 18, 14, 18], [2.6, -8, 17, -10.4, 1.2], [2.6, 11, 17, 13.4, 1.2]); },
  bench() { from(0, 0); const w = cell ? cell.w / 2 + 1 : 26; seat([4.6, -w, 46, w, 46], [4.6, -w, 38.6, w, 38.6], [4, -w, 19, w, 19], [2.8, -14, 46, -14, 1.4], [2.8, 14, 46, 14, 1.4]); },
  armchair() {
    from(0, 0);
    line(tint.tool, 3, -20, 7, -21, 0.8); line(tint.tool, 3, 20, 7, 21, 0.8);
    cushion(tint.seat, -12, 57, 7, 12, 57, 7, 14, 14, 6, -14, 14, 6);
    apart(cushion, tint.seat, -13, 20, 4, 13, 20, 4, 13, 9.4, 4, -13, 9.4, 4);
    for (const x of [-21.6, 21.6]) apart(cushion, tint.seat, x, 33, 5.6, x, 11, 5.4);
  },
  /** With a cup of tea on a stool beside it. */
  armchairTea() {
    THINGS.armchair();
    line(tint.tool, 3, 32, 25, 50, 25); line(tint.tool, 2, 36, 24, 34, 0.8); line(tint.tool, 2, 46, 24, 48, 0.8);
    line(tint.white, 1.5, 35.4, 27.6, 46, 27.6);
    shape(tint.accent, 36.6, 36.4, 44.8, 36.4, 43.4, 28.4, 38, 28.4);
    line(tint.accent, 1.5, 44, 34.6, 47.4, 34, 46.6, 30.6, 43.4, 30);
    detail(tint.white, stroke, 1.3, put([39, 40, 37.8, 42.8, 40, 45.4, 38.8, 48.4])); detail(tint.white, stroke, 1.3, put([42.8, 40, 41.6, 42.8, 43.8, 45.4, 42.6, 48.4]));
  },
  deckChair() {
    from(0, 0);
    paint(tint.tool, () => { stroke(2.2, put([-33, 54, 20, 1])); stroke(2.2, put([-17, 1, 24, 25.2])); });
    seat([3.4, -32, 53, -21, 35, -10, 21, 3, 15.6, 16, 18.6, 26, 26]);
  },
  /** Whoever lies in it has their head on the pillow, at the left unless they are turned round. */
  bed() {
    dir = X(HEAD) > X(HIP) + 9 ? -1 : 1;
    from(0, 0);
    seat([3, -58, 6, 47, 6], [5, -59, 0.6, -59, 38], [5, 47.6, 0.6, 47.6, 18]);
    paint(tint.white, () => { poly(g, put([-57, 5, 45.6, 5, 45.6, BED, -57, BED])); blob(g, put([-57, 9, -56.6, 19, -47, 23.6, -36, 23, -26, 19.4, -20, 9])); });
  },
  bedUpright() {
    from(0, 0);
    seat([3, -58, 6, 47, 6], [5, -59, 0.6, -59, 42], [5, 47.6, 0.6, 47.6, 18]);
    paint(tint.white, () => { poly(g, put([-57, 5, 45.6, 5, 45.6, BED, -57, BED])); blob(g, put([-57, 8, -57, 30, -52, 36, -46, 30, -44, 18, -42, 8])); });
  },
  blanket() { dir = X(HEAD) > X(HIP) + 9 ? -1 : 1; spread(HUMP, -21); },
  lapBlanket() { spread(LAP, -29); },

  // --- beside or on a person -------------------------------------------------------------------------
  flowers() {
    from(dir * 34, 0);
    sunflower(-1, 11.4, 4.8, 10); sunflower(6.8, 16.6, 5.6, 11);
    leaf(-1, 1.4, -5, 5); leaf(6.8, 3.4, 5.6, 4.8); leaf(6.8, 1.4, -5, 3.8);
  },
  scarf() {
    from(X(NECK), Y(NECK));
    apart(() => { shape(tint.accent, -5.6, 3.6, 5.2, 2, 5.6, -3.4, -5.4, -1.8); shape(tint.accent, -4, 2.4, -15, 5.6, -22, 2.4, -21, -2.6, -14, 0.4, -4.6, -2.6); });
    mark(tint.white, -16, 5.2, -18.6, 4, -17.8, -1.2, -15.4, -0.2);
  },
  /** One window of a red bus. Neighbours join into a longer one. */
  busBack() {
    from(0, 0);
    const w = cell ? cell.w / 2 : 23, back = tint.quiet;
    shape(tint.glass, -w, 34, w, 34, w, 78, -w, 78);
    shape(back, -15, 20, -10, 20, -11, 57, -16.4, 57);
    line(tint.pole, 1.8, 14.4, 34, 14.4, 78);
  },
  busFront() {
    from(0, 0);
    const w = cell ? cell.w / 2 : 23, first = cell?.first ?? true, last = cell?.last ?? true, l = first ? -w - 5 : -w, r = last ? w + 8 : w + 1; // a little over the next window, so that no line shows
    paint(tint.accent, () => {
      poly(g, put([l, 36, l, 7, r, 7, r, 27, last ? r - 2 : r, 36]));
      poly(g, put([first ? l + 1.4 : l, 85, last ? r - 7 : r, 85, last ? r - 4.6 : r, 77, l, 77]));
      stroke(2.6, put([-w, 35, -w, 78]));
      if (first) poly(g, put([l, 35, -w, 35, -w, 78, l, 78]));
      if (last) { stroke(2.6, put([w, 35, w, 78])); stroke(2, put([r - 2.4, 35, r - 5, 78])); }
    });
    mark(tint.white, l, 31.6, last ? r - 1 : r + 1, 31.6, last ? r : r + 1, 28.6, l, 28.6);
    if (last) { detail(tint.glass, () => poly(g, put([w + 1.3, 36, r - 3.4, 36, r - 5.8, 77, w + 1.3, 77]))); detail(tint.pole, () => disc(g, ...put([r - 2.6, 15]), 2)); }
    if (first || last) for (const x of first && last ? [-w + 8, w - 6] : [0]) { dot(tint.line, x, 7, 7.4); detail(tint.white, () => disc(g, ...put([x, 7]), 2.8)); }
  },
  /** With foam up to the brim. */
  tub() {
    from(0, 0);
    apart(() => { for (const [x, y, r] of [[-7, 35, 5], [1, 37, 6], [10, 36, 5], [18, 37.4, 5.6], [27, 35.4, 5]]) dot(tint.white, x, y, r); });
    THINGS.tubOnly();
    if (who.temper < 0.4) for (const [x, y, r] of [[33, 47, 2.6], [39, 54, 1.8], [36, 61, 1.3]]) dot(tint.white, x, y, r);
  },
  tubOnly() {
    from(0, 0);
    apart(() => {
      soft(tint.tub, -33, 32, -30, 16, -20, 6, 3, 5, 26, 6, 36, 16, 39, 32);
      line(tint.tub, 4.6, -38, 33.4, 44, 33.4);
      line(tint.tub, 4, -20, 7, -23, 1); line(tint.tub, 4, 26, 7, 29, 1);
    });
  },
  busStop() { from(0, 0); line(tint.tool, 2.4, -25, 0.6, -25, 104); shape(tint.accent, -25, 104, -44, 104, -44, 88, -25, 88); mark(tint.white, -41, 98, -28, 98, -28, 94, -41, 94); },
  /** The step a person stands on, joined to the steps beside it. Alone it is a short flight. */
  steps() {
    from(0, 0);
    const build = (treads, bottom, rail, ends, posts) => { // treads as [from, to, height], the rail as a height for each x
      paint(tint.seat, () => { for (const [a, b, y] of treads) if (y > bottom) poly(g, put([a, y, b, y, b, bottom, a, bottom])); });
      line(tint.seat, 2.2, ends[0], rail(ends[0]), ends[1], rail(ends[1]));
      for (const [x, y] of posts) line(tint.seat, 1.6, x, y, x, rail(x));
      for (const [a, b, y] of treads) if (y > bottom) line(tint.accent, 2, a, y - 1, b, y - 1);
    };
    if (cell) {
      const { w, top, rise, landing, grown = 1 } = cell, h = w / 2 + 0.3;
      build([[-h, h, top * grown], ...(landing ? [[h - 0.6, h + w * 0.42, (top + rise) * grown]] : [])], 0, (x) => (top + 50 + (x / w) * rise) * grown, [-h, h], [[0, top * grown]]);
    } else {
      const up = Y(R + ANKLE) <= Y(L + ANKLE), rise = up ? RISE : -RISE, step = (i) => (up ? i - 1 : 2 - i) * RISE;
      build([0, 1, 2, 3].map((i) => [i * 22 - 32, i * 22 - 9.6, step(i)]), -RISE - 8, (x) => (up ? 44 : 66) + (x / 22) * rise, [-31, 55], [[-27, step(0)], [51, step(3)]]);
    }
  },
  stepsAhead() {
    from(0, 0);
    paint(tint.seat, () => { for (const [x, top] of [[-6, 9], [11, 18], [28, 27]]) poly(g, put([x, top, x + 17.6, top, x + 17.6, 0, x, 0])); });
  },
};

/**
 * Draws the thing `name`. `size` 0 to 1 lets it appear and disappear, `side` is the hand that holds it,
 * `row` tells things that join into one long thing how wide a place is and where they begin and end.
 */
export function thing(name, size = 1, side = R, row = null) {
  if (size < 0.03) return;
  dir = c < -0.2 ? -1 : 1; cell = row;
  z = row ? size / who.tall : size; // things that join must not grow with the person
  THINGS[name](side);
}
