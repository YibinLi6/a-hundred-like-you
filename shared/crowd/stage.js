// Who stands where, doing what. No page and no canvas needed, so the moving crowd, the printed picture
// and the tests all share it.
import { K } from "./body.js";
import { dressed } from "./people.js";
import { POSES, RISE, stance } from "./poses.js";
import { loose, rows } from "./layout.js";
import { sight } from "./sight.js";
import { PLAYS, SCENES, sceneOf } from "./scenes.js";

export const COUNT = 100;
const FRONT = 1e4,
  MIDDLE = 5e3; // the counted are always painted last, those in the middle after the others
const FLIGHT = 5; // steps in a flight, windows in a bus
const APART = 0.2; // so far behind their place the middle group stands, in heights of a person: a strip of ground sets off the counted ones

const SHOULDERS = 0.26; // as long as the row behind stays so far behind them. Otherwise they would hide it

const choose = (list, who, i) => list[Math.floor(who.temper * 89 + i) % list.length];

// These places of a row turn to the left: about a third, and never two of three in a row in the same rhythm. In the
// next row it is others. Nobody does at the ends of a row or of a group, where there is only room for their things on the usual side.
const TURNED = new Set([1, 5, 7, 10, 14, 17, 18, 22]);
const isTurned = ({ row, col, cols }) => col > 0 && col < cols - 1 && TURNED.has((col + row * 9) % 25);

/** No two people hold their heads alike, also when they do the same thing: a pose with the head as this person holds it. */
function loosened(goal, who) {
  if (goal.hold?.asleep) return goal;
  const part = (n) => ((who.temper * n) % 1) * 2 - 1,
    pose = Float64Array.from(goal.pose),
    side = pose[K.yaw] > 90 ? -1 : 1;
  pose[K.nod] += part(37) * 6;
  pose[K.look] += side * (part(53) + 0.5) * 14; // rather towards us than away
  pose[K.roll] += part(71) * 4;
  return { ...goal, pose };
}

/** The person as this scene dresses them. */
export const costume = (who, name) => dressed(who, SCENES[name].outfit);

/** How somebody stands about. */
const about = (who) => stance(who.habit, who.left ? "left" : "right");

// In the arriving crowd some do more than stand: every few places two neighbours talk, and in the last
// row, where no face is behind the hand, a few wave.
const WAVING = [80, 87, 96],
  TALKING = [3, 9, 16, 24, 33, 41, 52, 60, 71, 84],
  DOG = 0.7; // so far along the front row
function arriving(people, box, cols, seed) {
  const places = loose(box, cols, seed),
    line = places.map((_, i) => i).sort((a, b) => places[a].row - places[b].row || places[a].col - places[b].col);
  const beyond = ({ x }) => x > box.gap?.from; // to the right of a gap
  // Where they leave a gap for somebody, they turn towards it.
  const goals = places.map((place, i) => ({
    ...place,
    z: place.y,
    tone: 1,
    ...(box.gap ? stance(people[i].habit, beyond(place) ? "left" : "right") : about(people[i])),
  }));
  for (const at of WAVING) Object.assign(goals[line[at]], stance("wave"));
  for (const at of TALKING) {
    const [a, b] = [goals[line[at]], goals[line[at + 1]]];
    // Closer together one of them would hide the other.
    if (a.row === b.row && b.x - a.x < a.k * 100 && b.x - a.x > a.k * 20) {
      Object.assign(a, stance("chat"));
      Object.assign(b, stance(people[line[at + 1]].temper < 0.5 ? "listen" : "chat", "left"));
    }
  }
  const walker = goals[line[Math.round(DOG * places.filter(({ row }) => row === 0).length)]];
  Object.assign(walker, stance("dog", beyond(walker) ? "right" : "left"), { z: walker.z + 99 }); // the dog must not get lost behind legs, nor stand in the gap
  return Object.assign(goals, { cols });
}

/** So far somebody reaches who does one of these things among the others, to each side of their place, in body units. */
const ROOM = { bus: [46, 20], stairs: [28, 30], windows: [24, 26], wash: [24, 28] },
  ELSE = [30, 30];

/**
 * How somebody who stands about does the `nth` of the things that belong to `scene`: a goal in the place of theirs, or
 * null where there is no room for it. They turn to `x` if they can, and nothing of theirs is in the gap. Where the
 * front row is cut off, they step up before it, so that one sees all of them.
 */
