// Who stands where, doing what. No page and no canvas needed, so the moving crowd, the printed picture
// and the tests all share it.
import { dressed } from "./people.js";
import { POSES, RISE, stance } from "./poses.js";
import { loose, rows } from "./layout.js";
import { SCENES, sceneOf } from "./scenes.js";

export const COUNT = 100;
const FRONT = 1e4; // people who are counted are always painted after the others
const FLIGHT = 5; // steps in a flight, windows in a bus

const choose = (list, who, i) => list[Math.floor(who.temper * 89 + i) % list.length];

/** The person as this scene dresses them. */
export const costume = (who, name) => dressed(who, SCENES[name].outfit);

/** How somebody stands about. */
const about = (who) => stance(who.habit, who.left ? "left" : "right");

// In the arriving crowd some do more than stand: every few places two neighbours talk, and in the last
// row, where no face is behind the hand, a few wave.
const WAVING = [80, 87, 96], TALKING = [3, 9, 16, 24, 33, 41, 52, 60, 71, 84], DOG = 20;
function arriving(people, box, cols, seed) {
  const places = loose(box, cols, seed), line = places.map((_, i) => i).sort((a, b) => places[a].row - places[b].row || places[a].col - places[b].col);
  const goals = places.map((place, i) => ({ ...place, z: place.y, tone: 1, ...about(people[i]) }));
  for (const at of WAVING) Object.assign(goals[line[at]], stance("wave"));
  for (const at of TALKING) {
    const [a, b] = [goals[line[at]], goals[line[at + 1]]];
    if (a.row === b.row) { Object.assign(a, stance("chat")); Object.assign(b, stance(people[line[at + 1]].temper < 0.5 ? "listen" : "chat", "left")); }
  }
  const walker = goals[line[DOG]];
  Object.assign(walker, stance("dog", "left"), { z: walker.z + 99 }); // the dog must not get lost behind legs
  return goals;
}

/** Steps for the counted: they walk to the left, down for a knee and up for a hip. */
function onStairs(place, goal, down, counted, wide) {
  const c = place.col % FLIGHT, tread = down ? (c + 1) * RISE : (FLIGHT - 1 - c) * RISE, w = (wide * 0.94) / place.k;
  const foot = counted && down ? tread - RISE : tread; // the foot in front is already a step below
  goal.x = place.at.x + (2 - c) * wide * 0.06;
  goal.y = place.at.y - foot * place.k;
  goal.under = { name: "steps", x: goal.x, y: place.at.y, z: goal.z, k: goal.k, pose: goal.pose, row: { w, top: tread, rise: down ? -RISE : RISE, landing: !down && c === 0 } };
  if (counted) goal.hold = { ...goal.hold, behind: null };
}

/** Buses of five windows. The last one is as long as it needs to be. */
function onBus(place, goal, i, front, wide) {
  const c = place.col % FLIGHT, last = c === FLIGHT - 1 || i === front - 1 || place.col === place.cols - 1;
  goal.x = place.at.x + (2 - c) * wide * 0.09 - wide * 0.05;
  goal.y = place.at.y;
  goal.hold = { ...goal.hold, row: { w: (wide * 0.91) / place.k, first: c === 0, last } };
  goal.joined = true;
}

/**
 * What a hundred `people` should be doing, and where. `mode` is "arrive" (a loose crowd), "ask"
 * (`share` of them known by their colours), "show" (the first `front` do it, the others don't) or
 * "among" (the first `front` step forward). `order` says who becomes known first.
 */
export function arrange({ name, joint = "knee", question, mode, share = 1, front = 0 }, people, order, box, seed) {
  const scene = sceneOf(name, question), margin = Math.min(40, box.w * 0.03), inner = { x: box.x + margin, y: box.y, w: box.w - 2 * margin, h: box.h };
  if (mode === "arrive") return arriving(people, box, rows(inner).cols, seed);
  const known = Math.round(share * COUNT), rank = new Map(order.map((i, n) => [i, n]));
  const places = rows(inner, { gap: mode === "among" ? 0.16 : 0, split: front, need: scene.room, reach: scene.reach, over: margin * 0.8, above: scene.above, seed }), { wide, step, cols } = places;
  const can = scene.can[joint] ?? scene.can, cannot = scene.cannot[joint] ?? scene.cannot;
  return places.map((place, i) => {
    place.cols = cols;
    const who = people[i], ahead = i < front, showing = mode === "show", counted = showing && ahead;
    const alone = scene.pairs && place.col % 2 === 0 && (place.col === cols - 1 || i === front - 1); // no partner left
    const back = counted && step > 0 && (scene.pairs ? place.col >> 1 : place.col) % 2; // half a row behind the neighbours
    let pose = showing ? (counted && alone ? "danceAlone" : choose(counted ? can : cannot, who, i)) : "about";
    if ((back || place.col === cols - 1) && POSES[pose]?.clear) pose = can.find((name) => !POSES[name].clear);
    const pair = scene.pairs && place.col % 2, goal = { x: place.x, y: place.y, k: place.k, row: place.row, col: place.col };
    goal.tone = (mode === "ask" ? rank.get(i) < known : ahead) ? 1 : 0;
    Object.assign(goal, pose === "about" ? about(who) : stance(pose, (counted && name === "stairs") || pair || (showing && !counted && who.left) ? "left" : "right"));
    if (counted) {
      goal.x += goal.shift * place.k;
      // Partners dance at arm's length, however wide the places are.
      if (scene.pairs) goal.x += ((wide - 37 * place.k) / 2) * (pair ? -1 : 1);
      if (step) goal.y = place.at.y - (back ? step : 0);
    }
    goal.z = goal.y + (ahead ? FRONT + place.col * (scene.can.includes?.("sleep") ? 0.01 : -0.01) : 0);
    if (showing && name === "stairs" && i - (place.col % FLIGHT) < front) onStairs(place, goal, joint === "knee", counted, wide);
    if (counted && scene.joined) onBus(place, goal, i, front, wide);
    if (showing && name === "bus" && i === front) goal.hold = { ...goal.hold, behind: "busStop" };
    return goal;
  });
}
