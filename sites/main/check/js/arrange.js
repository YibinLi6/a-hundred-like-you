// Where everything stands in the first experiment: the field of squares above, the desks below.
// All sizes are CSS pixels.

import { isNarrow, snapTo, squares } from "./squares.js";

/** One desk as drawn at 1440 x 900: the room it gets, its board, and how high it all is. */
const DESK = { room: 109, board: [90, 54], person: 1.22, height: 212 };

/** On a phone the squares have this height, and the people get this much room. The page scrolls. */
const PHONE = { square: 17, people: 230 };

/**
 * :param width, height: the room there is. On a phone the height follows from the width.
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
  const people = standInLines(desks, width, narrow ? PHONE.people * unit : room * 0.44, unit);
  const free = room - people.height - between - strip * cells.decks;
  const pitchY = narrow
    ? PHONE.square * unit
    : Math.max(22 * unit, Math.min(free / cells.rows, (width / cells.columns) * 1.05));
  const height = narrow ? strip * cells.decks + pitchY * cells.rows + between + people.height : room;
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
    ...squares({ cells, width, pitchY, strip, unit, dpr }),
    board: { square, w: square.w * cells.columns, h: square.h * cells.rows },
    /** The ground stays at the lower edge, whatever room is left. */
    desks: people.places.map(({ x, y }) => ({
      x: snap(x),
      y: snap(height - people.height + y),
      scale: DESK.person * people.size,
    })),
    room: { w: people.room, h: people.line },
  };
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
