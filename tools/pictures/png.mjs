// Writes a PNG file. Browsers prepare every line of a picture as if it were a photograph. Ours are flat
// colours, and without that they come out at about half the size, with every pixel the same.

import { crc32, deflateSync } from "node:zlib";

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function part(name, data) {
  const named = Buffer.concat([Buffer.from(name, "latin1"), data]),
    head = Buffer.alloc(4),
    tail = Buffer.alloc(4);
  head.writeUInt32BE(data.length);
  tail.writeUInt32BE(crc32(named));
  return Buffer.concat([head, named, tail]);
}

/** :param pixels: red, green, blue and opacity of each, as a canvas gives them. Nothing may shine through. */
export function png(width, height, pixels) {
  const line = 1 + width * 3,
    lines = Buffer.alloc(line * height),
    header = Buffer.alloc(13);
  for (let i = 0; i < width * height; i++)
    pixels.copy(lines, Math.floor(i / width) * line + 1 + (i % width) * 3, i * 4, i * 4 + 3);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2], 8); // 8 bits for each of three colours
  return Buffer.concat([
    SIGNATURE,
    part("IHDR", header),
    part("IDAT", deflateSync(lines, { level: 9 })),
    part("IEND", Buffer.alloc(0)),
  ]);
}
