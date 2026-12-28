// Draws one person from joints. The same code draws to a canvas and to SVG.
import { HIP, NECK, R, L, SHOULDER, ELBOW, WRIST, PALM, SOCKET, KNEE, ANKLE } from "./body.js";
import { disc, taper, limb, poly } from "./shapes.js";
import { g, take, paint, detail, cut, clear } from "./ink.js";
import { sit, who, tint, S, E, c, s, X, Y, D } from "./model.js";
import { clothes, cutSkirt } from "./clothes.js";
import { head } from "./head.js";
import { thing } from "./things.js";

const { abs } = Math;
let things; // what is in the hands, behind and before the person

const BARE = [
  [-3.4, -4],
  [4, -4],
  [9, -1.8],
  [9.6, -0.4],
  [7.4, 0.6],
  [-3, 0.6],
  [-4, -1],
];
const SHOE = [
  [-3.9, -4],
  [7.4, -4],
  [9.4, -3.6],
  [10.3, -2.3],
  [9.4, -0.8],
  [6, 0.1],
  [3.4, 1],
  [-3.2, 1],
  [-4.3, -1],
];

function shoe(side, outline = SHOE) {
  const k = side === R ? 6 : 8,
    fc = S[E + k],
    fs = S[E + k + 1],
    x = X(side + ANKLE),
    y = Y(side + ANKLE);
  const ahead = fc * c + (side === R ? -0.26 : 0.26) * s,
    w = (ahead < 0 ? -2.6 : 2.6) * abs(s),
    P = [];
  for (const [a, b] of outline)
    P.push(x + a * ahead - b * fs * c + (a > 0 ? w : -w), y - a * fs * (1 - 0.3 * abs(s)) - b * fc);
  poly(g, P);
}

function shoes() {
  const on = things?.feet;
  if (!on)
    return paint(tint.shoe, () => {
      shoe(R);
      shoe(L);
    });
  for (const side of [L, R]) {
    paint(tint.skin, piece, 0.5, side + SOCKET, side + KNEE, side + ANKLE, 4, 3.6, 2.6, 1);
    paint(on[side] === "sock" ? tint.accent : tint.skin, shoe, side, BARE);
    if (on[side] === "sock") {
      paint(tint.accent, shaft, side, 0.52, 1, 3.6, 3.2);
      detail(tint.white, shaft, side, 0.62, 0.74, 3.7, 3.6);
    }
  }
}

/**
 * Cloth around a limb. `from` leaves out the top, so that its cut line starts below the hip or the
 * shoulder; `to` is where the lower part ends.
 */
function piece(from, a, b, d, r0, r1, r2, to) {
  const x = X(a) + (X(b) - X(a)) * from,
    y = Y(a) + (Y(b) - Y(a)) * from,
    ex = X(b) + (X(d) - X(b)) * to,
    ey = Y(b) + (Y(d) - Y(b)) * to;
  if (!from) return limb(g, x, y, r0, X(b), Y(b), r1, ex, ey, r2);
  taper(g, x, y, r0 + (r1 - r0) * from, X(b), Y(b), r1);
  disc(g, X(b), Y(b), r1);
  taper(g, X(b), Y(b), r1, ex, ey, r2);
}
/** Part of the lower leg, between two shares of its length. */
const shaft = (side, a, b, r0, r1) => {
  const at = (j, t) => S[(side + KNEE) * 3 + j] + (S[(side + ANKLE) * 3 + j] - S[(side + KNEE) * 3 + j]) * t;
  taper(g, at(0, a), at(1, a), r0, at(0, b), at(1, b), r1);
};
/** Trousers end a little above the shoe, which leaves a gap like the cut lines. */
const trouser = (side, from) => {
  const w = who.bottom.wide || 0;
  piece(from, side + SOCKET, side + KNEE, side + ANKLE, 7, 5.4 + w, 4.6 + w * 1.6, things?.feet ? 0.5 : 0.89);
};
const stocking = (side) => piece(0, side + SOCKET, side + KNEE, side + ANKLE, 4.6, 4, 2.5, 1);
const sleeve = (side, from, r) => piece(from, side + SHOULDER, side + ELBOW, side + WRIST, r, r * 0.9, r * 0.76, 1);

