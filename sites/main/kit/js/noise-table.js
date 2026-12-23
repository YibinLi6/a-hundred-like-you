// A picture of a table that nobody can read, for people to hold. It is only drawn: it stands for one and
// holds nothing.

import { cellIn, colourOf, tableBox } from "./cells.js";
import { OUTSIDE } from "./colours.js";

/** :param seed: the same number always gives the same picture */
export function drawNoise(pen, rect, { columns, rows, seed }) {
  const box = tableBox(rect, columns * rows, columns);
  pen.fillStyle = OUTSIDE.ground;
  pen.fillRect(box.x - 2, box.y - 2, box.width + 4, box.height + 4);
  let state = 7_919 * seed;
  for (let cell = 0; cell < columns * rows; cell += 1) {
    const { x, y, size } = cellIn(box, cell);
    state = (Math.imul(state, 1_103_515_245) + 12_345) >>> 0;
    pen.fillStyle = colourOf(state >>> 16);
    pen.fillRect(x, y, size, size);
  }
}
