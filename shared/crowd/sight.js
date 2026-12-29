// Whose head can be seen in a crowd. Whoever steps forward to do something would hide others. But somebody who counts the
// hundred has to find all of them. So those behind step aside, and where they can't, nobody steps forward.
import { ANKLE, ELBOW, FRAME, HEAD, HIP, K, KNEE, L, NECK, PALM, R, SHOULDER, joints } from "./body.js";

const { abs, cos, hypot, max, min, sin, sqrt } = Math;
const DOTS = Array.from({ length: 16 }, (_, i) => [sqrt((i + 0.5) / 16), i * 2.4]).map(([far, turn]) => [
  far * cos(turn),
  far * sin(turn),
]); // spread evenly over a head
const ENOUGH = 0.5, // so much of every head is to be in sight, or as much as there was before
  PLENTY = 0.7; // and this is better
const LIMBS = [R, L].flatMap((side) => [
  [side + SHOULDER, side + ELBOW, 5],
  [side + ELBOW, side + PALM, 4.5],
  [HIP, side + KNEE, 9],
  [side + KNEE, side + ANKLE, 6],
]);
/** What is as good as a wall, by the name of the thing: strokes from [x, y] to [x, y], and how thick. */
const WALLS = {
  blanket: [[-16, 22, 38, 12, 13]],
  lapBlanket: [[-50, 10, 42, 9, 11]],
  tub: [[-26, 21, 31, 21, 15]],
  tubOnly: [[-26, 21, 31, 21, 15]],
  armchair: [
    [-14, 46, 14, 46, 16],
    [-20, 18, 20, 18, 14],
  ],
  barrow: [[27, 24, 46, 24, 13]],
};
WALLS.armchairTea = WALLS.armchair;
const PARTS = [[HEAD, HEAD, 9], [NECK, HIP, 12.5], ...LIMBS]; // between which joints, and how thick with clothes on
const ELBOWS = 14; // room to each side of somebody who steps aside, in body units
const TOO_MANY = 5; // for one who steps forward no more than so many are asked to step aside
/** Ways to step aside, or a little back, the shortest first. In body units. */
const ASIDE = [0, 8, 16, 24]
  .flatMap((back) => [-40, -32, -24, -16, -8, 0, 8, 16, 24, 32, 40].map((side) => [side, -back]))
  .filter(([side, back]) => side || back)
  .sort((a, b) => hypot(...a) - hypot(...b));

const S = new Float64Array(FRAME);
/** Somebody as strokes with round ends, measured from their place, in pixels. The first one is the head. And how far all of it reaches. */
function shapeOf({ pose, k, hold }, { body, tall }) {
  joints(body, pose, S);
  const size = k * tall,
    parts = PARTS.map(([a, b, thick]) => {
      const x = S[a * 3] * size,
        y = S[a * 3 + 1] * size,
        dx = S[b * 3] * size - x,
        dy = S[b * 3 + 1] * size - y;
      return { x, y, dx, dy, long: dx * dx + dy * dy, r: thick * size };
    });
  const way = pose[K.yaw] > 90 ? -k : k;
  for (const [x1, y1, x2, y2, r] of [hold?.behind, hold?.before].flatMap((name) => WALLS[name] ?? [])) {
    const [dx, dy] = [(x2 - x1) * way, (y1 - y2) * k];
    parts.push({ x: x1 * way, y: -y1 * k, dx, dy, long: dx * dx + dy * dy, r: r * k });
  }
  const edge = (pick, of) => pick(...parts.flatMap(of));
  return {
    parts,
    head: parts[0],
    left: edge(min, ({ x, dx, r }) => [x - r, x + dx - r]),
    right: edge(max, ({ x, dx, r }) => [x + r, x + dx + r]),
    top: edge(min, ({ y, dy, r }) => [y - r, y + dy - r]),
    foot: edge(max, ({ y, dy, r }) => [y + r, y + dy + r]),
  };
}

/** Whether somebody with this shape covers a point, measured from their place. */
const covers = ({ parts }, px, py) =>
  parts.some(({ x, y, dx, dy, long, r }) => {
    const along = long && min(1, max(0, ((px - x) * dx + (py - y) * dy) / long)),
      h = px - x - along * dx,
      v = py - y - along * dy;
    return h * h + v * v < r * r;
  });

