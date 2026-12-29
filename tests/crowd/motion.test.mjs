// How one person gets from what they do to what they should do. No page and no canvas needed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { K } from "../../shared/crowd/body.js";
import { Actor, beats, strolls, turns } from "../../shared/crowd/motion.js";
import { cast } from "../../shared/crowd/draw.js";
import { SCENES } from "../../shared/crowd/scenes.js";
import { arrange } from "../../shared/crowd/stage.js";

const people = cast(7),
  order = [...people.keys()];
const goals = (state) =>
  arrange({ name: "kneel", joint: "knee", ...state }, people, order, { x: 0, y: 0, w: 1440, h: 490 }, 7);
const asked = goals({ mode: "ask", share: 1 }),
  shown = goals({ mode: "show", front: 12, partly: 30 }),
  other = goals({ mode: "show", front: 30, partly: 41 });
/** Person `i` as they stand about in their own colours. */
const standing = (i) => {
  const actor = new Actor(people[i]);
  actor.settle(asked[i]);
  return actor;
};
const seen = ({ x, y, tone, pale, pose }) => ({ x, y, tone, pale, pose: [...pose] });

test("the first counted one moves with the number, then the middle group turns pale, then the others go into the shade", () => {
  const { partly: partlyAt, others: othersAt } = beats();
  assert.ok(partlyAt > 200 && othersAt > partlyAt + 200);
  for (const [front, partly] of [
    [12, 30],
    [30, 41],
    [1, 1],
    [0, 60],
    [60, 40],
    [100, 0],
  ]) {
    const groups = people.map((_, i) => (i < front ? "counted" : i < front + partly ? "partly" : "others"));
    const starts = turns(people.map((who, i) => ({ actor: { who }, goal: { col: i % 25 }, group: groups[i] }))),
      of = (group) => starts.filter((_, i) => groups[i] === group);
    const last = Math.max(0, ...of("counted").map(({ start }) => start)),
      about = `${front} and ${partly}`;
    for (const { start, early } of of("partly"))
      assert.ok(
        (!front || start > last) && early >= partlyAt && early < partlyAt + 300,
        `${about}: light after ${early} ms, moves after ${start}, the last counted one after ${last}`,
      );
    for (const { start, early } of of("others")) assert.ok(start < 500 && early >= othersAt && early < 900, about);
    if (front) assert.equal(of("counted")[0].start, 0, about);
    assert.ok(
      starts.every(({ start }) => start >= 0 && start < 2600),
      about,
    );
  }
});

test("people come in for the first time in small parties, each at its own time and pace, and all of them are there soon", () => {
  let last = 0;
  const chance = () => (last = (last * 7 + 0.31) % 1);
  const moves = people.map((who, i) => ({
      actor: { who },
      goal: { row: Math.floor(i / 25), col: i % 25 },
      far: 40 + 30 * Math.min(i % 25, 24 - (i % 25)),
    })),
    plan = strolls(moves, chance);
  const starts = plan.map(({ start }) => start),
    ends = plan.map(({ start, within }) => start + within[0]);
  assert.ok(
    Math.min(...starts) < 100 && Math.max(...starts) > 1000 && Math.max(...ends) <= 3300,
    `${Math.min(...starts)} to ${Math.max(...starts)}, there after ${Math.max(...ends)}`,
  );
  assert.ok(new Set(plan.map(({ within }) => Math.round(within[0]))).size > 20);
});

test("whoever has walked turns at the end of the way, the head before the body, and does it without a jump", () => {
  const actor = standing(20),
    goal = { ...asked[20], x: asked[20].x + 300 * asked[20].k },
    yaw = [],
    face = [];
  actor.go(goal, 0);
  for (let now = 0; actor.moving; now += 16) {
    actor.update(now);
    yaw.push(actor.pose[K.yaw]);
    face.push(actor.pose[K.yaw] + actor.pose[K.look]);
  }
  const jumps = (list) => Math.max(...list.slice(1).map((turn, i) => Math.abs(turn - list[i]))),
    half = (list) => list.length - list.toReversed().findIndex((turn) => Math.abs(turn - list.at(-1)) > 40);
  assert.ok(jumps(yaw) < 9 && jumps(face) < 9, `${jumps(yaw)} and ${jumps(face)} degrees in one frame`);
  assert.ok(half(face) < half(yaw), "the head turns first");
});