export function playing(goal, scene, nth, x, box) {
  const poses = PLAYS[scene],
    [behind, ahead] = ROOM[scene] ?? SCENES[scene].reach ?? ELSE,
    { gap } = box;
  const fits = (facing) => {
    const [left, right] = (facing === "right" ? [behind, ahead] : [ahead, behind]).map((units) => units * goal.k),
      from = goal.x - left,
      to = goal.x + right;
    return from >= box.x && to <= box.x + box.w && !(gap && to > gap.from && from < gap.to);
  };
  const facing = (x > goal.x ? ["right", "left"] : ["left", "right"]).find(fits);
  return facing && poses
    ? {
        ...goal,
        hold: null,
        via: undefined,
        idle: undefined,
        ...stance(poses[nth % poses.length], facing),
        y: Math.min(goal.y, (box.floor ?? Infinity) - 5 * goal.k),
        z: goal.z + FRONT,
      }
    : null;
}

/** Steps for those who take the stairs: they walk to the left, down for a knee and up for a hip. A flight that begins with one of the middle group is faint. */
function onStairs(place, goal, down, { does, bright }, wide) {
  const c = place.col % FLIGHT,
    tread = down ? (c + 1) * RISE : (FLIGHT - 1 - c) * RISE,
    w = (wide * 0.94) / place.k;
  const foot = does && down ? tread - RISE : tread; // the foot in front is already a step below
  goal.x = place.at.x + (2 - c) * wide * 0.06;
  goal.y = place.at.y - foot * place.k;
  goal.under = {
    name: "steps",
    x: goal.x,
    y: place.at.y,
    z: goal.z,
    k: goal.k,
    pose: goal.pose,
    tone: bright ? 1 : 0,
    row: { w, top: tread, rise: down ? -RISE : RISE, landing: !down && c === 0 },
  };
  if (does) goal.hold = { ...goal.hold, behind: null };
}

/** Buses of five windows. The first and the last one of a group, who sit in the places `from` to `to`, are as long as they need to be. */
function onBus(place, goal, i, [from, to], wide) {
  const c = place.col % FLIGHT,
    first = c === 0 || i === from,
    last = c === FLIGHT - 1 || i === to || place.col === place.cols - 1;
  goal.x = place.at.x + (2 - c) * wide * 0.09 - wide * 0.05;
  goal.y = place.at.y;
  goal.hold = { ...goal.hold, row: { w: (wide * 0.91) / place.k, first, last } };
  goal.joined = true;
}

/** Who belongs to whom: the groups, couples, and on the stairs the flights. `doing` is how many do it, the first `front` of them easily. */
function together(places, { scene, isStairs, front, doing }) {
  const groupOf = (i) => (i < front ? 0 : i < doing ? 1 : 2);
  /** The place of whoever dances with the one in place `i`, the other one of two in a row, if they do the same. Otherwise null. */
  const partnerOf = (i) => {
    const { row, col } = places[i],
      at = col % 2 ? i - 1 : i + 1,
      other = places[at];
    return scene.pairs && i < doing && other?.row === row && other.col >> 1 === col >> 1 && groupOf(at) === groupOf(i)
      ? at
      : null;
  };
  const beginOf = (i) => i - (places[i].col % FLIGHT), // a whole flight belongs to whoever stands at its foot
    climbs = (i) => isStairs && beginOf(i) < doing;
  return { groupOf, partnerOf, beginOf, climbs };
}

/** Where somebody dances with a partner: at arm's length, wherever the two of them stand. */
const inArms = (place, partner, side) => ({ x: (place.x + partner.x) / 2 + 18.5 * side, y: (place.y + partner.y) / 2 });

/**
 * What a hundred `people` should be doing, and where. `mode` is "arrive" (a loose crowd), "ask"
 * (`share` of them known by their colours), "show" (the first `front` do it, the next `partly` do it
 * with more trouble, the others don't) or "among" (the first `front` step forward). `order` says who
 * becomes known first. The result also says in how many files they stand, `cols`: whoever gets the
 * same number again has a short way.
 */
