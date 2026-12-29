// The people with their tables in experiment 1: each stands a little differently, and nobody covers the table of another one.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const [{ arrange }, { Holder }, { STANDS, standOf }] = await Promise.all(
  ["arrange", "holder", "stands"].map((name) => load(`sites/main/check/js/${name}.js`)),
);
const { hundred } = await load("shared/crowd/people.js");
const PEOPLE = hundred(3),
  COLOURS = { ground: "#000", quiet: "#111", ink: "#fff", wear: ["#f00"], accent: "#ff0", dark: "#000" };
/** So many desks do our regions have, and one of them more than any other. */
const COUNTS = [12, 18, 26, 27, 28, 31, 36, 52];
/** The room for the picture, in some of our windows. */
const ROOMS = [
  [1312, 544],
  [1244, 330],
  [932, 260],
  [350, 480],
  [320, 300],
];

/** A canvas that draws nothing. */
const pen = new Proxy(
  {},
  { get: (_, name) => (name === "getTransform" ? () => ({ a: 1, d: 1, e: 0, f: 0 }) : () => {}), set: () => true },
);

/** The four corners of the table that somebody holds, for `up` 0 in front of them and 1 over the head. */
function table({ desks, board }, desk, up) {
  const stand = standOf(desk),
    { left, top } = new Holder(PEOPLE[(desk + 20) % 100], COLOURS, stand).draw(pen, desks[desk], up, {
      width: board.w,
      height: board.h,
      paint: () => {},
    }),
    [x, y, turn] = [left + board.w / 2, top + board.h / 2, (stand.tilt * Math.PI) / 180];
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([right, down]) => {
    const [a, b] = [(right * board.w) / 2, (down * board.h) / 2];
    return [x + a * Math.cos(turn) - b * Math.sin(turn), y + a * Math.sin(turn) + b * Math.cos(turn)];
  });
}

/** Whether two of them lie over each other: no line along an edge has one on each side. */
function touch(one, other) {
  return [one, other].every((corners) =>
    corners.slice(0, 2).every(([x, y], i) => {
      const [toX, toY] = corners[i + 1],
        along = (all) => all.map(([a, b]) => a * (toX - x) + b * (toY - y)),
        [a, b] = [along(one), along(other)];
      return Math.max(...a) > Math.min(...b) && Math.max(...b) > Math.min(...a);
    }),
  );
}

const arranged = (desks, [width, height], dpr = 2) => {
  const narrow = width < 660,
    cells = {
      columns: narrow ? 15 : 30,
      rows: narrow ? 18 : 9,
      groups: 9,
      decks: narrow ? 2 : 1,
      heads: [],
      layout: { size: 270 },
      place: (cell) => ({ column: cell % (narrow ? 15 : 30), row: Math.floor(cell / (narrow ? 15 : 30)) }),
    };
  return arrange({ width, height, unit: 1, cells, headroom: 32, desks, dpr });
};

test("no table covers another one or leaves the picture, whoever holds theirs up", () => {
  for (const count of COUNTS)
    for (const [room, dpr] of [...ROOMS.map((room) => [room, 2]), ...ROOMS.slice(0, 3).map((room) => [room, 1])]) {
      const at = arranged(count, room, dpr),
        where = (...desks) => `${desks.join(" and ")} of ${count} in ${room.join(" by ")}, ${dpr}`;
      const tables = at.desks.map((_, desk) => [table(at, desk, 0), table(at, desk, 1)]);
      tables.forEach((own, desk) => {
        for (const [x, y] of own.flat())
          assert.ok(x >= 0 && x <= at.width && y >= 0 && y <= at.height, `${where(desk)}: ${x}, ${y}`);
        for (let other = desk + 1; other < count; other += 1)
          for (const one of own) for (const two of tables[other]) assert.ok(!touch(one, two), where(desk, other));
      });
    }
});

test("they do not stand like a parade: gaps, heads and tables differ, and somebody turns to a neighbour", () => {
  const { desks, board } = arranged(12, ROOMS[0]),
    gaps = desks.slice(1).map(({ x }, i) => (x - desks[i].x - board.w) / board.w);
  assert.ok(Math.max(...gaps) > 3 * Math.min(...gaps), `${gaps}`);
  for (let i = 1; i < STANDS.length; i += 1)
    for (const key of ["turn", "hold", "tilt"]) assert.notEqual(STANDS[i][key], STANDS[i - 1][key]);
  assert.ok(STANDS.some(({ turn, space }, i) => space < 0.5 && turn > 20 && STANDS[i + 1]?.turn < -20));
  for (const { tilt } of STANDS) assert.ok(Math.abs(tilt) <= 3, "a table that leans more is hard to read");
});

test("on a phone each line stands on its ground, and half a step beside the one behind it", () => {
  const { desks, hasFloor } = arranged(12, ROOMS[3]),
    lines = [desks.slice(0, 6), desks.slice(6)];
  assert.ok(hasFloor);
  for (const line of lines) assert.equal(new Set(line.map(({ y }) => y)).size, 1);
  assert.ok(lines[0].every(({ x }, i) => lines[1][i].x > x && (i === 5 || lines[1][i].x < lines[0][i + 1].x)));
});
