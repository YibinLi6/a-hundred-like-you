// Who stands where. The number must be right, readable, and change only what it has to.
import assert from "node:assert/strict";
import { test } from "node:test";
import { HEAD, HIP, FRAME, L, R, joints } from "../../shared/crowd/body.js";
import { random, shuffle } from "../../shared/crowd/people.js";
import { cast, SvgPen } from "../../shared/crowd/draw.js";
import { SCENES, sceneOf } from "../../shared/crowd/scenes.js";
import { sight } from "../../shared/crowd/sight.js";
import { arrange, costume, playing } from "../../shared/crowd/stage.js";
import { paintCrowd } from "../../shared/crowd/paint.js";

const people = cast(7),
  order = shuffle([...people.keys()], random(10));
const BOXES = [
  [360, 300],
  [390, 420],
  [390, 560],
  [768, 500],
  [820, 300],
  [1024, 420],
  [1440, 490],
  [1440, 900],
  [1920, 620],
  [2560, 1200],
];
const stand = (options, [w, h] = [1440, 490]) =>
  arrange({ joint: "knee", mode: "show", ...options }, people, order, { x: 0, y: 0, w, h }, 7);
const names = Object.keys(SCENES).filter((name) => name !== "arrive");
/** Every scene, and every question that has poses of its own. */
const worlds = names.flatMap((name) => [
  { name },
  ...Object.keys(SCENES[name].own ?? {}).map((question) => ({ name, question })),
]);

test("a hundred people fit into every box, from a small phone to a wide screen", () => {
  const S = new Float64Array(FRAME);
  for (const [w, h] of BOXES)
    for (const { name, question } of worlds)
      for (const joint of ["knee", "hip"])
        for (const front of [0, 1, 13, 57, 92, 100]) {
          const goals = stand({ name, question, joint, front }, [w, h]);
          assert.equal(goals.length, 100);
          goals.forEach((goal, i) => {
            const where = `${name}, ${front}, person ${i} in ${w} by ${h}`;
            joints(people[i].body, goal.pose, S);
            const scale = goal.k * people[i].tall,
              head = { x: goal.x + S[HEAD * 3] * scale, y: goal.y + S[HEAD * 3 + 1] * scale };
            assert.ok(head.x > 0 && head.x < w, `${where}: the head is at x ${head.x.toFixed(0)}`);
            assert.ok(head.y - 12 * scale > 0, `${where}: the head is ${(-head.y + 12 * scale).toFixed(0)} too high`);
            assert.ok(goal.y <= h + 1, `${where}: the feet are at y ${goal.y.toFixed(0)}`);
          });
        }
});

test("nobody is cut off at an edge, nor is what they carry or sit on", () => {
  for (const [w, h] of [
    [390, 520],
    [820, 300],
    [1440, 490],
  ])
    for (const { name, question } of worlds)
      for (const joint of name === "stairs" ? ["knee", "hip"] : ["knee"])
        for (const [front, partly] of [
          [13, 0],
          [100, 0],
          [12, 30],
          [0, 100],
        ]) {
          const pen = new SvgPen(w, h);
          paintCrowd(
            pen,
            stand({ name, question, joint, front, partly }, [w, h]).map((goal, i) => ({
              ...goal,
              who: costume(people[i], name),
            })),
            sceneOf(name, question),
          );
          const [left, top, right, bottom] = pen.bounds;
          assert.ok(
            left >= 2 && top >= 0 && right <= w - 2 && bottom <= h,
            `${question ?? name}, ${front} and ${partly} in ${w} by ${h}: ${pen.bounds.map(Math.round)}`,
          );
        }
});

test("people can be painted at every moment of a change, half in colour and with half their things", () => {
  for (const { name, question } of worlds)
    for (const joint of ["knee", "hip"])
      for (const [tone, size, pale] of [
        [1, 1, 0],
        [0.6, 0.8, 0.4],
        [0.3, 0.3, 0],
        [0, 0.5, 0.5],
        [0, 1, 1],
      ]) {
        const pen = new SvgPen(820, 300),
          goals = stand({ name, question, joint, front: 40, partly: 40 }, [820, 300]);
        paintCrowd(
          pen,
          goals.map((goal, i) => ({
            ...goal,
            tone,
            pale,
            hold: goal.hold && { ...goal.hold, size },
            who: costume(people[i], name),
          })),
          sceneOf(name, question),
        );
        assert.doesNotMatch(
          pen.toString(),
          /NaN|undefined|Infinity|null/,
          `${question ?? name}, tone ${tone}, light ${pale}`,
        );
      }
});