test("in every scene a number is there within five seconds, another one within three, and the counted ones go first", () => {
  // Somebody like the visitor, and everyone: true figures for kneeling, nights, stairs, washing and sudden pain.
  const figures = [
    [
      [12, 30],
      [30, 41],
    ],
    [
      [45, 28],
      [62, 23],
    ],
    [
      [29, 50],
      [73, 25],
    ],
    [
      [47, 50],
      [89, 11],
    ],
    [
      [59, 12],
      [77, 15],
    ],
  ];
  const changes = figures.flatMap(([like, all]) => [
    [null, like],
    [null, all],
    [like, all],
    [all, like],
  ]); // from nothing, or from the other one
  for (const name of Object.keys(SCENES))
    for (const [w, h] of [
      [1440, 480],
      [390, 420],
    ])
      for (const [from, to] of changes) {
        const place = (state) =>
            arrange(
              { name, ...(state ? { mode: "show", front: state[0], partly: state[1] } : { mode: "ask" }) },
              people,
              order,
              { x: 0, y: 0, w, h },
              7,
            ),
          old = place(from),
          about = `${name} at ${w} by ${h}, ${from} to ${to}`;
        const moves = place(to)
          .map((goal, i) => ({
            actor: new Actor(people[i]),
            goal,
            group: i < to[0] ? "counted" : i < to[0] + to[1] ? "partly" : "others",
          }))
          .filter(({ actor, goal }, i) => {
            actor.settle(old[i]);
            return ["name", "tone", "pale", "x", "y"].some((key) => goal[key] !== old[i][key]);
          });
        const plan = turns(moves, { again: from !== null });
        moves.forEach(({ actor, goal }, i) => actor.send(goal, plan[i].start, plan[i]));
        let last = 0;
        for (let now = 0; moves.some(({ actor }) => actor.moving); now += 50) {
          for (const { actor } of moves) actor.update(now);
          last = now;
        }
        assert.ok(last < (from ? 2700 : 4750), `${about}: ${last} ms`); // the rest is for slow computers
        const starts = (group) => plan.filter((_, i) => moves[i].group === group).map(({ start }) => start),
          middle = (list) => list.sort((a, b) => a - b)[list.length >> 1] ?? NaN;
        assert.ok(!(middle(starts("counted")) > middle(starts("partly"))), about);
      }
});

test("people who close a gap set off and get there nearly together, however far they have to go", () => {
  const plan = turns(
    people.map((who, i) => ({ actor: { who }, goal: { col: i % 25 }, group: null })),
    { together: true },
  );
  assert.ok(plan.every(({ start, early }) => start >= 0 && start < 150 && early === undefined));
  for (const far of [0, 40, 900]) {
    const actor = standing(20),
      { within } = plan[20];
    actor.send({ ...asked[20], x: asked[20].x + far, k: asked[20].k * 1.2 }, 0, { within });
    actor.update(1180);
    assert.ok(actor.moving, `${far} pixels`);
    actor.update(1200);
    assert.ok(!actor.moving, `${far} pixels`);
  }
});

