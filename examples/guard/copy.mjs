// Puts the guard into your website, as a folder with nothing to install.
//
//   node examples/guard/copy.mjs my-site
//
// It writes my-site/guard/. A part of that also guards the pages of A Hundred Like You. So the folder is made anew each
// time, and no second copy can grow old. Run it again to get a newer one.

import { copyFile, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { isStarted } from "../../tools/files.mjs";

const HERE = import.meta.dirname;
const IMPORT = /(?:^(?:import|export)\b[^"';]*\bfrom |\bimport\()"(\.[^"]+)"/gm;
const OURS = "// From A Hundred Like You, Apache-2.0.";
const START = `${OURS} Made by examples/guard/copy.mjs: change it there, or lose the change.\n`;

/** Our files and all that they import, wherever they are: Map { file > text }. */
async function filesOfTheGuard() {
  const files = new Map([[path.join(HERE, "page.js"), ""]]);
  for (const file of files.keys()) {
    const text = await readFile(file, "utf8");
    files.set(file, text);
    for (const [, name] of text.matchAll(IMPORT)) {
      const other = path.join(path.dirname(file), name);
      if (!files.has(other)) files.set(other, "");
    }
  }
  return files;
}

/**
 * Writes the folder guard/ into a website.
 *
 * :param site: the folder of the website, the one with its index.html
 * :return: { out, files, size }: the new folder, the names of its files, and how many bytes they have
 */
export async function copyGuard(site) {
  if (!(await stat(site).catch(() => null))?.isDirectory()) throw new Error(`There is no folder ${site}.`);
  const out = path.join(site, "guard"),
    old = await readFile(path.join(out, "page.js"), "utf8").catch(() => "");
  // Whoever has a folder with this name for something else must not lose it.
  if ((await stat(out).catch(() => null)) && !old.startsWith(OURS))
    throw new Error(`${out} is there already, and it isn't this guard.`);
  const files = await filesOfTheGuard(),
    names = [...files.keys()].map((file) => path.basename(file));
  if (new Set(names).size < names.length) throw new Error("Two files of the guard have the same name.");
  await rm(out, { recursive: true, force: true });
  await mkdir(out);
  let size = 0;
  for (const [file, text] of files) {
    // All of them lie side by side there.
    const made = START + text.replace(IMPORT, (line, name) => line.replace(name, `./${path.basename(name)}`));
    await writeFile(path.join(out, path.basename(file)), made);
    size += Buffer.byteLength(made);
  }
  await copyFile(path.join(HERE, "../../LICENSE"), path.join(out, "LICENSE"));
  return { out, files: names, size };
}

if (isStarted(import.meta)) {
  const [site] = process.argv.slice(2);
  if (!site) {
    console.error("Name the folder of your website: node examples/guard/copy.mjs my-site");
    process.exitCode = 1;
  } else {
    try {
      const { out, files, size } = await copyGuard(site);
      console.log(`The guard is in ${out}: ${files.length} files, ${Math.round(size / 1000)} KB.

Now add two lines to your site.js. The first goes to the top, the second right after boot():

  import { guardAnswers } from "./guard/page.js";
  guardAnswers(booted.engine); // with your own name for what boot() gives back`);
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