function leg(side) {
  if (who.bottom.skirt) return paint(tint.stocking, stocking, side);
  cut(trouser, side, 0.3);
  paint(tint.bottom, trouser, side, 0);
}

function hand(side) {
  taper(g, X(side + WRIST), Y(side + WRIST), 2.5, X(side + PALM), Y(side + PALM), 3);
  disc(g, X(side + PALM), Y(side + PALM), 3);
}

function arm(side, front, bare) {
  const { short, sleeve: r, arms } = who.top,
    colour = arms === "inner" ? tint.inner : tint.top;
  if (front) cut(sleeve, side, bare ? 0.8 : 0.42, bare ? r * 0.8 : r);
  if (things?.[side]) thing(things[side], come(0.3, 0.9), side);
  paint(tint.skin, hand, side);
  if (bare) return paint(tint.skin, sleeve, side, 0, r * 0.8);
  if (!short) return paint(colour, sleeve, side, 0, r);
  const x = X(side + SHOULDER),
    y = Y(side + SHOULDER),
    ex = X(side + ELBOW),
    ey = Y(side + ELBOW);
  paint(tint.skin, sleeve, side, 0, r * 0.74);
  paint(colour, () => {
    disc(g, x, y, r);
    taper(g, x, y, r, x + (ex - x) * 0.8, y + (ey - y) * 0.8, r * 1.02);
  });
}

const isFront = (side) => (D(side + ELBOW) + D(side + WRIST)) / 2 - (D(NECK) + D(HIP)) / 2 > -2;

/** Things come one after the other: what is behind a person first, what is in front of them last. */
const come = (from, to) => {
  const size = things.size ?? 1;
  return things.inside ? size : Math.min(1, Math.max(0, (size - from) / (to - from)));
};

function parts() {
  // Under a blanket, or behind the side of a bus, there is nothing left to see of the lower body.
  const asleep = things?.asleep && come(0.5, 1) > 0.3,
    hidden = things && (things.asleep ? come(0.5, 1) > 0.9 : things.inside && come() > 0.6);
  const bare = things?.bare && come() > 0.9; // not before the bath hides them
  const frontR = isFront(R),
    frontL = isFront(L),
    nearR = D(R + KNEE) + D(R + ANKLE) >= D(L + KNEE) + D(L + ANKLE);
  if (things?.behind) thing(things.behind, come(0, 0.4), R, things.row);
  if (!frontR) arm(R, false, bare);
  if (!frontL) arm(L, false, bare);
  if (!hidden) {
    if ((!frontR && things?.[R]) || (!frontL && things?.[L])) cutSkirt();
    leg(nearR ? L : R);
    leg(nearR ? R : L);
    shoes();
  }
  clothes(hidden, bare);
  head(asleep);
  if (frontL) arm(L, true, bare);
  if (frontR) arm(R, true, bare);
  if (things?.before) thing(things.before, come(0.5, 1), R, things.row);
}

/**
 * Draws `person` with the joints `frame` in the colours `colours`. `gap` is the width of the cut
 * lines in body units, `hold` names things: { [R], [L], behind, before, size: 0..1 }. With
 * `silhouette` the person is one flat shape in that colour; `edge` puts a line in the ground colour
 * around it. `only` draws nothing but the thing under the person: { name, row }.
 */
export function figure(
  pen,
  person,
  frame,
  colours,
  { gap = 1.5, hold = null, silhouette = null, edge = false, only = null } = {},
) {
  things = hold;
  if (hold?.behind === "busBack" && (hold.size ?? 1) > 0.6) colours = { ...colours, ground: colours.glass }; // gaps show the window
  sit(person, frame, colours);
  take(pen, colours.ground, gap, silhouette !== null);
  if (only) return thing(only.name, 1, R, only.row);
  if (silhouette === null) return parts();
  pen.beginPath();
  parts();
  if (edge) clear();
  pen.fillStyle = silhouette;
  pen.fill();
}