/**
 * Whose head is in sight while `people` stand as `goals` say, within `box` and beside its gap. step(i, goal) puts person `i`
 * there if everybody's head stays in sight, and returns who steps aside for it, as [their place in the list, their goal].
 * Otherwise it returns null.
 */
export function sight(goals, people, { x: from, w, gap }) {
  const stands = [...goals],
    shapes = goals.map((goal, i) => shapeOf(goal, people[i])),
    forward = new Set();
  /** Whether somebody's head is within reach of what `j` covers. */
  const meets = (i, j) => {
    const {
        head: { x, y, r },
      } = shapes[i],
      { left, right, top, foot } = shapes[j],
      dx = stands[i].x + x - stands[j].x,
      dy = stands[i].y + y - stands[j].y;
    return i !== j && dx + r > left && dx - r < right && dy + r > top && dy - r < foot;
  };
  function share(i) {
    const { x, y, z } = stands[i],
      { head } = shapes[i],
      before = stands.map((_, j) => j).filter((j) => stands[j].z > z && meets(i, j));
    return (
      DOTS.filter(
        ([dx, dy]) =>
          !before.some((j) =>
            covers(shapes[j], x + head.x + dx * head.r - stands[j].x, y + head.y + dy * head.r - stands[j].y),
          ),
      ).length / DOTS.length
    );
  }
  const shares = stands.map((_, i) => share(i)),
    least = shares.map((one) => min(one, ENOUGH));
  const hasRoom = ({ x, k, reach: [before, after] = [ELBOWS, ELBOWS] }) =>
    x - before * k > from && x + after * k < from + w && !(gap && x + ELBOWS * k > gap.from && x - ELBOWS * k < gap.to);
  /** Those of whom `i` hides too much, where they stand now. */
  const hiddenBy = (i) =>
    stands.flatMap((_, j) => (meets(j, i) && stands[i].z > stands[j].z && share(j) < least[j] ? [j] : []));

  /** Finds the nearest place for `j` where they are in sight and hide nobody else. `other` is somebody who goes along with them. */
  function stepAside(j, waiting, { wanted = least[j], other = null } = {}) {
    const group = other === null ? [j] : [j, other],
      old = group.map((one) => stands[one]),
      { k } = old[0];
    const isGood = (one) =>
      hasRoom(stands[one]) &&
      share(one) >= (one === j ? wanted : least[one]) &&
      hiddenBy(one).every((hidden) => waiting.includes(hidden));
    for (const [side, back] of ASIDE) {
      group.forEach((one, i) => {
        const { x, y, z } = old[i];
        stands[one] = { ...old[i], x: x + side * k, y: y + back * k, z: z + back * k };
      });
      if (group.every(isGood)) return true;
    }
    group.forEach((one, i) => {
      stands[one] = old[i];
    });
    return false;
  }

  return {
    /** How much of the head of each is in sight, from 0 to 1. */
    shares: () => stands.map((_, i) => share(i)),
    /**
     * Whoever is hidden steps to where one sees their head, those in front first. Those who are `fixed` can't, and
     * partnerOf(i) goes along. Returns where all of them stand then.
     */
    clear({ isFixed, partnerOf }) {
      const hidden = shares
        .flatMap((one, i) => (one < PLENTY && !isFixed(i) ? [i] : []))
        .sort((a, b) => stands[b].z - stands[a].z);
      hidden.forEach((one, n) => {
        const later = hidden.slice(n + 1),
          other = partnerOf(one);
        for (const wanted of [PLENTY, ENOUGH])
          if (share(one) < wanted && stepAside(one, later, { wanted, other })) break;
      });
      return stands;
    },
    step(i, goal) {
      const before = [...stands],
        shape = shapes[i];
      stands[i] = goal;
      shapes[i] = shapeOf(goal, people[i]);
      const hidden = hiddenBy(i);
      const goes =
        share(i) >= ENOUGH &&
        hidden.length <= TOO_MANY &&
        hidden.every((j, n) => !forward.has(j) && stepAside(j, hidden.slice(n + 1))) &&
        hidden.every((j) => share(j) >= least[j]);
      if (goes) {
        forward.add(i);
        return hidden.map((j) => [j, stands[j]]);
      }
      stands.splice(0, stands.length, ...before);
      shapes[i] = shape;
      return null;
    },
  };
}
