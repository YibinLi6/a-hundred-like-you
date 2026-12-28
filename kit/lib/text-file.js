// From the bytes of a file to its text. People have all kinds of files, so each kind that is not a CSV
// gets one sentence that says what it is and what to do. The page and "publish" read a file with this
// same code. Otherwise a file could work in one place and not in the other.

import { PlainError } from "./plain-error.js";

const SAVE_AS_CSV = 'choose "Save as", then CSV, and use that file';

/** What a file begins with, one sign for each byte, and what to say about it. */
const KINDS = [
  ["%PDF", "This is a PDF. It shows a table but does not hold one. Ask for the same data as a CSV."],
  ["\x89PNG", "This is a picture, not a CSV. Ask for the table itself as a CSV."],
  ["\xff\xd8\xff", "This is a picture, not a CSV. Ask for the table itself as a CSV."],
  ["GIF8", "This is a picture, not a CSV. Ask for the table itself as a CSV."],
  ["\xd0\xcf\x11\xe0", `This is an old Excel or Word file, not a CSV. Open it, ${SAVE_AS_CSV}.`],
  ["$FL", `This is an SPSS file, not a CSV. Open it in SPSS, ${SAVE_AS_CSV}.`],
  ["\x1f\x8b", "This file is packed. Unpack it, and use the CSV that is inside."],
  [
    "{\\rtf",
    `This is a text document, not a CSV. If it holds a table, copy the table into a spreadsheet, ${SAVE_AS_CSV}.`,
  ],
];

/** Excel, Word and LibreOffice files are ZIP files with telling names inside. */
const PACKED = [
  ["xl/", `This is an Excel workbook, not a CSV. Open it in Excel, ${SAVE_AS_CSV}.`],
  ["opendocument.spreadsheet", `This is a LibreOffice spreadsheet, not a CSV. Open it, ${SAVE_AS_CSV}.`],
  [
    "word/",
    `This is a Word document, not a CSV. If it holds a table, copy the table into a spreadsheet, ${SAVE_AS_CSV}.`,
  ],
  ["", "This file is packed. Unpack it, and use the CSV that is inside."],
];

const startsWith = (bytes, signs) => [...signs].every((sign, i) => bytes[i] === sign.charCodeAt(0));

/** The first and the last part of a packed file, where the names of the files inside can be read. */
const edges = (bytes) =>
  [bytes.subarray(0, 40_000), bytes.subarray(-40_000)].map((part) => new TextDecoder("latin1").decode(part)).join("");

/**
 * Reads the text of a file.
 *
 * :param bytes: the whole file, as a Uint8Array
 * :return: { text, isWindows }. A file with Windows letters says nowhere that it has them. So if
 *   `isWindows` is true, that is a guess, and somebody should look at letters such as é and ö
 */
export function textOf(bytes) {
  if (bytes.length === 0) throw new PlainError("The CSV is empty.");
  if (startsWith(bytes, "PK\x03\x04")) {
    const names = edges(bytes);
    throw new PlainError(PACKED.find(([name]) => names.includes(name))[1]);
  }
  const kind = KINDS.find(([start]) => startsWith(bytes, start));
  if (kind) throw new PlainError(kind[1]);

  const { text, isWindows } = decode(bytes);
  if (text.trim() === "") throw new PlainError("The CSV is empty.");
  // A few control characters happen in old exports. Many of them mean that this never was text.
  const strange = text.slice(0, 40_000).match(/[\x00-\x08\x0e-\x1f]/g)?.length ?? 0;
  if (strange > 20)
    throw new PlainError("This file does not hold text, so it is not a CSV. Ask for the same data as a CSV.");
  refuseOtherText(text);
  return { text, isWindows };
}

/** Excel saves a CSV in Windows letters unless somebody chooses "CSV UTF-8". */
function decode(bytes) {
  const wide = wideText(bytes);
  if (wide) return { text: new TextDecoder(wide).decode(bytes), isWindows: false };
  try {
    return { text: new TextDecoder("utf-8", { fatal: true }).decode(bytes), isWindows: false };
  } catch {
    return { text: new TextDecoder("windows-1252").decode(bytes), isWindows: true };
  }
}

/** UTF-16, which Excel calls "Unicode text": two bytes for each letter, one of them mostly zero. */
function wideText(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return "utf-16le";
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return "utf-16be";
  const start = bytes.subarray(0, 2000),
    zeros = [0, 0];
  start.forEach((byte, i) => {
    if (byte === 0) zeros[i % 2] += 1;
  });
  const many = start.length / 5;
  if (zeros[1] > many && zeros[0] < many / 10) return "utf-16le";
  if (zeros[0] > many && zeros[1] < many / 10) return "utf-16be";
  return null;
}

/** Files that are text, but not a table with separators. */
function refuseOtherText(text) {
  const start = text.slice(0, 2000).trimStart();
  if (/^<(!doctype html|html|table|meta|head|body)/i.test(start)) {
    throw new PlainError(
      `This is a web page, not a CSV, even if its name says something else. Open it in Excel, ${SAVE_AS_CSV}.`,
    );
  }
  if (/^<\?xml/i.test(start)) throw new PlainError("This is an XML file, not a CSV. Ask for the same data as a CSV.");
  if (/^[[{]/.test(start)) {
    try {
      JSON.parse(text);
    } catch {
      return; // a CSV may begin with a bracket
    }
    throw new PlainError("This is a JSON file, not a CSV. Ask for the same data as a CSV.");
  }
}
