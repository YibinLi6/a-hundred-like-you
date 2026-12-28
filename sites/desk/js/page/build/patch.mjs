// A hidden table as a tiny picture: one dot for each published number. As a bitmap of eight colours
// it is 300 bytes, so a page can show the tables of fifty desks before any script runs.

import { STEPS, stepOf } from "./cloth.mjs";

/** The address of the picture, which holds the picture itself. The page makes the dots as large as it likes. */
export function patch(numbers, columns) {
  const rows = Math.ceil(numbers.length / columns),
    line = Math.ceil(columns / 8) * 4; // two dots in a byte, four bytes at a time
  const colours = STEPS.length * 4,
    start = 54 + colours;
  const file = Buffer.alloc(start + line * rows);
  file.write("BM");
  file.writeUInt32LE(file.length, 2);
  file.writeUInt32LE(start, 10);
  file.writeUInt32LE(40, 14);
  file.writeInt32LE(columns, 18);
  file.writeInt32LE(-rows, 22); // the first line on top
  file.writeUInt16LE(1, 26);
  file.writeUInt16LE(4, 28);
  file.writeUInt32LE(line * rows, 34);
  file.writeUInt32LE(STEPS.length, 46);
  STEPS.forEach((colour, i) => file.writeUInt32LE(Number.parseInt(colour.slice(1), 16), 54 + i * 4));
  numbers.forEach((number, i) => {
    const column = i % columns,
      at = start + Math.floor(i / columns) * line + (column >> 1);
    file[at] |= stepOf(number) << (column % 2 === 0 ? 4 : 0);
  });
  return `data:image/bmp;base64,${file.toString("base64")}`;
}
