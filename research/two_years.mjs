// Builds all our websites once more, from every year but the last one, and serves them. So this copy
// has never seen the people of 2024/25, and can be asked about them. The test in ai-asks-us.md does.
//
//   node research/two_years.mjs     serves the copy until you press Ctrl+C
//
// It is the same code with fewer records: a copy of the project's folders in dist/two-years, which
// builds itself there with its own scripts, its own desks and its own keys.

import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { inRoot, isStarted, readJson, writeJson } from "../tools/files.mjs";

/**
 * What the sites are built from. Some of their pages tell what is in docs and research, and that is also about
 * 2024/25. In the test nobody opens these pages, and "--rehearse" lists every file that is opened.
 */
const NEEDED = [
  "docs",
  "examples",
  "kit",
  "research",
  "shared",
  "sites",
  "tools",
  "vendor",
  "worker/src",
  "tests/sites.mjs",
  "package.json",
];
const STAYS = [".private", "dist"]; // its own keys, and the desks that it has built before
const HOME = inRoot("dist", "two-years");
const inCopy = (...parts) => path.join(HOME, ...parts);
const fromCopy = (...parts) => import(pathToFileURL(inCopy(...parts)).href);

/** Copies the project without the last year. Nothing else stays there from another time, so the list above has to be complete. */
async function copyProject() {
  await mkdir(HOME, { recursive: true });
  for (const name of await readdir(HOME))
    if (!STAYS.includes(name)) await rm(inCopy(name), { recursive: true, force: true });
  await mkdir(inCopy("data", "raw"), { recursive: true });
  for (const part of NEEDED) await cp(inRoot(part), inCopy(part), { recursive: true });
  const list = await readJson(inRoot("tools", "sources.json"));
  const last = list.files
    .map(({ year }) => year)
    .sort()
    .at(-1);
  const files = list.files.filter(({ year }) => year !== last);
  await writeJson(inCopy("tools", "sources.json"), { ...list, files });
  for (const { file } of files) await cp(inRoot("data", "raw", file), inCopy("data", "raw", file));

  const { firstOperations, peopleAt, sources } = await fromCopy("tools", "records.mjs");
  const { from, to } = await sources();
  const sentences = inCopy("shared", "count", "sentences.js");
  const text = await readFile(sentences, "utf8");
  const changed = text.replace(/PERIOD = t`[^`]*`/, `PERIOD = t\`from ${from} to ${to}\``);
  if (changed === text)
    throw new Error(`The years in ${sentences} are written in another way now. Look at PERIOD there.`);
  await writeFile(sentences, changed);

  // Some hospitals have answers in the last year only. They have no desk here.
  const { deskList } = await fromCopy("tools", "desk-names.mjs");
  const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
  const people = peopleAt(catalogue, await firstOperations(catalogue));
  const hospitals = Object.entries(await readJson(inRoot("data", "hospitals.json"))).filter(([code]) =>
    people.has(code),
  );
  await writeJson(inCopy("data", "desks.json"), deskList(Object.fromEntries(hospitals), people));
  return { from, to, desks: hospitals.length };
}

/**
 * Builds the copy and serves it.
 *
 * :param port: the first of twelve ports in a row. Without it, ports that are free
 * :return: { origins, about: { from, to, desks }, close() }
 */
export async function openTwoYears({ port } = {}) {
  const about = await copyProject();
  const { openSites } = await fromCopy("tests", "sites.mjs");
  const { origins, close } = await openSites({ port });
  return { origins, about, close };
}

if (isStarted(import.meta)) {
  const { origins, about } = await openTwoYears();
  console.log(`${about.desks} desks, with operations from ${about.from} to ${about.to}.`);
  console.log(`The main site is at ${origins.main}/. Ctrl+C stops it.`);
}