test("when the stage moves under people everybody stays where they are seen, whatever they are doing", () => {
  const doing = {
    "stands": () => {},
    "walks": (actor) => {
      actor.send(other[60], 0);
      actor.update(300);
    },
    "walks and knows where to go next": (actor) => {
      actor.send(other[60], 0);
      actor.send(shown[60], 700);
      actor.update(300);
    },
    "stands on steps": (actor) =>
      actor.settle(
        arrange(
          { name: "stairs", joint: "knee", mode: "show", front: 80 },
          people,
          order,
          { x: 0, y: 0, w: 1440, h: 490 },
          7,
        )[60],
      ),
    "is about to come into sight elsewhere": (actor) => {
      actor.print = {};
      actor.appear(other[60], 500);
    },
    "is coming into sight elsewhere": (actor) => {
      actor.print = {};
      actor.appear(other[60], 0);
      actor.update(300);
    },
    "is about to go": (actor) => {
      actor.print = {};
      actor.appear(null, 500);
    },
  };
  for (const [what, begin] of Object.entries(doing)) {
    const [here, there] = [standing(60), standing(60)];
    // Two goals of their own, because a shift moves the goal as well.
    for (const actor of [here, there]) {
      actor.goal = { ...actor.goal };
      begin(actor);
      if (actor.goal) actor.goal = { ...actor.goal, under: actor.goal.under && { ...actor.goal.under } };
      if (actor.next) actor.next = { ...actor.next, goal: actor.next.goal && { ...actor.next.goal } };
    }
    there.shift(-49);
    for (const now of [300, 600, 690]) {
      for (const actor of [here, there]) actor.update(now);
      const a = seen(here),
        b = seen(there);
      assert.ok(
        Math.abs(b.y - a.y + 49) < 1e-9 && Math.abs(there.z - here.z + 49) < 1e-9,
        `${what}, ${now} ms: ${a.y} and ${b.y}`,
      );
      assert.deepEqual({ ...b, y: 0 }, { ...a, y: 0 }, what);
      if (here.under) assert.ok(Math.abs(there.under.y - here.under.y + 49) < 1e-9, "the steps stay under them");
      if (here.fade)
        assert.ok(
          Math.abs(there.fade.past.y - here.fade.past.y + 49) < 1e-9,
          `${what}: so does the picture of them that fades`,
        );
    }
    there.send(other[60], 700);
    for (let now = 700; there.moving; now += 16) there.update(now);
    assert.deepEqual([there.x, there.y], [other[60].x, other[60].y], `${what}: a new goal is where it is`);
  }
});

test("when only their room changes nobody gets up: they go on with what they do, and glide there from where they are seen", () => {
  const lower = (state) =>
    arrange(
      { name: "kneel", joint: "knee", ...state, cols: asked.cols }, // they keep to their rows
      people,
      order,
      { x: 40, y: 60, w: 1360, h: 330 },
      7,
    );
  const [ask, like, all] = [
    { mode: "ask", share: 1 },
    { mode: "show", front: 12, partly: 30 },
    { mode: "show", front: 30, partly: 41 },
  ];
  const doing = {
    // who they are, what they do until 300 ms, and where they belong in the lower room
    "kneels": [5, (actor) => actor.settle(goals(like)[5]), like],
    "is about to kneel": [20, (actor) => actor.send(goals(like)[20], 2000, { early: 100 }), like],
    "is kneeling down": [5, (actor) => actor.send(goals(like)[5], 0), like],
    "comes in from the side": [
      60,
      (actor) => {
        actor.settle({ ...goals(ask)[60], x: -400 });
        actor.send(goals(ask)[60], 0);
      },
      ask,
    ],
    "knows what to do after that": [
      20,
      (actor) => {
        actor.send(goals(like)[20], 0);
        actor.send(goals(all)[20], 700);
      },
      all,
    ],
    "stands on steps": [
      5,
      (actor) =>
        actor.settle(
          arrange({ name: "stairs", joint: "knee", ...like }, people, order, { x: 0, y: 0, w: 1440, h: 490 }, 7)[5],
        ),
      { name: "stairs", ...like },
    ],
  };
  const near = (a, b) => Math.abs(a - b) < 1e-6;
  for (const [what, [i, begin, state]] of Object.entries(doing)) {
    const [here, there] = [standing(i), standing(i)],
      goal = lower(state)[i];
    for (const actor of [here, there]) {
      begin(actor);
      actor.update(290);
      actor.update(300);
    }
    const last = here.next?.goal ?? here.goal,
      right = goal.x - last.x,
      down = goal.y - last.y,
      grown = goal.k / last.k,
      from = here.seen();
    there.glide(goal, 300, 77);
    const at = there.seen();
    assert.ok(near(at.x, from.x) && near(at.y, from.y + 77) && near(at.k, from.k), `${what}: nobody jumps`);
    let far = Infinity;
    for (const now of [310, 330, 400, 500, 600, 611, 700, 900, 2400]) {
      for (const actor of [here, there]) actor.update(now);
      assert.deepEqual(
        [there.tone, there.pale, there.grip, ...there.pose],
        [here.tone, here.pale, here.grip, ...here.pose],
        `${what}: at ${now} ms they do something else`,
      );
      const is = there.seen(),
        away = Math.hypot(is.x - here.x - right, is.y - here.y - down);
      assert.ok(
        now < 610 ? away < far || away === 0 : near(away, 0) && near(is.k, here.k * grown),
        `${what}: at ${now} ms they are ${away} pixels away from their place`,
      );
      if (here.under && there.under)
        assert.ok(
          now < 610 || near(there.under.y - there.y, (here.under.y - here.y) * grown),
          "the steps stay under them",
        );
      far = away;
    }
    for (let now = 2400; there.moving; now += 16) {
      there.update(now);
      assert.ok(now < 9000, "it comes to an end");
    }
    assert.deepEqual(
      [there.x, there.y, there.z, there.k, ...there.pose],
      [goal.x, goal.y, goal.z, goal.k, ...goal.pose],
      `${what}: in the end they are where they belong`,
    );
  }
});

