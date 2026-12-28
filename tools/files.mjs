// Small helpers for the tools: hashes, JSON, and folders that are brought up to date.

import { createHash } from "node:crypto";
import { existsSync, realpathSync } from "node:fs";
import { access, copyFile, mkdir, readdir, readFile, rename, rm, stat, utimes, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { inParallel } from "../kit/lib/parallel.js";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const inRoot = (...parts) => path.join(ROOT, ...parts);

/**
 * Whether somebody started this very file, and not another one that uses it. Links are followed on
 * both sides, because the same file can have two names: on a Mac, /tmp is a link.
 *
 * :param module: the file's own import.meta
 */
export function isStarted({ filename }) {
  const started = process.argv[1];
  return Boolean(started) && existsSync(started) && realpathSync.native(started) === realpathSync.native(filename);
}

export const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
export const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));
export const exists = (file) =>
  access(file).then(
    () => true,
    () => false,
  );

export async function writeJson(file, value) {
  await writeWhole(file, `${JSON.stringify(value, null, 1)}\n`);
}

/** Writes a file in one go, so that nobody ever reads half of it. */
export async function writeWhole(file, content) {
  await mkdir(path.dirname(file), { recursive: true });
  const draft = `${file}.${process.pid}.new`;
  await writeFile(draft, content);
  await putInPlace(draft, file);
}

const IN_USE = new Set(["EACCES", "EBUSY", "EPERM", "UNKNOWN"]);

/** On Windows a file can't be replaced while another program reads it, such as a virus scanner. It is done in a moment. */
async function putInPlace(draft, file) {
  for (let tries = 1; ; tries += 1) {
    try {
      return await rename(draft, file);
    } catch (error) {
      if (tries === 6 || !IN_USE.has(error.code)) throw error;
      await pause(50 * tries);
    }
  }
}

/** One hash over all files of a folder and their names, to tell whether anything in it changed. */
export async function folderHash(folder) {
  const lines = await inParallel(
    await filesIn(folder),
    32,
    async (file) => `${file} ${sha256(await readFile(path.join(folder, file)))}`,
  );
  return sha256(lines.join("\n"));
}

/** Every file below a folder, as sorted paths with forward slashes. */
export async function filesIn(folder) {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .sort();
}

/**
 * Makes a folder hold exactly the files of the given folders, and touches only what differs. A
 * server can go on serving it meanwhile, and a second build of the same thing takes a moment. If two
 * of the folders have the same file, the later one counts.
 *
 * :return: { files, changed }, how many files there are and how many were new or different
 */
export async function bringUpToDate(target, sources) {
  const wanted = new Map();
  for (const source of sources) {
    for (const file of await filesIn(source)) wanted.set(file, path.join(source, file));
  }
  await mkdir(target, { recursive: true });
  const there = await filesIn(target);
  const copied = await inParallel([...wanted], 32, async ([file, source]) => {
    const copy = path.join(target, file);
    if (await isSame(source, copy)) return false;
    await mkdir(path.dirname(copy), { recursive: true });
    const draft = `${copy}.${process.pid}.new`;
    await copyFile(source, draft);
    const { atime, mtime } = await stat(source);
    await utimes(draft, atime, mtime);
    await putInPlace(draft, copy);
    return true;
  });
  const gone = there.filter((file) => !wanted.has(file));
  await inParallel(gone, 32, (file) => rm(path.join(target, file), { force: true }));
  if (gone.length > 0) await removeEmptyFolders(target);
  return { files: wanted.size, changed: copied.filter(Boolean).length };
}

/** Same size and same time means the same file. If only the time differs, the content decides. */
async function isSame(source, copy) {
  const [from, to] = await Promise.all([stat(source), stat(copy).catch(() => null)]);
  if (!to || from.size !== to.size) return false;
  if (Math.abs(from.mtimeMs - to.mtimeMs) < 2) return true;
  return Buffer.compare(await readFile(source), await readFile(copy)) === 0;
}

async function removeEmptyFolders(folder) {
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    if (entry.isDirectory()) await removeEmptyFolders(path.join(folder, entry.name));
  }
  if ((await readdir(folder)).length === 0) await rm(folder, { recursive: true });
}

/** The locks that this process holds. */
const held = new Set();

/**
 * Makes sure that only one process at a time does a piece of work, such as two builds started by
 * two people. The second one waits. A lock whose process is gone is taken over.
 */
export async function alone(lockFile, work) {
  await mkdir(path.dirname(lockFile), { recursive: true });
  for (let told = false, wasEmpty = false, refusals = 0; ;) {
    try {
      await writeFile(lockFile, String(process.pid), { flag: "wx" });
      held.add(lockFile);
      break;
    } catch (error) {
      // Windows refuses for a moment while another process takes its lock away.
      if (error.code === "EPERM" && refusals < 10) refusals += 1;
      else if (error.code !== "EEXIST") throw error;
    }
    const owner = await readFile(lockFile, "utf8").catch(() => null); // null if it is gone by now
    const isNew = owner === "" && !wasEmpty; // its process is about to write its number into it
    wasEmpty = owner === "";
    if (owner !== null && !isNew && !isAtWork(Number(owner), lockFile)) await rm(lockFile, { force: true });
    else if (owner && !told) {
      console.log(`Waiting for another build (process ${owner}) to finish. If there is none, delete ${lockFile}`);
      told = true;
    }
    // Also after taking an old lock away: others may have seen the same one, and take it away too.
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  try {
    return await work();
  } finally {
    held.delete(lockFile);
    await rm(lockFile, { force: true });
  }
}

/** Whether the process that made a lock is still busy with its work. */
function isAtWork(pid, lockFile) {
  if (!pid) return false;
  // In a container, a build that was stopped often had the same number as the one that runs now.
  if (pid === process.pid) return held.has(lockFile);
  try {
    process.kill(pid, 0); // signal 0 only asks whether the process exists
    return true;
  } catch (error) {
    return error.code === "EPERM";
  }
}
