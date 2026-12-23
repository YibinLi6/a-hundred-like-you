// How one person gets from what they do to what they should do. No page and no canvas needed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Actor, turns } from "../../shared/crowd/motion.js";
import { cast } from "../../shared/crowd/draw.js";
import { SCENES } from "../../shared/crowd/scenes.js";
import { arrange } from "../../shared/crowd/stage.js";

const people = cast(7), order = [...people.keys()];
const goals = (state) => arrange({ name: "kneel", joint: "knee", ...state }, people, order, { x: 0, y: 0, w: 1440, h: 490 }, 7);
const asked = goals({ mode: "ask", share: 1 }), shown = goals({ mode: "show", front: 12, partly: 30 }), other = goals({ mode: "show", front: 30, partly: 41 });
/** Person `i` as they stand about in their own colours. */
const standing = (i) => { const actor = new Actor(people[i]); actor.settle(asked[i]); return actor; };
const seen = ({ x, y, tone, pale, pose }) => ({ x, y, tone, pale, pose: [...pose] });

test("the counted ones begin one after the other, then those in the middle, and the others make room at once", () => {
  for (const [front, partly] of [[12, 30], [30, 41], [1, 1], [0, 60], [60, 40], [100, 0]]) {
    const groups = people.map((_, i) => (i < front ? "counted" : i < front + partly ? "partly" : "others"));
    const starts = turns(people.map((who, i) => ({ actor: { who }, goal: { col: i % 25 }, group: groups[i] }))), of = (group) => starts.filter((_, i) => groups[i] === group);
    const last = Math.max(0, ...of("counted").map(({ start }) => start)), about = `${front} and ${partly}`;
    for (const { start, early } of of("partly")) assert.ok((!front || start > last) && early < 500, `${about}: light after ${early} ms, moves after ${start}, the last counted one after ${last}`);
    for (const { start, early } of of("others")) assert.ok(start < 500 && early === undefined, about);
    assert.ok(starts.every(({ start }) => start >= 0 && start < 2600), about);
  }
});

test("in every scene a number is there within five seconds, another one within three, and the counted ones go first", () => {
  // Somebody like the visitor, and everyone: true figures for kneeling, nights, stairs, washing and sudden pain.
  const figures = [[[12, 30], [30, 41]], [[45, 28], [62, 23]], [[29, 50], [73, 25]], [[47, 50], [89, 11]], [[59, 12], [77, 15]]];
  const changes = figures.flatMap(([like, all]) => [[null, like], [null, all], [like, all], [all, like]]); // from nothing, or from the other one
  for (const name of Object.keys(SCENES)) for (const [w, h] of [[1440, 480], [390, 420]]) for (const [from, to] of changes) {
    const place = (state) => arrange({ name, ...(state ? { mode: "show", front: state[0], partly: state[1] } : { mode: "ask" }) }, people, order, { x: 0, y: 0, w, h }, 7), old = place(from), about = `${name} at ${w} by ${h}, ${from} to ${to}`;
    const moves = place(to).map((goal, i) => ({ actor: new Actor(people[i]), goal, group: i < to[0] ? "counted" : i < to[0] + to[1] ? "partly" : "others" }))
      .filter(({ actor, goal }, i) => { actor.settle(old[i]); return ["name", "tone", "pale", "x", "y"].some((key) => goal[key] !== old[i][key]); });
    const plan = turns(moves, { again: from !== null });
    moves.forEach(({ actor, goal }, i) => actor.send(goal, plan[i].start, plan[i]));
    let last = 0;
    for (let now = 0; moves.some(({ actor }) => actor.moving); now += 50) { for (const { actor } of moves) actor.update(now); last = now; }
    assert.ok(last < (from ? 2700 : 4750), `${about}: ${last} ms`); // the rest is for slow computers
    const starts = (group) => plan.filter((_, i) => moves[i].group === group).map(({ start }) => start), middle = (list) => list.sort((a, b) => a - b)[list.length >> 1] ?? NaN;
    assert.ok(!(middle(starts("counted")) > middle(starts("partly"))), about);
  }
});

