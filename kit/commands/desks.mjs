import { fingerprint } from "../lib/keys.js";

/** The desks of a region for a terminal, a line for each: its code, the fingerprint of its keys and its name. */
export function deskLines(desks) {
  const width = Math.max(...desks.map(({ code }) => code.length));
  return Promise.all(
    desks.map(async (desk) => `  ${desk.code.padEnd(width)}  ${await fingerprint(desk)}  ${desk.name}`),
  );
}
