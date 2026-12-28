// Reading and writing files, with messages that say which file is meant.

import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { jsonText, toBytes } from "../lib/bytes.js";
import { PlainError } from "../lib/plain-error.js";
import { checkRoster, parseFile } from "../lib/region.js";

export async function readBytes(file, what) {
  try {
    return new Uint8Array(await readFile(file));
  } catch (error) {
    if (error.code === "ENOENT") throw new PlainError(`${what} is not there: ${file}`);
    throw new PlainError(`${what} can't be read (${error.code}): ${file}`);
  }
}

export async function readText(file, what) {
  const bytes = await readBytes(file, what);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new PlainError(`${what} is not in UTF-8. Save it again as "CSV UTF-8" or plain UTF-8 text: ${file}`);
  }
}

export const readKitFile = async (file, what) => parseFile(await readText(file, what), what);

/** The region's list of desks, checked before anybody relies on it. */
export async function readRoster(file) {
  const roster = await readKitFile(file, "The roster");
  await checkRoster(roster);
  return roster;
}

/** A JSON file. The hashes in the kit are taken over exactly these bytes. */
export const jsonBytes = (value) => toBytes(jsonText(value));

/** Whether a file lies somewhere inside a folder. */
export function isInside(folder, file) {
  const way = path.relative(folder, file);
  return !way.startsWith("..") && !path.isAbsolute(way);
}

/** A folder that gets published must not hold anybody's private keys, however they got there. A copy counts, too. */
export async function refusePrivateFiles(folder) {
  const files = await readdir(folder, { recursive: true });
  const found = files.filter((file) => file.includes(".private.json"));
  if (found.length === 0) return;
  throw new PlainError(
    `${path.join(folder, found[0])} looks like a private key file. Whoever gets it can uncover that desk's tables. Take it out of the folder. If the folder was online already, the desk needs new keys.`,
  );
}

/**
 * Writes a file in one go, so that a crash never leaves half of it behind. With `flush` it waits
 * until the content is on the disk, so that not even a power cut can lose it. Under Node's
 * permission model a program must not wait for the disk, so there it goes on without.
 */
export async function writeWhole(file, bytes, { flush = false, ...options } = {}) {
  const draft = `${file}.${process.pid}.new`;
  try {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(draft, bytes, { ...options, flush: flush && !process.permission });
    await rename(draft, file);
  } catch (error) {
    await rm(draft, { force: true }).catch(() => {}); // it may hold private keys
    throw notWritten(file, error);
  }
}

/** Does something that no two runs may do at the same time. The file `lock` is there while one of them does it. */
export async function alone(lock, work) {
  try {
    await writeFile(lock, "", { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw notWritten(lock, error);
    throw new PlainError(
      `Another "publish" with this key file is running right now. Wait until it has ended, then try again. If there is none, one was cut off earlier. Then delete ${lock} and try again.`,
    );
  }
  try {
    return await work();
  } finally {
    await rm(lock, { force: true });
  }
}

function notWritten(file, error) {
  if (!error.syscall) return error; // not the disk's fault but ours
  return new PlainError(
    `${file} can't be written (${error.code}). Another program may be using it, or it may be protected against changes.`,
  );
}
