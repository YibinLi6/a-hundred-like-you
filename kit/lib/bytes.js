// Small conversions between text, numbers and bytes. Everything in lib/ runs in browsers and in Node.

import { PlainError } from "./plain-error.js";

const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });

export const toBytes = (text) => encoder.encode(text);
export const toHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

export function toText(bytes) {
  try {
    return decoder.decode(bytes);
  } catch {
    throw new PlainError("The file is no text in UTF-8. It may be damaged, or not the file you meant.");
  }
}

/** SHA-256 of a file's bytes as 64 hex digits, the same as `sha256sum` prints. */
export async function sha256(bytes) {
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
}

/** JSON the way people like to read it, and the way the kit writes its files. */
export const jsonText = (value) => `${JSON.stringify(value, null, 1)}\n`;

/**
 * JSON without spaces. The keys stay in the order they were written, only whole numbers come first,
 * from small to large. Signatures and the catalogue hash are taken over this form, so a file may be
 * indented or get other line endings without breaking them.
 */
export const compactJson = (value) => toBytes(JSON.stringify(value));

export function toBase64Url(bytes) {
  const base64 = btoa(String.fromCharCode(...bytes));
  return base64.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

export function fromBase64Url(text) {
  const binary = atob(text.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

/** The tables in a bundle, one after the other, still as bytes. */
export function partsOf(bundle, desks, cells) {
  const length = cells * 2;
  if (bundle.length !== desks * length) throw new PlainError("the bundle has the wrong length.");
  return Array.from({ length: desks }, (_, i) => bundle.subarray(i * length, (i + 1) * length));
}

/** A table as a file: two bytes for each number, low byte first on every machine. */
export function toTableFile(numbers) {
  const view = new DataView(new ArrayBuffer(numbers.length * 2));
  numbers.forEach((number, i) => view.setUint16(i * 2, number, true));
  return new Uint8Array(view.buffer);
}

export function fromTableFile(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Uint16Array.from({ length: bytes.byteLength >> 1 }, (_, i) => view.getUint16(i * 2, true));
}
