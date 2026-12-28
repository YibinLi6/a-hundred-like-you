// Where a hundred people stand in the space that is free. `box` is { x, y, w, h } in pixels, the
// scale `k` is pixels per body unit, so a person of average height is 100 k tall.
import { random } from "./people.js";

const { min, max, round, floor, sqrt } = Math;
const ELBOW = 0.17; // from the middle of somebody who stands about to their elbow, in heights

/**
 * Three or more overlapping rows, larger towards the front, cut off by the edges: people arriving.
 * Everybody already stands close to the place they will have later, in rows of `cols` people. Between
 * `box.gap.from` and `box.gap.to` there is a place that is not theirs, and they leave it free.
 */
export function loose(box, cols, seed) {
  const rnd = random(seed + 1),
    grow = 1.45,
    { from, to } = box.gap ?? { from: 0, to: 0 },
    free = box.w - (to - from);
  let n = 3,
    front;
  for (; n < 8; n++) {
    front = box.h * [0, 0, 0, 0.66, 0.56, 0.48, 0.42, 0.37, 0.33][n];
    if ((free * n) / 100 >= front * 0.17) break;
  }
  const size = Array.from({ length: n }, (_, i) => front / grow ** (1 - i / (n - 1))); // back to front
  const share = (box.h - size[0] * 1.1) / size.slice(1).reduce((a, b) => a + b, 0);
  const weights = size.map((s) => 1 / sqrt(s)),
    sum = weights.reduce((a, b) => a + b, 0);
  const counts = weights.map((w) => round((100 * w) / sum));
  counts[0] += 100 - counts.reduce((a, b) => a + b, 0);
  const all = [];
  let y = box.y + size[0] * 1.1;
  for (let r = 0; r < n; r++) {
    if (r) y += size[r] * share;
    const side = box.gap ? size[r] * ELBOW : 0,
      left = from - side - box.x; // so much of the row stands to the left of the gap
    all.push(
      Array.from({ length: counts[r] }, (_, c) => {
        const at = ((c + 0.5 + (rnd() - 0.5) * 0.4) * (free - 2 * side)) / counts[r];
        return {
          x: box.x + at + (box.gap && at > left ? to - from + 2 * side : 0),
          y: y + (rnd() - 0.5) * size[r] * 0.04 + size[r] * 0.03,
          k: size[r] / 100,
          row: n - 1 - r,
          col: c,
        };
      }),
    );
  }
  const places = Array(100);
  let next = 0,
    waiting = [];
  for (const row of all.reverse()) {
    // the front row first
    while (waiting.length < row.length) for (let c = 0; c < cols; c++) waiting.push(next++);
    waiting.sort((a, b) => (a % cols) - (b % cols));
    // Those who are too many for this row stand in the next one: some from every part of it.
    const stay = new Set(row.map((_, i) => waiting[floor(((i + 0.5) * waiting.length) / row.length)]));
    [...stay].forEach((who, i) => {
      places[who] = row[i];
    });
    waiting = waiting.filter((who) => !stay.has(who));
  }
  return places;
}

const SHAPES = [
  [25, 4],
  [20, 5],
  [10, 10],
  [50, 2],
];
const LOW = 1.25; // two long rows are for a place that is wide and low: only there are people in them so much larger than in any others
const PITCH = 36,
  DEPTH = 0.74; // room for one person: units to the side, and heights to the row behind
const TALLEST = 1.16; // somebody tall with a hat, against the average, and a little air
const MUCH = 0.75; // people keep to their rows as long as they are no smaller than this share of what they could be

/**
 * Rows that can be counted. Place 0 is the left end of the front row. `gap` is kept free behind the
 * first `split` places, so that they stand apart as a group. `need` is the room a wide pose takes, in
 * body units: where the places are narrower, `places.step` says how far every second person steps
 * back. `reach` is how far people and their things go to the left and right of their place, in body
 * units: at most `over` pixels beyond the box. `above` is room, in rows, for people in the last row
 * who step back, or up. Whoever already stands in rows of `files` people keeps to them, unless the
 * others would make everybody much larger: nobody should have to look for a new place without a reason.
 */
export function rows(
  box,
  { gap = 0, split = 100, need = 0, reach = [27, 27], over = 0, above = 0, seed = 7, files } = {},
) {
  const fits = SHAPES.map(([cols, n]) => {
    const fit = (spare) => min(box.w / cols / PITCH, box.h / ((n - 1 + spare) * DEPTH + TALLEST + gap) / 100);
    const steps = box.w / cols / fit(0) < need,
      spare = steps || !need ? above : 0;
    return { cols, n, k: fit(spare), steps, spare };
  });
  const best = fits.reduce((a, b) => (b.k > a.k * (b.n === 2 ? LOW : 1) ? b : a)),
    same = fits.find(({ cols }) => cols === files);
  const { cols, n, k, steps, spare } = same?.k > best.k * MUCH ? same : best,
    rnd = random(seed + 2),
    size = 100 * k;
  const deep = min((box.h - size * (TALLEST + gap)) / (n - 1 + spare), size * 0.86);
  // The first place is a quarter of the width in from the left, the last one as far from the right.
  const [before, after] = reach.map((units) => units * k - over),
    wide = min(box.w / cols, size * 0.84, (box.w - before - after) / (cols - 0.46));
  const left = box.x + min(max((box.w - wide * cols) / 2, before - wide * 0.23), box.w - after - wide * (cols - 0.23)),
    base = box.y + box.h - size * 0.03;
  const places = Array.from({ length: 100 }, (_, i) => {
    const row = floor(i / cols),
      col = i % cols,
      half = row % 2 ? 0.2 : -0.2;
    const at = { x: left + (col + 0.5 + half) * wide, y: base - row * deep - (i >= split ? gap * size : 0) }; // the exact place
    return { x: at.x + (rnd() - 0.5) * 0.14 * wide, y: at.y - rnd() * size * 0.03, k, row, col, at };
  });
  return Object.assign(places, { cols, rows: n, k, wide, deep, step: steps ? deep / 2 : 0 });
}

/** `count` people in plain rows that fill the box: for pictures beside a text. */
export function rowsOf(box, count, rows) {
  const cols = Math.ceil(count / rows),
    pitch = box.w / cols,
    size = min(box.h / (1.04 + (rows - 1) * 0.74), pitch / 0.24);
  const deep = rows > 1 ? min((box.h - size * 1.04) / (rows - 1), size) : 0;
  return Array.from({ length: count }, (_, i) => {
    const row = floor(i / cols),
      shift = rows > 1 ? (row % 2 ? 0.2 : -0.2) : 0;
    return {
      x: box.x + ((i % cols) + 0.5 + shift) * pitch,
      y: box.y + box.h - size * 0.02 - row * deep,
      size,
      row,
      col: i % cols,
    };
  });
}