test("people are at least 50 pixels tall on a phone, and 45 in the smallest box", () => {
  for (const [box, least] of [
    [[390, 420], 50],
    [[390, 560], 50],
    [[360, 300], 45],
  ])
    for (const name of names) {
      const tall = 100 * stand({ name, front: 13 }, box)[0].k;
      assert.ok(tall >= least, `${name}: ${tall.toFixed(0)} pixels in ${box.join(" by ")}`);
    }
});

test("exactly the counted ones do it, from the left end of the front row on", () => {
  for (const name of names)
    for (const front of [0, 1, 13, 30, 57, 92, 100]) {
      const goals = stand({ name, front });
      assert.equal(goals.filter((goal) => goal.tone === 1).length, front);
      goals.forEach((goal, i) => assert.equal(goal.tone, i < front ? 1 : 0));
      const doing = new Set(goals.slice(0, front).map((goal) => goal.name.split(",")[0])),
        others = new Set(goals.slice(front).map((goal) => goal.name.split(",")[0]));
      for (const pose of doing) assert.ok(!others.has(pose), `${name}: "${pose}" is done by both`);
    }
  // They stand together: in each row nobody else is to the left of them, or between them.
  for (const box of BOXES)
    for (const front of [12, 30, 57]) {
      const goals = stand({ name: "hands", front }, box);
      for (const { row, col } of goals.slice(0, front))
        assert.ok(
          goals.slice(front).every((other) => other.row !== row || other.col > col),
          `${front} in ${box}`,
        );
    }
});

test("they stand like people who came by themselves: no two alike in size, in no line, and here closer than there", () => {
  for (const box of [
    [390, 300],
    [1440, 165],
    [1440, 275],
  ]) {
    const goals = stand({ name: "kneel", front: 12, partly: 30 }, box),
      size = 100 * goals[0].k;
    for (const row of new Set(goals.map((goal) => goal.row))) {
      const line = goals.filter((goal) => goal.row === row && !goal.pale && !goal.tone).sort((a, b) => a.x - b.x);
      if (line.length < 9) continue;
      const spread = (list) => Math.max(...list) - Math.min(...list),
        gaps = line.slice(1).map((goal, i) => goal.x - line[i].x);
      assert.ok(spread(line.map(({ y }) => y)) > 0.08 * size, `row ${row} in ${box} is a straight line`);
      assert.ok(spread(gaps) > 0.15 * size, `in row ${row} in ${box} all stand equally far apart`);
      assert.ok(spread(line.map(({ k }) => 100 * k)) > 0.04 * size, `in row ${row} in ${box} all are equally large`);
    }
  }
});

test("whoever counts the hundred finds everybody: no head is hidden behind somebody else, nor behind a bed or a bath", () => {
  for (const [w, h] of [
    [360, 180],
    [390, 200],
    [390, 300],
    [768, 330],
    [1024, 300],
    [1366, 200],
    [1440, 165],
    [1440, 275],
    [1440, 490],
  ])
    for (const { name, question } of worlds)
      for (const joint of ["knee", "hip"])
        for (const [front, partly] of [
          [12, 30],
          [30, 41],
          [88, 0],
        ]) {
          const where = `${question ?? name}, ${joint}, ${front} and ${partly} in ${w} by ${h}`,
            seen = sight(stand({ name, question, joint, front, partly }, [w, h]), people, { x: 0, w }).shares();
          assert.ok(Math.min(...seen.slice(0, front)) >= 0.5, `${where}: one of the counted ones is hidden`);
          const hidden = seen.filter((share) => share < 0.4).length;
          assert.ok(hidden <= 1, `${where}: ${hidden} are hidden`);
        }
});

test("those who do it stand in front, those with more trouble behind them, and those who can't at the back", () => {
  for (const box of [
    [390, 230],
    [1024, 300],
    [1440, 330],
  ])
    for (const [front, partly] of [
      [12, 30],
      [30, 41],
      [35, 44],
    ])
      for (const name of names.filter((one) => one !== "stairs" && one !== "bus")) {
        const goals = stand({ name, front, partly }, box),
          rowOf = (from, to) => goals.slice(from, to).reduce((sum, { row }) => sum + row, 0) / (to - from),
          [first, second, third] = [rowOf(0, front), rowOf(front, front + partly), rowOf(front + partly, 100)];
        assert.ok(first + 0.4 < second && second + 0.4 < third, `${name}, ${front} and ${partly} in ${box}`);
      }
});