test("people who close a gap set off and get there nearly together, however far they have to go", () => {
  const plan = turns(people.map((who, i) => ({ actor: { who }, goal: { col: i % 25 }, group: null })), { together: true });
  assert.ok(plan.every(({ start, early }) => start >= 0 && start < 150 && early === undefined));
  for (const far of [0, 40, 900]) {
    const actor = standing(20), { within } = plan[20];
    actor.send({ ...asked[20], x: asked[20].x + far, k: asked[20].k * 1.2 }, 0, { within });
    actor.update(1180); assert.ok(actor.moving, `${far} pixels`);
    actor.update(1200); assert.ok(!actor.moving, `${far} pixels`);
  }
});

test("when the stage moves under people everybody stays where they are seen, whatever they are doing", () => {
  const doing = {
    "stands": () => {},
    "walks": (actor) => { actor.send(other[60], 0); actor.update(300); },
    "walks and knows where to go next": (actor) => { actor.send(other[60], 0); actor.send(shown[60], 700); actor.update(300); },
    "stands on steps": (actor) => actor.settle(arrange({ name: "stairs", joint: "knee", mode: "show", front: 80 }, people, order, { x: 0, y: 0, w: 1440, h: 490 }, 7)[60]),
  };
  for (const [what, begin] of Object.entries(doing)) {
    const [here, there] = [standing(60), standing(60)];
    // Two goals of their own, because a shift moves the goal as well.
    for (const actor of [here, there]) { actor.goal = { ...actor.goal }; begin(actor); if (actor.goal) actor.goal = { ...actor.goal, under: actor.goal.under && { ...actor.goal.under } }; if (actor.next) actor.next = { ...actor.next, goal: { ...actor.next.goal } }; }
    there.shift(-49);
    for (const now of [300, 600, 690]) {
      for (const actor of [here, there]) actor.update(now);
      const a = seen(here), b = seen(there);
      assert.ok(Math.abs(b.y - a.y + 49) < 1e-9 && Math.abs(there.z - here.z + 49) < 1e-9, `${what}, ${now} ms: ${a.y} and ${b.y}`);
      assert.deepEqual({ ...b, y: 0 }, { ...a, y: 0 }, what);
      if (here.under) assert.ok(Math.abs(there.under.y - here.under.y + 49) < 1e-9, "the steps stay under them");
    }
    there.send(other[60], 700); for (let now = 700; there.moving; now += 16) there.update(now);
    assert.deepEqual([there.x, there.y], [other[60].x, other[60].y], `${what}: a new goal is where it is`);
  }
});

test("those in the middle show at once that they belong together, and move later", () => {
  const actor = standing(20), before = seen(actor);
  actor.send(shown[20], 2000, { early: 100 });
  for (const [now, light] of [[0, 0], [100, 0], [365, 0.5], [630, 1], [1990, 1]]) {
    assert.equal(actor.update(now), true);
    const { tone, pale, ...where } = seen(actor);
    assert.ok(Math.abs(pale - light) < 0.01 && Math.abs(tone + pale - 1) < 1e-9, `${now} ms: light ${pale}, own colours ${tone}`);
    assert.deepEqual(where, { x: before.x, y: before.y, pose: before.pose }, `${now} ms`);
  }
  actor.update(2600);
  assert.notDeepEqual(seen(actor).pose, before.pose);
  for (let now = 2600; actor.moving; now += 16) { actor.update(now); assert.ok(now < 9000, "it comes to an end"); }
  assert.deepEqual(seen(actor), { x: shown[20].x, y: shown[20].y, tone: 0, pale: 1, pose: [...shown[20].pose] });
});

test("the colours never leave what lies between the old and the new ones, whatever comes when", () => {
  for (const i of [5, 20, 35, 60]) {
    const actor = standing(i);
    const calls = [[0, shown[i], 900, 40], [700, other[i], 1500, 760], [1300, shown[i], 1400, 1400], [1350, asked[i], 1500, null], [2600, other[i], 3000, 2600]];
    for (let now = 0; now < 9000; now += 16) {
      for (const [at, goal, start, early] of calls) if (at >= now && at < now + 16) actor.send(goal, start, { early });
      actor.update(now);
      assert.ok(actor.tone >= 0 && actor.tone <= 1 && actor.pale >= 0 && actor.pale <= 1 && actor.tone + actor.pale <= 1.0001, `person ${i} after ${now} ms: ${actor.tone} and ${actor.pale}`);
      assert.ok(Number.isFinite(actor.x + actor.y + actor.pose[0]));
    }
    assert.equal(actor.moving, false);
    assert.deepEqual([actor.tone, actor.pale], [other[i].tone, other[i].pale]);
  }
});