export function arrange(
  { name, joint = "knee", question, mode, share = 1, front = 0, partly = 0, cols: files },
  people,
  order,
  box,
  seed,
) {
  const scene = sceneOf(name, question),
    margin = Math.min(40, box.w * 0.03),
    inner = { x: box.x + margin, y: box.y, w: box.w - 2 * margin, h: box.h };
  if (mode === "arrive") return arriving(people, box, files ?? rows(inner).cols, seed);
  const known = Math.round(share * COUNT),
    rank = new Map(order.map((i, n) => [i, n]));
  const straight = Boolean(scene.joined || name === "stairs"); // a flight of stairs and a bus are as wide as five people
  const places = rows(inner, {
      gap: mode === "among" ? 0.16 : 0,
      split: front,
      need: scene.room,
      reach: scene.reach,
      over: margin * 0.8,
      above: scene.above,
      depth: scene.depth,
      straight,
      seed,
      files,
    }),
    { wide, step, cols, deep, k: size } = places;
  const can = scene.can[joint] ?? scene.can,
    some = scene.partly[joint] ?? scene.partly,
    cannot = scene.cannot[joint] ?? scene.cannot;
  const showing = mode === "show",
    doing = showing ? front + partly : 0;
  const { groupOf, partnerOf, beginOf, climbs } = together(places, {
    scene,
    isStairs: name === "stairs",
    front,
    doing,
  });
  const apart = 100 * Math.min(APART * size, Math.max(0, deep / 100 - SHOULDERS * size));
  places.forEach((place, i) => {
    const hasRoom = place.row < places.rows - 1; // behind the last ones there is none, and a bus would hide the one behind it
    if (scene.joined || !hasRoom || (climbs(i) ? beginOf(i) < front : groupOf(i) !== 1)) return;
    place.y -= apart;
    place.at.y -= apart;
  });
  const goals = places.map((place, i) => {
    place.cols = cols;
    const who = people[i],
      ahead = i < front,
      counted = showing && ahead,
      does = i < doing,
      middle = does && !counted;
    const last = place.row === places.rows - 1;
    const partner = places[partnerOf(i)];
    const back = does && step > 0 && (scene.pairs ? place.col >> 1 : place.col) % 2; // half a row behind the neighbours
    let pose = showing
      ? counted && scene.pairs && !partner
        ? "danceAlone"
        : choose(counted ? can : middle ? some : cannot, who, i)
      : "about";
    if ((back || place.col === cols - 1) && POSES[pose]?.clear) pose = can.find((name) => !POSES[name].clear);
    const pair = scene.pairs && place.col % 2,
      turned = does && i !== front && scene.turns && !POSES[pose].clear && isTurned(place),
      goal = { x: place.x, y: place.y, k: place.k, row: place.row, col: place.col };
    goal.tone = (mode === "ask" ? rank.get(i) < known : ahead) ? 1 : 0;
    goal.pale = middle ? 1 : 0;
    Object.assign(
      goal,
      pose === "about"
        ? about(who)
        : stance(
            pose,
            (does && name === "stairs") || pair || turned || (showing && !does && who.left) ? "left" : "right",
          ),
    );
    if (does) {
      Object.assign(goal, loosened(goal, who));
      goal.x += goal.shift * (turned ? -1 : 1) * place.k;
      // Somebody who turns to the one beside them has the same bed of flowers before them.
      if (turned && goal.hold?.before === "flowers" && !isTurned({ ...place, col: place.col - 1 }))
        goal.hold = { ...goal.hold, before: null };
      if (partner) Object.assign(goal, inArms(place, partner, goal.k * (pair ? 1 : -1)));
      if (back) goal.y -= step * (middle && last ? 0.85 : 1);
      const reach = scene.reach ?? ELSE;
      goal.reach = goal.name.endsWith("left") ? [...reach].reverse() : reach;
    }
    goal.z =
      goal.y +
      (ahead || middle ? (ahead ? FRONT : MIDDLE) + place.col * (scene.can.includes?.("sleep") ? 0.01 : -0.01) : 0);
    if (climbs(i)) onStairs(place, goal, joint === "knee", { does, bright: beginOf(i) < front }, wide);
    if (does && scene.joined) onBus(place, goal, i, counted ? [0, front - 1] : [front, doing - 1], wide);
    if (showing && name === "bus" && i === doing) goal.hold = { ...goal.hold, behind: "busStop" };
    return goal;
  });
  const isFixed = (i) => Boolean(goals[i].under || goals[i].joined);
  return Object.assign(sight(goals, people, box).clear({ isFixed, partnerOf }), { cols });
}
