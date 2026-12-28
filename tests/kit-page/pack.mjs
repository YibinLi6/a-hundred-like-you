// Packs the kit into one ZIP file, so that people can take it home from the page. The same kit always
// gives the same bytes.

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateRawSync } from "node:zlib";

const KIT = fileURLToPath(new URL("../../kit/", import.meta.url));
const FOLDER = "outcome-desk-kit";
const NEW_YEAR_1980 = 0x21; // the first day a ZIP file can hold. Real dates would make every ZIP different.
const DEFLATED = 8,
  UTF8_NAMES = 0x800,
  VERSION = 20;

/** The kit's files as { name, bytes }, without what people made while trying it. */
export function kitFiles() {
  return readdirSync(KIT, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(KIT, path.join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .filter((name) => !name.startsWith("try/") && !name.includes(".private.json"))
    .sort()
    .map((name) => ({ name, bytes: readFileSync(path.join(KIT, name)) }));
}

export function pack(files = kitFiles()) {
  const parts = [],
    list = [];
  let offset = 0;
  for (const { name, bytes } of files) {
    const packed = deflateRawSync(bytes, { level: 9 }),
      title = Buffer.from(`${FOLDER}/${name}`);
    const about = Buffer.alloc(26);
    [VERSION, UTF8_NAMES, DEFLATED, 0, NEW_YEAR_1980].forEach((value, i) => about.writeUInt16LE(value, i * 2));
    [crc32(bytes), packed.length, bytes.length].forEach((value, i) => about.writeUInt32LE(value, 10 + i * 4));
    about.writeUInt16LE(title.length, 22);
    parts.push(Buffer.from("PK\x03\x04", "latin1"), about, title, packed);
    const place = Buffer.alloc(14);
    place.writeUInt32LE(offset, 10);
    list.push(Buffer.from("PK\x01\x02", "latin1"), Buffer.from([VERSION, 0]), about, place, title);
    offset += 4 + about.length + title.length + packed.length;
  }
  const index = Buffer.concat(list),
    end = Buffer.alloc(18);
  end.writeUInt16LE(files.length, 4);
  end.writeUInt16LE(files.length, 6);
  end.writeUInt32LE(index.length, 8);
  end.writeUInt32LE(offset, 12);
  return Buffer.concat([...parts, index, Buffer.from("PK\x05\x06", "latin1"), end]);
}