test("no flight of stairs and no bus is cut short at the end of a row: they are for five", () => {
  for (const box of [...BOXES, [390, 230], [1366, 230]])
    for (const [name, joint] of [
      ["stairs", "knee"],
      ["stairs", "hip"],
      ["bus", "hip"],
    ]) {
      const goals = stand({ name, joint, front: 72, partly: 27 }, box),
        inRow = goals.reduce((counts, { row }) => counts.with(row, counts[row] + 1), Array(20).fill(0));
      assert.ok(
        inRow.every((count) => count % 5 === 0),
        `${name} in ${box}: ${inRow.filter(Boolean)} beside each other`,
      );
    }
});

test("no row of buses hides the windows of the next one", () => {
  for (const box of [
    [390, 230],
    [1440, 330],
  ]) {
    const goals = stand({ name: "bus", front: 36, partly: 58 }, box).slice(0, 94),
      heights = [...new Set(goals.map(({ y }) => Math.round(y)))].sort((a, b) => a - b),
      ways = heights.slice(1).map((y, i) => y - heights[i]);
    assert.ok(Math.max(...ways) - Math.min(...ways) <= 1, `${ways} in ${box}`);
  }
});

const kinds = (goals) =>
  goals.map(({ tone, pale }) =>
    tone === 1 && pale === 0
      ? "counted"
      : tone === 0 && pale === 1
        ? "partly"
        : tone === 0 && pale === 0
          ? "others"
          : "?",
  );
const groups = (front, partly) => [
  ...Array(front).fill("counted"),
  ...Array(partly).fill("partly"),
  ...Array(100 - front - partly).fill("others"),
];

test("every number of people, and of people with more trouble, up to a hundred together", () => {
  for (let front = 0; front <= 100; front++)
    for (let partly = 0; front + partly <= 100; partly++)
      assert.deepEqual(kinds(stand({ name: "kneel", front, partly })), groups(front, partly));
});

test("three groups stand one behind the other, and each does something else", () => {
  const poses = (goals) => new Set(goals.map((goal) => goal.name.split(",")[0]));
  for (const { name, question } of worlds)
    for (const joint of ["knee", "hip"])
      for (const [front, partly] of [
        [12, 30],
        [30, 41],
        [1, 1],
        [0, 60],
        [57, 43],
      ]) {
        const goals = stand({ name, question, joint, front, partly }),
          about = `${question ?? name}, ${joint}, ${front} and ${partly}`,
          first = goals.slice(0, front),
          some = goals.slice(front, front + partly),
          rest = goals.slice(front + partly);
        assert.deepEqual(kinds(goals), groups(front, partly), about);
        for (const [a, b] of [
          [first, some],
          [first, rest],
          [some, rest],
        ])
          for (const pose of poses(a)) assert.ok(!poses(b).has(pose), `${about}: two groups do "${pose}"`);
        for (const [near, far] of [
          [first, some],
          [some, rest],
        ])
          if (near.length && far.length)
            assert.ok(
              Math.min(...near.map(({ z }) => z)) > Math.max(...far.map(({ z }) => z)),
              `${about}: somebody further back is painted in front`,
            );
      }
});

/** How far each of two pictures' people stand from their place in the other one, in body units. */
const ways = (before, after) => after.map((goal, i) => Math.hypot(goal.x - before[i].x, goal.y - before[i].y) / goal.k);
/** A step aside is no longer than this. */
const STEP = 47;

test("a middle group moves nobody who is counted, and of the others only a few who would be hidden step aside", () => {
  const same = ({ k, name, tone, hold }) => ({ k, name, tone, hold });
  for (const { name, question } of worlds)
    for (const [w, h] of [
      [390, 520],
      [1440, 490],
    ]) {
      const two = stand({ name, question, front: 15 }, [w, h]),
        three = stand({ name, question, front: 15, partly: 30 }, [w, h]),
        way = ways(two, three);
      assert.deepEqual(three.slice(0, 15).map(same), two.slice(0, 15).map(same), name);
      assert.ok(Math.max(...way.slice(0, 15)) < 2, name); // a partner more, and a couple stands half a step elsewhere
      if (name === "stairs") continue; // the last flight begins with one of the middle group, and whoever waits stands on it, too
      assert.deepEqual(three.slice(46).map(same), two.slice(46).map(same), name); // number 45 may stand by the bus stop
      const aside = way.slice(46).filter((far) => far > 0.1);
      assert.ok(aside.length <= 25 && Math.max(0, ...aside) < STEP, `${name}: ${aside.length} step aside, ${aside}`);
    }
});

