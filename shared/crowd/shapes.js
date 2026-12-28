// The few forms everybody is cut from. Each function adds an outline to the current path and runs
// clockwise, so that overlapping forms join into one silhouette when they are filled together. Each
// ends where it began: closePath would do that too, but it is slow in a long path.

const TAU = Math.PI * 2;
const { hypot, atan2, acos, abs } = Math;

export function disc(g, x, y, r) {
  g.moveTo(x + r, y);
  g.arc(x, y, r, 0, TAU);
}

export function oval(g, x, y, rx, ry, tilt = 0) {
  g.moveTo(x + rx * Math.cos(tilt), y + rx * Math.sin(tilt));
  g.ellipse(x, y, rx, ry, tilt, 0, TAU);
}

/** A straight piece that is wider at one end. The ends are cut flat. */
export function taper(g, x0, y0, r0, x1, y1, r1) {
  const dx = x1 - x0,
    dy = y1 - y0,
    len = hypot(dx, dy) || 1,
    ux = dx / len,
    uy = dy / len;
  g.moveTo(x0 + uy * r0, y0 - ux * r0);
  g.lineTo(x1 + uy * r1, y1 - ux * r1);
  g.lineTo(x1 - uy * r1, y1 + ux * r1);
  g.lineTo(x0 - uy * r0, y0 + ux * r0);
  g.lineTo(x0 + uy * r0, y0 - ux * r0);
}

/** Arm or leg: two tapers with a round joint. */
export function limb(g, x0, y0, r0, x1, y1, r1, x2, y2, r2) {
  disc(g, x0, y0, r0);
  taper(g, x0, y0, r0, x1, y1, r1);
  disc(g, x1, y1, r1);
  taper(g, x1, y1, r1, x2, y2, r2);
}

/** Smooth line through the points, from the current point (which is the first of them). */
export function through(g, X, Y, from, to) {
  const step = to > from ? 1 : -1;
  for (let i = from; i !== to; i += step) {
    const a = i === from ? i : i - step,
      b = i + step,
      c = b === to ? b : b + step;
    g.bezierCurveTo(
      X[i] + (X[b] - X[a]) / 6,
      Y[i] + (Y[b] - Y[a]) / 6,
      X[b] - (X[c] - X[i]) / 6,
      Y[b] - (Y[c] - Y[i]) / 6,
      X[b],
      Y[b],
    );
  }
}

const AX = new Float64Array(16),
  AY = new Float64Array(16),
  BX = new Float64Array(16),
  BY = new Float64Array(16);

/**
 * A body around a bent middle line: `n` rungs, each with a middle (CX, CY), a direction to the
 * right (NX, NY) and how far it reaches to the left and to the right. Ends are cut straight.
 */
export function loft(g, n, CX, CY, NX, NY, LEFT, RIGHT) {
  for (let i = 0; i < n; i++) {
    AX[i] = CX[i] - NX[i] * LEFT[i];
    AY[i] = CY[i] - NY[i] * LEFT[i];
    BX[i] = CX[i] + NX[i] * RIGHT[i];
    BY[i] = CY[i] + NY[i] * RIGHT[i];
  }
  g.moveTo(AX[0], AY[0]);
  through(g, AX, AY, 0, n - 1);
  g.lineTo(BX[n - 1], BY[n - 1]);
  through(g, BX, BY, n - 1, 0);
  g.lineTo(AX[0], AY[0]);
}

/** Cloth stretched over a few round things: circles as [x, y, r, x, y, r, ...]. */
export function drape(g, C) {
  const n = C.length / 3;
  let i = 0;
  for (let k = 1; k < n; k++) if (C[k * 3] + C[k * 3 + 2] > C[i * 3] + C[i * 3 + 2]) i = k;
  let at = 0;
  g.moveTo(C[i * 3] + C[i * 3 + 2], C[i * 3 + 1]);
  for (let guard = 0; guard < 24; guard++) {
    const x = C[i * 3],
      y = C[i * 3 + 1],
      r = C[i * 3 + 2];
    let turn = TAU,
      next = -1;
    for (let k = 0; k < n; k++) {
      const dx = C[k * 3] - x,
        dy = C[k * 3 + 1] - y,
        d = hypot(dx, dy),
        dr = r - C[k * 3 + 2];
      if (k === i || d <= abs(dr) + 1e-6) continue;
      let t = (atan2(dy, dx) - acos(dr / d) - at) % TAU;
      if (t < -1e-9) t += TAU;
      if (t < turn) {
        turn = t;
        next = k;
      }
    }
    const stop = at + turn >= TAU || next < 0;
    g.arc(x, y, r, at, stop ? TAU : at + turn);
    if (stop) break;
    at += turn;
    i = next;
  }
}

const clockwise = (P) => {
  let area = 0;
  for (let i = 0, n = P.length; i < n; i += 2) {
    const j = (i + 2) % n;
    area += P[i] * P[j + 1] - P[j] * P[i + 1];
  }
  return area >= 0;
};

/** Straight-edged shape: [x, y, x, y, ...]. */
export function poly(g, P) {
  const n = P.length,
    cw = clockwise(P);
  g.moveTo(P[0], P[1]);
  for (let k = 2; k <= n; k += 2) {
    const i = cw ? k % n : n - k;
    g.lineTo(P[i], P[i + 1]);
  }
}

/** Rounded shape through the points. */
export function blob(g, P) {
  const n = P.length / 2,
    cw = clockwise(P);
  const at = (i) => 2 * (cw ? i : n - 1 - i);
  const X = [],
    Y = [];
  for (let i = 0; i < n; i++) {
    X.push(P[at(i)]);
    Y.push(P[at(i) + 1]);
  }
  g.moveTo(X[0], Y[0]);
  for (let i = 0; i < n; i++) {
    const a = (i + n - 1) % n,
      b = (i + 1) % n,
      c = (i + 2) % n;
    g.bezierCurveTo(
      X[i] + (X[b] - X[a]) / 6,
      Y[i] + (Y[b] - Y[a]) / 6,
      X[b] - (X[c] - X[i]) / 6,
      Y[b] - (Y[c] - Y[i]) / 6,
      X[b],
      Y[b],
    );
  }
}