test("where another amount of room asks for another pose, people change it on the spot, and a glide may follow another one", () => {
  const actor = standing(20),
    start = actor.seen(),
    { x } = asked[20],
    other = (right) => ({
      ...asked[20],
      x: x + right,
      k: asked[20].k * 0.8,
      name: "about, left",
      pose: asked[60].pose,
    });
  actor.goal = { ...actor.goal }; // its own, because it moves with them
  actor.glide(other(90), 0);
  actor.update(0);
  actor.update(100);
  assert.ok(actor.moving && !actor.walks && actor.seen().x > start.x, "nobody walks for that");
  const on = actor.seen();
  actor.glide(other(130), 100, -10);
  assert.ok(Math.abs(actor.seen().x - on.x) < 1e-9 && Math.abs(actor.seen().y - on.y + 10) < 1e-9);
  for (let now = 100; actor.update(now); now += 16) assert.ok(now < 3000);
  assert.deepEqual([actor.x, actor.slip, ...actor.pose], [x + 130, null, ...asked[60].pose]);
  actor.glide(asked[20], 3000);
  actor.settle(asked[20]);
  assert.deepEqual(
    actor.seen(),
    { x, y: asked[20].y, z: asked[20].z, k: asked[20].k },
    "whoever is put somewhere is there",
  );
});

test("whoever comes into sight elsewhere never walks there: the picture of them before goes, and the one of them there comes", () => {
  const actor = standing(60),
    from = actor.seen(),
    before = {},
    { x, y } = other[60];
  assert.notDeepEqual([from.x, from.y], [x, y]);
  actor.appear(other[60], 100);
  for (const now of [90, 120])
    assert.ok(actor.update(now) && actor.x === from.x, `${now} ms: there is no picture of them yet`);
  actor.print = before;
  actor.update(130);
  assert.deepEqual([actor.x, actor.y, actor.moving, actor.busy], [x, y, false, true], "they are there");
  assert.ok(
    actor.fade.past.x === from.x &&
      actor.fade.past.y === from.y &&
      actor.fade.past.print === before &&
      actor.print === null,
    "and are still seen where they were",
  );
  assert.ok(actor.update(900) && actor.fade.part === 0, "until there is a picture of them there, too");
  actor.print = {};
  actor.fade.since = 900; // the crowd says so
  let now = 900;
  for (let part = 0; actor.busy; now += 16) {
    assert.ok(actor.update(now) && (!actor.fade || actor.fade.part >= part), `${now} ms`);
    part = actor.fade?.part;
  }
  assert.ok(now > 1280 && now < 1340 && !actor.update(now), `after ${now} ms there is nothing left to paint`);
});