test("a strip of ground sets off those in the middle from the counted ones", () => {
  for (const box of [
    [390, 520],
    [1440, 490],
  ]) {
    const two = stand({ name: "hands", front: 42 }, box),
      three = stand({ name: "hands", front: 12, partly: 30 }, box);
    const apart = two.slice(12, 42).filter(({ y, k }, i) => y - three[i + 12].y > 9 * k).length;
    assert.ok(apart >= 28, `${apart} of 30 in ${box.join(" by ")}`);
  }
});

test("those in the middle make an effort, but few of them lean on a stick", () => {
  for (const { name, question } of worlds)
    for (const joint of ["knee", "hip"]) {
      const some = stand({ name, question, joint, front: 0, partly: 100 }),
        sticks = some.filter(({ hold }) => hold && [hold[R], hold[L]].includes("stick")).length;
      assert.ok(sticks <= 20, `${name}: ${sticks} sticks`);
      assert.ok(
        some.every(
          ({ hold }) =>
            !hold || ![hold[R], hold[L], hold.before].some((thing) => /trowel|flower|foam|dog|paper/.test(thing ?? "")),
        ),
        `${name}: they have things that belong to the counted ones`,
      );
    }
});

test("from 13 to 30 only seventeen people do something else, and all others keep their place or step aside", () => {
  for (const name of names.filter((one) => !SCENES[one].joined && one !== "stairs" && !SCENES[one].pairs)) {
    const before = stand({ name, front: 13 }),
      after = stand({ name, front: 30 }),
      way = ways(before, after);
    const moved = after.filter((goal, i) => goal.name !== before[i].name || goal.tone !== before[i].tone);
    assert.equal(moved.length, 17, name);
    for (const i of after.keys()) assert.ok(after[i].row === before[i].row && after[i].col === before[i].col);
    const aside = way.filter((far, i) => (i < 13 || i >= 30) && far > 0.1);
    assert.ok(aside.length <= 12 && Math.max(0, ...aside) < STEP, `${name}: ${aside.length} step aside, ${aside}`);
  }
});

test("those who are counted are always painted in front of the others", () => {
  for (const name of names) {
    const goals = stand({ name, front: 30 });
    assert.ok(
      Math.min(...goals.slice(0, 30).map((goal) => goal.z)) > Math.max(...goals.slice(30).map((goal) => goal.z)),
      name,
    );
  }
});

test("while the desks answer, more and more people get their colours, and nobody loses them", () => {
  let before = new Set();
  for (const share of [0, 0.1, 0.4, 0.75, 1]) {
    const known = new Set(stand({ name: "kneel", mode: "ask", share }).flatMap((goal, i) => (goal.tone ? [i] : [])));
    assert.equal(known.size, Math.round(share * 100));
    for (const i of before) assert.ok(known.has(i));
    before = known;
  }
});

test("people like you step forward together, also when there is 1 or 97 of them", () => {
  for (const front of [1, 16, 42, 97]) {
    const goals = stand({ name: "kneel", mode: "among", front });
    assert.equal(goals.filter((goal) => goal.tone === 1).length, front);
    const before = stand({ name: "kneel", mode: "ask" }),
      back = (list) => list.reduce((sum, { y }) => sum + y, 0) / list.length;
    assert.ok(
      back(before.slice(front)) - back(goals.slice(front)) >
        back(before.slice(0, front)) - back(goals.slice(0, front)) + 5,
      `${front}: the group stands apart`,
    );
  }
});

test("nobody chats or waves as a plain figure, and few people lean on a stick", () => {
  for (const seed of [1, 7, 23]) {
    const line = cast(seed);
    assert.ok(line.filter((who) => who.habit === "stick").length <= 5);
    assert.ok(line.every((who) => !["chat", "listen", "wave", "dog"].includes(who.habit)));
  }
  const arriving = arrange({ name: "arrive", mode: "arrive" }, people, order, { x: 0, y: 0, w: 1440, h: 390 }, 7);
  assert.ok(arriving.filter((goal) => goal.name.startsWith("chat")).length >= 6);
  assert.ok(arriving.every((goal) => goal.tone === 1));
});

