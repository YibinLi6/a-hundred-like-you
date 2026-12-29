// Where everything stands in the first experiment: the field of squares above and the desks below, on a phone the other way round.
// All sizes are CSS pixels.

import { isNarrow, snapTo, squares } from "./squares.js";
import { standOf } from "./stands.js";

/**
 * One desk as drawn at 1440 x 900: the room it gets, its board, and how high it all is with what is kept free below the feet.
 * Some stand a little nearer than others. Where there are several lines, one is so far before the next that a table held up in
 * front covers no table behind it, but only legs.
 */
const DESK = { room: 109, board: [90, 54], person: 1.22, height: 212, foot: 14, near: 9, behind: 173 };

/** A table and the least gap beside it, against its width. One that leans is a little wider. */
const APART = 1.07;

/**
 * On a phone the people stand above the squares, so that the words and buttons at its lower edge never hide one of them. All of
 * it is in sight there if squares this low leave the people enough room. If not, the page scrolls.
 */
const PHONE = { square: { least: 13.5, most: 17 }, people: { least: 146, most: 230 } };

/**
 * :param width, height: the room there is. On a phone the height is what can be seen at once, and the picture may be higher
 * :param unit: 1 at the normal text size, more on larger screens
 * :param cells: how the table is laid out, a Cells
 * :param headroom: how high the words over the blocks are
 * :param desks: how many desks there are
 * :param dpr: pixels of the screen for one CSS pixel
 */
export function arrange({ width, height: room, unit, cells, headroom, desks, dpr }) {
  const snap = snapTo(dpr);
  const narrow = isNarrow(width, unit);
  const strip = Math.max((narrow ? 40 : 32) * unit, headroom);
  const between = (narrow ? 14 : 20) * unit;
  const words = strip * cells.decks;
  const phone = narrow && onPhone((room - between - words) / unit, cells.rows);
  const most = narrow ? phone.people * unit : room * 0.44;
  const people = standInLines(desks, { width, most, unit, cells, dpr });
  const pitchY = narrow
    ? phone.square * unit
    : Math.max(
        22 * unit,
        Math.min((room - people.height - between - words) / cells.rows, (width / cells.columns) * 1.05),
      );
  const height = narrow ? people.height + between + words + pitchY * cells.rows : room;
  const lift = narrow ? people.height + between : 0;
  return {
    width,
    height,
    dpr,
    cells,
    strip,
    lift,
    ...squares({ cells, width, pitchY, strip, lift, unit, dpr }),
    board: people.board,
    /** On a wide screen the ground stays at the lower edge, whatever room is left. */
    desks: people.places.map(({ x, y, room: own }) => ({
      x: snap(x),
      y: snap((narrow ? 0 : height - people.height) + y),
      scale: DESK.person * people.size,
      room: { w: own, h: people.line },
    })),
    hasFloor: narrow,
  };
}

/** How high a square is, and how much room the people have, on a phone with so much height for both. */
function onPhone(free, rows) {
  const within = ({ least, most }, value) => Math.min(most, Math.max(least, value)),
    fits = free - PHONE.people.least >= PHONE.square.least * rows;
  const square = fits ? within(PHONE.square, (free - PHONE.people.least) / rows) : PHONE.square.most;
  return { square, people: within(PHONE.people, free - square * rows) };
}

/** Puts the desks in as many lines as make them largest. */
function standInLines(count, { width, most, unit, cells, dpr }) {
  const tries = Array.from({ length: Math.min(8, count) }, (_, i) => {
    const lines = i + 1;
    const perLine = Math.ceil(count / lines);
    const steps = perLine + (lines > 1 ? 0.5 : 0); // every other line stands half a step further to the right
    const high = DESK.height + i * DESK.behind;
    return { lines, perLine, step: width / steps, high, size: Math.min(unit, width / steps / DESK.room, most / high) };
  });
  const { lines, perLine, step, high, size } = tries.reduce((best, next) =>
    next.size > best.size * 1.001 ? next : best,
  );
  const board = boardOf(size, step, cells, dpr);
  const places = Array.from({ length: lines }, (_, line) => {
    const first = line * perLine,
      inLine = Math.min(perLine, count - first),
      // A last line with fewer people stands in the middle.
      left = ((perLine - inLine) / 2 + (line % 2) / 2) * step,
      y = (DESK.height - DESK.foot + line * DESK.behind) * size;
    return spread(first, inLine, { width: inLine * step, board: board.w, isAlone: lines === 1 }).map(
      ({ near, ...place }) => ({ ...place, x: left + place.x, y: y + (lines === 1 ? near * DESK.near * size : 0) }),
    );
  }).flat();
  return { places, size, board, line: DESK.height * size, height: high * size };
}

/** The table that somebody holds. Its squares are whole pixels of the screen, and it is never wider than its place. */
function boardOf(size, step, { columns, rows }, dpr) {
  const [wide, high] = DESK.board.map((side) => side * size * dpr),
    w = Math.max(1, Math.min(Math.round(wide / columns), Math.floor((step * dpr) / APART / columns))) / dpr,
    h = Math.max(1, Math.min(Math.round(high / rows), Math.floor((high * 1.1) / rows))) / dpr;
  return { square: { w, h }, w: w * columns, h: h * rows };
}

/**
 * Spreads the people of one line over its width, here closer than there. No table reaches over the next one. Where a line
 * stands before another one it is more even, so that everybody behind is seen between two of those in front.
 *
 * :return: for each { x, room, near }: the middle, how wide the place is that belongs to them alone, and how near they stand
 */
function spread(first, count, { width, board, isAlone }) {
  const stands = Array.from({ length: count }, (_, i) => standOf(first + i)),
    least = board * APART,
    shares = stands.map(({ space }) => (isAlone ? space : 0.6 + 0.4 * space)),
    free = (width - count * least) / shares.reduce((sum, share) => sum + share, 0);
  let x = (shares.at(-1) * free) / 2; // what the last one would leave before the next is at both ends of the line
  return stands.map(({ near }, i) => {
    const before = shares.at(i - 1) * free,
      after = shares[i] * free,
      middle = x + least / 2;
    x += least + after;
    return { x: middle, room: least + Math.min(before, after), near };
  });
}
