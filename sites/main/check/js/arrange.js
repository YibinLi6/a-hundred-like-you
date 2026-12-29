// Where everything stands in the first experiment: the field of squares above, the desks below.
// All sizes are CSS pixels.

import { isNarrow, snapTo, squares } from "./squares.js";

/** One desk as drawn at 1440 x 900: the room it gets, its board, and how high it all is. */
const DESK = { room: 109, board: [90, 54], person: 1.22, height: 212 };

/**
 * On a phone the people stand above the squares, so that the words and buttons at its lower edge never hide one of them. All of
 * it is in sight there if squares this low leave the people enough room. If not, the page scrolls.
 */
const PHONE = { square: { least: 13.75, most: 17 }, people: { least: 150, most: 230 } };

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
  const people = standInLines(desks, width, narrow ? phone.people * unit : room * 0.44, unit);
  const pitchY = narrow
    ? phone.square * unit
    : Math.max(
        22 * unit,
        Math.min((room - people.height - between - words) / cells.rows, (width / cells.columns) * 1.05),
      );
  const height = narrow ? people.height + between + words + pitchY * cells.rows : room;
  const lift = narrow ? people.height + between : 0;
  const square = {
    w: Math.max(1, Math.round((DESK.board[0] * people.size * dpr) / cells.columns)) / dpr,
    h: Math.max(1, Math.round((DESK.board[1] * people.size * dpr) / cells.rows)) / dpr,
  };
  return {
    width,
    height,
    dpr,
    cells,
    strip,
    lift,
    ...squares({ cells, width, pitchY, strip, lift, unit, dpr }),
    board: { square, w: square.w * cells.columns, h: square.h * cells.rows },
    /** On a wide screen the ground stays at the lower edge, whatever room is left. */
    desks: people.places.map(({ x, y }) => ({
      x: snap(x),
      y: snap((narrow ? 0 : height - people.height) + y),
      scale: DESK.person * people.size,
    })),
    room: { w: people.room, h: people.line },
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
function standInLines(count, width, most, unit) {
  const tries = Array.from({ length: Math.min(8, count) }, (_, i) => {
    const lines = i + 1;
    const perLine = Math.ceil(count / lines);
    return { lines, perLine, size: Math.min(unit, width / perLine / DESK.room, most / (lines * DESK.height)) };
  });
  const { lines, perLine, size } = tries.reduce((best, next) => (next.size > best.size * 1.001 ? next : best));
  const line = DESK.height * size;
  const room = width / perLine;
  const places = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perLine);
    const inRow = row === lines - 1 ? count - row * perLine : perLine;
    // A last line with fewer people stands in the middle.
    const x = ((i % perLine) + 0.5) * room + ((perLine - inRow) * room) / 2;
    return { x, y: (row + 1) * line - 14 * size };
  });
  return { places, size, line, room, height: line * lines };
}
