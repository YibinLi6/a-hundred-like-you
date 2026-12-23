// What people wear on the body. Each pattern lies on the turned, bent body, so it moves with it.
import { HIP, KNEE, ANKLE, R, L } from "./body.js";
import { drape } from "./shapes.js";
import { g, paint, detail, cut, inlay, rule, isPlain } from "./ink.js";
import { who, tint, c, s, X, Y, CX, CY, NX, NY, SIDES, bodyRight, inView, seen, rung, span, body, between, onClothes, patch, button, seam, hoop } from "./model.js";

const { hypot, abs } = Math;

const DOTS = [[0.1, -48], [0.1, 8], [0.28, -20], [0.28, 44], [0.46, -52], [0.46, 10], [0.64, -24], [0.64, 40], [0.1, 130], [0.36, 152], [0.62, 128], [0.28, -120], [0.56, -140]];

const FRONT = {
  jumper() { detail(tint.trim, hoop, 0.9, 1); },
  stripes() { for (const t of [-0.02, 0.2, 0.42, 0.64]) detail(tint.inner, hoop, t, t + 0.1); },
  cardigan() {
    detail(tint.inner, patch, [[1, -50], [0.72, -16], [-0.12, -11], [-0.12, 11], [0.72, 16], [1, 50]]);
    detail(tint.trim, () => { for (const t of [0.04, 0.26, 0.48]) button(t, -22, 1); });
  },
  shirt() {
    detail(tint.ground, patch, [[1, -34], [0.82, 0], [1, 34]]);
    seam(tint.ground, 0.9, [[0.82, 0], [0.4, 0], [0, 0]]);
  },
  braces() {
    detail(tint.trim, patch, [[1, -30], [0.86, 0], [1, 30]]);
    for (const k of SIDES) {
      if (inView(k * 34, bodyRight)) rule(tint.trim, 2.2, onClothes([[0.97, k * 48], [0.5, k * 36], [0, k * 34]]));
      if (inView(k * 150, bodyRight)) rule(tint.trim, 2.2, onClothes([[0.97, k * 130], [0.5, k * 152], [0, k * 156]]));
    }
  },
  jacket() {
    detail(tint.inner, patch, [[1, -46], [0.42, -2], [0.42, 6], [1, 46]]);
    detail(tint.trim, patch, [[0.97, -10], [0.52, -7], [0.45, 1], [0.52, 9], [0.97, 10]]);
    seam(tint.ground, 1, [[0.42, 0], [-0.1, -4]]);
  },
  gilet() {
    detail(tint.inner, patch, [[1, -40], [0.7, 0], [1, 40]]);
    seam(tint.ground, 1, [[0.7, 0], [-0.1, 0]]);
    for (const k of SIDES) if (inView(k * 45, bodyRight)) rule(tint.ground, 1, onClothes([[0.16, k * 22], [0.16, k * 72]]));
  },
  coat() {
    detail(tint.trim, patch, [[1, -62], [0.78, -22], [0.64, 0], [0.78, 22], [1, 62]]);
    detail(tint.trim, () => { for (const t of [0.06, 0.28, 0.5]) button(t, -16, 1.1); });
  },
  tunic() { detail(tint.trim, patch, [[1, -34], [0.94, -20], [0.58, -6], [0.58, 6], [0.94, 20], [1, 34]]); },
  dress() { detail(tint.trim, hoop, 0.3, 0.39); detail(tint.trim, patch, [[1, -44], [0.84, 0], [1, 44]]); },
  dots() { detail(tint.inner, () => { for (const [t, a] of DOTS) if (abs(seen(a, bodyRight) - bodyRight + 90) < 55) button(t, a, 1.5); }); },
  dungarees() {
    detail(tint.bottom, hoop, -0.12, 0.3);
    detail(tint.bottom, patch, [[0.29, -70], [0.36, -48], [0.68, -36], [0.68, 36], [0.36, 48], [0.29, 70]]);
    for (const k of SIDES) if (inView(k * 40, bodyRight)) rule(tint.bottom, 2.6, onClothes([[0.66, k * 30], [0.97, k * 58]]));
  },
  pyjamas() {
    detail(tint.ground, patch, [[1, -34], [0.84, 0], [1, 34]]);
    seam(tint.ground, 0.9, [[0.84, 0], [0.4, 0], [-0.1, 0]]);
    detail(tint.trim, () => { for (const t of [0.1, 0.34, 0.58]) button(t, -9, 1); });
  },
  robe() {
    detail(tint.trim, patch, [[1, -60], [0.66, -12], [0.24, 2], [0.24, 14], [0.7, 6], [1, 60]]);
    detail(tint.trim, hoop, 0.16, 0.27);
  },
  sari() {
    // From the right hip across the front, over the left shoulder and down the back.
    detail(tint.bottom, patch, [[0.99, 20], [0.99, 120], [0.72, 92], [0.4, 70], [0, 70], [0, -84], [0.24, -84], [0.5, -44], [0.8, 2]]);
    detail(tint.trim, patch, [[0.99, 20], [0.8, 0], [0.5, -46], [0.24, -88], [0.12, -88], [0.4, -44], [0.72, 12], [0.95, 40]]);
    detail(tint.bottom, patch, [[0.99, 95], [0.99, 178], [-0.05, 186], [-0.05, 128]]);
  },
};

