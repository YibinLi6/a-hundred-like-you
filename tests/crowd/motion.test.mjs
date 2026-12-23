// How one person gets from what they do to what they should do. No page and no canvas needed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Actor, turns } from "../../shared/crowd/motion.js";
import { cast } from "../../shared/crowd/draw.js";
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

test("those in the middle show at once that they belong together, and move later", () => {
  const actor = standing(20), before = seen(actor);
  actor.send(shown[20], 2000, 100);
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
      for (const [at, goal, start, early] of calls) if (at >= now && at < now + 16) actor.send(goal, start, early);
      actor.update(now);
      assert.ok(actor.tone >= 0 && actor.tone <= 1 && actor.pale >= 0 && actor.pale <= 1 && actor.tone + actor.pale <= 1.0001, `person ${i} after ${now} ms: ${actor.tone} and ${actor.pale}`);
      assert.ok(Number.isFinite(actor.x + actor.y + actor.pose[0]));
    }
    assert.equal(actor.moving, false);
    assert.deepEqual([actor.tone, actor.pale], [other[i].tone, other[i].pale]);
  }
});
