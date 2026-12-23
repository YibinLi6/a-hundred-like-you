// Small conversions between text, numbers and bytes. Everything in lib/ runs in browsers and in Node.

const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });

export const toBytes = (text) => encoder.encode(text);
export const toText = (bytes) => decoder.decode(bytes);
export const toHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

/** SHA-256 of a file's bytes as 64 hex digits, the same as `sha256sum` prints. */
export async function sha256(bytes) {
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
}

/**
 * JSON without spaces, keys in the order they were written. Signatures and the catalogue hash are
 * taken over this form, so a file may be indented or get other line endings without breaking them.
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