test("those who don't do it keep their backs straight, and at most five of them have a stick or anything that looks like one", () => {
  const S = new Float64Array(FRAME);
  for (const { name, question } of worlds)
    for (const joint of ["knee", "hip"]) {
      const goals = stand({ name, question, joint, front: 0 });
      goals.forEach((goal, i) => {
        joints(people[i].body, goal.pose, S);
        const ahead = Math.abs(S[HEAD * 3] - S[HIP * 3]);
        assert.ok(
          ahead < 12,
          `${name}, "${goal.name}": the head is ${ahead.toFixed(1)} percent of the height ahead of the hip`,
        );
      });
      // A broom is one too: its brush is behind the people in front, and what is left is a long stick.
      const sticks = goals.filter(
        ({ hold }) => hold && [hold[R], hold[L]].some((thing) => /stick|broom/.test(thing)),
      ).length;
      assert.ok(sticks <= 5, `${name}: ${sticks} sticks`);
    }
});

test("while people arrive they leave a gap free, with everything they hold, and turn towards it", () => {
  for (const [w, h, from, to] of [
    [1440, 346, 456, 984],
    [2560, 600, 900, 1660],
    [1024, 300, 248, 776],
    [641, 300, 60, 580],
    [800, 300, 0, 500],
  ]) {
    const goals = arrange(
        { name: "arrive", mode: "arrive" },
        people,
        order,
        { x: 0, y: 0, w, h, gap: { from, to } },
        7,
      ),
      where = `${from} to ${to} in ${w} by ${h}`;
    assert.ok(
      goals.every(({ x }) => x > -1 && x < w + 1),
      `${where}: somebody is outside`,
    );
    for (const [i, goal] of goals.entries()) {
      const pen = new SvgPen(w, h),
        before = goal.x < (from + to) / 2;
      paintCrowd(pen, [{ ...goal, who: costume(people[i], "arrive") }], sceneOf("arrive"));
      const [left, , right] = pen.bounds,
        over = before ? right - from : to - left;
      assert.ok(over < 6, `${where}: ${goal.name} stands ${over.toFixed(0)} pixels in the gap`);
      if (goal.name.split(",")[0] === people[i].habit)
        assert.equal(goal.name.endsWith(", left"), !before, `${where}: person ${i} looks away`);
    }
  }
});

test("whoever closes a gap stays in their file, however much larger the crowd becomes, and has a short way", () => {
  for (const [w, h, from, to, later] of [
    [1440, 586, 456, 984, [762, 540]],
    [1280, 540, 376, 904, [620, 380]],
    [1024, 530, 248, 776, [640, 420]],
    [2560, 846, 908, 1652, [1160, 760]],
  ]) {
    const place = (h, more) =>
        arrange(
          { name: "arrive", mode: "arrive", ...more },
          people,
          order,
          { x: 0, y: 0, w, h, gap: more ? null : { from, to } },
          7,
        ),
      apart = place(h);
    for (const high of later) {
      const far = Math.max(...place(high, { cols: apart.cols }).map(({ x }, i) => Math.abs(x - apart[i].x)));
      assert.ok(
        far < (to - from) * 0.7,
        `${w} by ${h}, then ${high}: somebody goes ${far.toFixed(0)} pixels to close a gap of ${to - from}`,
      );
    }
  }
});

test("in less room people keep to their rows, unless others would make them much larger", () => {
  const cols = (name, [w, h], files) =>
    arrange({ name, mode: "show", front: 12, partly: 30, cols: files }, people, order, { x: 0, y: 0, w, h }, 7).cols;
  for (const name of Object.keys(SCENES)) {
    const tall = cols(name, [390, 248]);
    for (const low of [181, 126])
      assert.equal(cols(name, [390, low], tall), tall, `${name}: an offer of the guide leaves a phone ${low} pixels`);
  }
  assert.deepEqual(
    [cols("walk", [390, 248]), cols("walk", [390, 181])],
    [17, 20],
    "without that everybody would look for a new place, and be nine percent larger",
  );
  assert.equal(cols("kneel", [390, 700]), 10);
  assert.notEqual(cols("kneel", [844, 200], 10), 10, "a phone that is turned on its side");
});

test("whoever arrives already stands near their later place", () => {
  for (const [w, h] of BOXES) {
    const arriving = arrange({ name: "arrive", mode: "arrive" }, people, order, { x: 0, y: 0, w, h }, 7),
      later = stand({ name: "hands", front: 0 }, [w, h]);
    const far = Math.max(...arriving.map((goal, i) => Math.abs(goal.x - later[i].x) / w));
    assert.ok(far < 0.35, `somebody crosses ${(far * 100).toFixed(0)} percent of ${w} by ${h}`);
  }
});