test("whoever goes fades where they are, also in the middle of a step", () => {
  const actor = standing(60);
  actor.send(other[60], 0);
  actor.update(700);
  const { x, y } = actor.seen(),
    pose = [...actor.pose];
  actor.appear(null, 800);
  actor.print = {};
  let now = 700;
  for (; actor.update(now); now += 16)
    assert.deepEqual([actor.x, actor.y, ...actor.pose], [x, y, ...pose], `${now} ms`);
  assert.ok(now > 1180 && now < 1240, `they are gone after ${now} ms`);
});

test("whoever is sent elsewhere while they come into sight doesn't flash", () => {
  for (const [at, isOld] of [
    [100, true],
    [300, false],
  ]) {
    const actor = standing(60),
      [before, there] = [{}, {}];
    actor.print = before;
    actor.appear(other[60], 0);
    actor.update(0);
    actor.print = there;
    actor.fade.since = 0;
    actor.update(at);
    actor.appear(asked[60], at);
    actor.update(at + 1);
    assert.equal(
      actor.fade.past.print,
      isOld ? before : there,
      `after ${at} ms the clearer one of the two pictures goes on`,
    );
  }
});

test("whoever waits for their turn can be a picture, and whoever moves can't", () => {
  const actor = standing(5);
  actor.print = {};
  actor.send(shown[5], 500);
  actor.update(400);
  assert.ok(actor.waits && actor.print);
  actor.update(600);
  assert.ok(!actor.waits && !actor.print);
});

test("those in the middle show at once that they belong together, and move later", () => {
  const actor = standing(20),
    before = seen(actor);
  actor.send(shown[20], 2000, { early: 100 });
  for (const [now, light] of [
    [0, 0],
    [100, 0],
    [365, 0.5],
    [630, 1],
    [1990, 1],
  ]) {
    assert.equal(actor.update(now), true);
    const { tone, pale, ...where } = seen(actor);
    assert.ok(
      Math.abs(pale - light) < 0.01 && Math.abs(tone + pale - 1) < 1e-9,
      `${now} ms: light ${pale}, own colours ${tone}`,
    );
    assert.deepEqual(where, { x: before.x, y: before.y, pose: before.pose }, `${now} ms`);
  }
  actor.update(2600);
  assert.notDeepEqual(seen(actor).pose, before.pose);
  for (let now = 2600; actor.moving; now += 16) {
    actor.update(now);
    assert.ok(now < 9000, "it comes to an end");
  }
  assert.deepEqual(seen(actor), { x: shown[20].x, y: shown[20].y, tone: 0, pale: 1, pose: [...shown[20].pose] });
});

test("the colours never leave what lies between the old and the new ones, whatever comes when", () => {
  for (const i of [5, 20, 35, 60]) {
    const actor = standing(i);
    const calls = [
      [0, shown[i], 900, 40],
      [700, other[i], 1500, 760],
      [1300, shown[i], 1400, 1400],
      [1350, asked[i], 1500, null],
      [2600, other[i], 3000, 2600],
    ];
    for (let now = 0; now < 9000; now += 16) {
      for (const [at, goal, start, early] of calls) if (at >= now && at < now + 16) actor.send(goal, start, { early });
      actor.update(now);
      assert.ok(
        actor.tone >= 0 && actor.tone <= 1 && actor.pale >= 0 && actor.pale <= 1 && actor.tone + actor.pale <= 1.0001,
        `person ${i} after ${now} ms: ${actor.tone} and ${actor.pale}`,
      );
      assert.ok(Number.isFinite(actor.x + actor.y + actor.pose[0]));
    }
    assert.equal(actor.moving, false);
    assert.deepEqual([actor.tone, actor.pale], [other[i].tone, other[i].pale]);
  }
});