/** The circles that carry hanging cloth: the hips first, then the waist and the knees. */
function hips(coat = false) {
  const { shape } = who.top, half = (t) => { const [, f, b, l] = between(shape, t); return hypot(l * s, ((f + b) / 2) * c); };
  rung(11, 0.3);
  const C = [X(HIP), Y(HIP), half(0.02) - (coat ? 0 : 0.6), CX[11], CY[11], half(0.3) - 2.4, X(R + KNEE), Y(R + KNEE), 6, X(L + KNEE), Y(L + KNEE), 6];
  if (!coat) return C;
  // Coat tails go on from the lower corners of the coat's upper part, or there would be a step.
  const [t, f, b, l] = shape[0];
  rung(11, t);
  for (const k of SIDES) { const w = k * span(f, b, l, c, s, k); C.push(CX[11] + NX[11] * w, CY[11] + NY[11] * w, 0.3); }
  return C;
}

/** The two corners of the hem at each leg. */
const hemOf = (hem, flare) => [R, L].flatMap((side) => {
  const kx = X(side + KNEE), ky = Y(side + KNEE), dx = X(side + ANKLE) - kx, dy = Y(side + ANKLE) - ky, d = hypot(dx, dy) || 1;
  const x = kx + dx * hem, y = ky + dy * hem, nx = (-dy / d) * flare, ny = (dx / d) * flare;
  return [x + nx, y + ny, 0.7, x - nx, y - ny, 0.7];
});

/** Cloth from the hips over the knees: skirts, and the lower part of coats. */
const hang = (hem, flare, coat) => drape(g, [...hips(coat), ...hemOf(hem, flare)]);

/** Keeps a skirt apart from what is behind it. Trouser legs do that themselves. */
export function cutSkirt() { if (who.bottom.skirt) cut(hang, who.bottom.hem, who.bottom.flare); }

/** A border along the hem. Its upper corners lie on the way to the hips, and so exactly on the outline of the skirt. */
function border({ hem, flare, border }) {
  const top = hips(), low = hemOf(hem, flare), high = low.map((v, i) => v + (top[i % 3] - v) * border);
  detail(tint.trim, drape, g, [...low, ...high]);
  detail(tint.bottom, drape, g, [...top, ...high]);
}

/** Skirt or trouser seat, coat tails, and the top with its pattern. `bust` leaves out what hangs below, `bare` all of it. */
export function clothes(bust = false, bare = false) {
  const { top, bottom } = who;
  if (bare) return paint(tint.skin, body, top.shape);
  if (!bottom.skirt) paint(tint.bottom, body, bottom.shape);
  else if (!bust) {
    paint(tint.bottom, hang, bottom.hem, bottom.flare);
    if (bottom.border && !isPlain()) border(bottom);
  }
  if (top.long && !bust) inlay(tint.top, hang, top.long, top.flare, true);
  paint(tint.top, body, top.shape);
  if (!isPlain()) FRONT[top.kind]?.();
}
