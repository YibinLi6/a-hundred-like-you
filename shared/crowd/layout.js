// Where a hundred people stand in the space that is free. `box` is { x, y, w, h } in pixels, the
// scale `k` is pixels per body unit, so a person of average height is 100 k tall.
import { random } from "./people.js";

const { min, max, round, floor, ceil, sqrt, sin, PI } = Math;
const COUNT = 100;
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
  const later = standing(cols, seed, false),
    order = later.map((_, who) => who).sort((a, b) => later[a].row - later[b].row),
    places = Array(COUNT);
  let waiting = [];
  for (const row of all.reverse()) {
    // the front row first
    while (waiting.length < row.length) waiting.push(...order.splice(0, cols));
    waiting.sort((a, b) => later[a].across - later[b].across);
    // Those who are too many for this row stand in the next one: some from every part of it.
    const stay = new Set(row.map((_, i) => waiting[floor(((i + 0.5) * waiting.length) / row.length)]));
    [...stay].forEach((who, i) => {
      places[who] = row[i];
    });
    waiting = waiting.filter((who) => !stay.has(who));
  }
  return places;
}

/** So many people may stand beside each other. Those who are too many for one row stand behind it. */
const FILES = [10, 13, 17, 20, 25, 34, 50],
  IN_FIVES = [10, 15, 20, 25, 35, 50]; // for a scene in which five belong together, or one of the five would be a stub
const PITCH = 35, // the least room for one person to the side, in body units,
  LAPPED = 0.42, // or so much of what a wide pose takes: two rows of beds show every face
  DEPTH = 0.41, // and to the row behind, in heights: a head looks over the shoulders in front of it
  DEEPEST = 0.6;
const FAR = 0.84; // so tall people in the last row are, against those in the first
const TALLEST = 1.2; // somebody tall with a hat, against the average, and a little air
const TWO = 1.15; // two long rows look like a parade: only where people are so much larger in them
const MUCH = 0.75; // people keep to their rows as long as they are no smaller than this share of what they could be
const HILL = 0.3, // the ground goes up and down by so much of the way to the row behind,
  STRAY = 0.2, // and everybody stands up to so much of it further back
  UNLIKE = 0.05; // and is larger or smaller than the one beside them by up to so much
const SLANT = 0.72; // a place in the next row comes after those that are so much of the width further to the left: who does it is in front, who can't is at the back

const standings = new Map();
/**
 * How a hundred people stand who came by themselves, for any place and size: in parties of one to four who stand close, with
 * gaps between these, on uneven ground, and no two of them equally large. `cols` of them are in a row. Place 0 is the left end
 * of the front row, and the next ones follow slantwise: whoever does the same stands together as a group, and in no line.
 * With `straight` place after place follows along the rows, and all in one row are equally large: a bus is one, too, for five.
 *
 * Each is { row, col, across, even, up, size }: `across` goes from 0 to 1, `even` is the same in equal steps, `up` is
 * how far they stand behind their row, as a share of the way to the next one, and `size` is measured against the front row.
 */
function standing(cols, seed, straight) {
  const key = `${cols} ${seed} ${straight}`;
  if (standings.has(key)) return standings.get(key);
  const rnd = random(seed + 2),
    rows = ceil(COUNT / cols),
    turn = rnd() * 2 * PI,
    all = [];
  for (let row = 0; row < rows; row++) {
    const steps = [];
    while (steps.length < min(cols, COUNT - row * cols)) {
      const party = 1 + floor(rnd() * 4);
      for (let i = 0; i < party; i++) steps.push(i ? 0.86 + rnd() * 0.14 : 1.15 + rnd() * 0.45);
    }
    steps.length = min(cols, COUNT - row * cols);
    steps[0] = row ? rnd() * 0.7 : 0;
    const wide = steps.reduce((a, b) => a + b) + (row ? rnd() * 0.7 : 0),
      far = 1 - ((1 - FAR) * row) / max(1, rows - 1);
    let way = 0;
    steps.forEach((step, col) => {
      way += step;
      const across = way / wide,
        hill = 0.5 + 0.5 * sin(turn + row * 0.7 + across * 4.4 * PI),
        size = far * (straight ? 1 : 1 + (2 * rnd() - 1) * UNLIKE);
      all.push({
        row,
        col,
        across,
        even: (col + 0.5 + (row % 2 ? 0.2 : -0.2)) / cols,
        up: hill * HILL + rnd() * STRAY,
        size,
      });
    });
  }
  // Two who dance with each other stay side by side.
  const turnOf = ({ row, col }) => all[row * cols + (col & ~1)].across + row * SLANT + (col % 2) * 1e-6;
  const line = straight ? all : [...all].sort((a, b) => turnOf(a) - turnOf(b));
  standings.set(key, line);
  return line;
}

/**
 * Where they stand in `box`, as large as it allows. They can be counted: whose head is hidden all the same steps aside (sight.js).
 * `gap` is kept free behind the first `split` places, so that they stand apart as a group. `need` is the room a wide pose takes,
 * in body units: where the places are narrower, `places.step` says how far every second person steps
 * back. `reach` is how far people and their things go to the left and right of their place, in body
 * units: at most `over` pixels beyond the box. `above` is room, in rows, for people in the last row
 * who step back, or up, and `depth` is the least way from row to row, in heights. Whoever already stands in rows of `files` people keeps to them, unless the
 * others would make everybody much larger: nobody should have to look for a new place without a reason.
 */
export function rows(
  box,
  {
    gap = 0,
    split = COUNT,
    need = 0,
    reach = [27, 27],
    over = 0,
    above = 0,
    depth = DEPTH,
    seed = 7,
    files,
    straight = false,
  } = {},
) {
  const top = FAR * TALLEST + gap,
    uneven = HILL + STRAY;
  const fits = (straight ? IN_FIVES : FILES).map((cols) => {
    const n = ceil(COUNT / cols),
      fit = (spare) =>
        min(box.w / cols / max(PITCH, need * LAPPED), box.h / ((n - 1 + uneven + spare) * depth + top) / 100);
    const steps = box.w / cols / fit(0) < need,
      spare = steps || !need ? above : 0;
    return { cols, n, k: fit(spare), steps, spare };
  });
  const best = fits.reduce((a, b) => (b.k > a.k * (b.n === 2 ? TWO : 1) ? b : a)),
    same = fits.find(({ cols }) => cols === files);
  const { cols, n, k, steps, spare } = same?.k > best.k * MUCH ? same : best,
    size = 100 * k;
  const deep = min((box.h - size * top) / (n - 1 + uneven + spare), size * DEEPEST);
  const [before, after] = reach.map((units) => max(0, units * k * (1 + UNLIKE) - over)),
    left = box.x + before,
    wide = box.w - before - after,
    base = box.y + box.h - size * 0.03;
  const places = standing(cols, seed, straight).map(({ row, col, across, even, up, size: own }, i) => {
    const y = base - row * deep - (i >= split ? gap * size : 0);
    return {
      x: left + across * wide,
      y: y - up * deep,
      k: k * own,
      row,
      col,
      at: { x: left + even * wide, y }, // the same without any disorder
    };
  });
  return Object.assign(places, { cols, rows: n, k, wide: wide / cols, deep, step: steps ? deep * 0.6 : 0 });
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