test("of twelve who kneel few do it alike, a third of them faces left, and of the thirty behind them few are alike, too", () => {
  for (const box of [
    [390, 520],
    [1024, 420],
    [1440, 490],
  ]) {
    const goals = stand({ name: "kneel", front: 12, partly: 30 }, box),
      first = goals.slice(0, 12),
      some = goals.slice(12, 42),
      kinds = (list) => new Set(list.map(({ name }) => name.split(",")[0])).size;
    const left = first.filter(({ name }) => name.endsWith(", left")).length;
    assert.ok(kinds(first) >= 4 && kinds(some) >= 3, `${kinds(first)} and ${kinds(some)} ways in ${box.join(" by ")}`);
    assert.ok(left >= 2 && left <= 5, `${left} of twelve face left in ${box.join(" by ")}`);
    // Of those who do it in the same way no two hold their heads alike.
    assert.equal(new Set(first.map(({ name, pose }) => `${name} ${pose.join()}`)).size, 12);
  }
});

test("whoever plays a wish in the crowd stays in their place, and leaves the gap for the question free", () => {
  for (const [w, h] of [
    [390, 420],
    [1440, 490],
  ]) {
    const gap = w > 1000 ? { from: 470, to: 970 } : null,
      box = { x: 0, y: 0, w, h, gap },
      goals = arrange({ name: "arrive", mode: "arrive" }, people, order, box, 7),
      S = new Float64Array(FRAME);
    for (const scene of names) {
      const plays = goals
        .flatMap((goal) => [0, 1, 2].map((nth) => [goal, playing(goal, scene, nth, w / 2, box)]))
        .filter(([, play]) => play);
      assert.ok(plays.length > 100, `${scene} in ${w} by ${h}`);
      for (const [goal, play] of plays) {
        assert.deepEqual([play.x, play.y, play.k, play.tone], [goal.x, goal.y, goal.k, goal.tone]);
        joints(people[0].body, play.pose, S);
        const xs = Array.from({ length: FRAME / 3 }, (_, i) => play.x + S[i * 3] * play.k);
        if (gap)
          assert.ok(
            Math.max(...xs) < gap.from || Math.min(...xs) > gap.to,
            `${scene}, "${play.name}", stands in the gap`,
          );
      }
    }
  }
});

test("of the hundred who arrive nobody is hidden, and nobody hides behind those who play a wish either", () => {
  // As the first page has them on a phone, a tablet and computers. The feet of the front row are out of sight.
  for (const [w, h, floor, gap] of [
    [390, 125, 100],
    [360, 118, 94],
    [768, 151, 121],
    [1024, 294, 226, [180, 844]],
    [1366, 329, 253, [351, 1015]],
    [1440, 481, 370, [456, 984]],
    [1920, 508, 391, [682, 1238]],
    [2560, 695, 535, [908, 1652]],
  ]) {
    const box = { x: 0, y: 0, w, h, floor, gap: gap && { from: gap[0], to: gap[1] } },
      goals = arrange({ name: "arrive", mode: "arrive" }, people, order, box, 7);
    const shares = sight(goals, people, box).shares();
    assert.ok(Math.min(...shares) > 1 / 3, `${w} by ${h}: of a head there is ${Math.min(...shares)} in sight`);
    for (const scene of names) {
      const { step } = sight(goals, people, box),
        after = [...goals],
        players = [];
      goals.forEach((goal, i) => {
        const play =
            goal.row < 2 && !goal.hold && players.length < 4 && playing(goal, scene, players.length, w / 2, box),
          aside = play && step(i, play);
        if (!aside) return;
        players.push(i);
        after[i] = play;
        for (const [j, there] of aside) after[j] = there;
      });
      assert.ok(players.length >= 2, `${scene} in ${w} by ${h}: ${players.length} play`);
      sight(after, people, box)
        .shares()
        .forEach((share, i) =>
          assert.ok(
            share >= Math.min(shares[i], 0.5),
            `${scene} in ${w} by ${h}: of ${i} there is ${share} in sight, and there was ${shares[i]}`,
          ),
        );
      if (gap)
        for (const { x } of after)
          assert.ok(x < gap[0] || x > gap[1], `${scene} in ${w} by ${h}: somebody steps into the gap`);
    }
  }
});
