// Writes into every page the names of all files that its scripts import, so that a browser asks for them at
// once. Without that it learns of each file only from the one that imports it, round after round, and on a
// slow phone every round counts.
//
// It looks at the scripts of a page, and at scripts that the page itself names to be fetched in advance
// (rel="modulepreload"). What a script loads later, with import("…"), is not followed.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { filesIn } from "./files.mjs";

const NAMED = /<script type="module"[^>]* src="([^"]+)"[^>]*><\/script>|<link rel="modulepreload" href="([^"]+)">/g;
const IMPORT = /^[ \t]*(?:import|export)\b(?:[^"'`;]*?\bfrom)?\s*"(\.[^"]+)"/gm;
/** The page through which other websites ask us comes with the official runtime, and stays as it is. */
const isTheirs = (page) => /(^|\/)bridge\//.test(page);

/**
 * Does that for one web address.
 *
 * :param out: the folder that it serves
 */
export async function preload(out) {
  const imports = new Map(); // file > the files it imports itself
  const importsOf = async (file) => {
    if (!imports.has(file))
      imports.set(
        file,
        [...(await readFile(path.join(out, file), "utf8")).matchAll(IMPORT)].map(([, name]) => resolve(name, file)),
      );
    return imports.get(file);
  };
  for (const page of await filesIn(out)) {
    if (!page.endsWith(".html") || isTheirs(page)) continue;
    const html = await readFile(path.join(out, page), "utf8");
    // What two of them import belongs to the one that runs at once, wherever it stands.
    const tags = [...html.matchAll(NAMED)].sort(([, a], [, b]) => Boolean(b) - Boolean(a));
    const scripts = tags.map(([, script, link]) => resolve(script ?? link, page)),
      known = new Set(scripts);
    let named = html;
    for (const [i, [tag]] of tags.entries()) {
      const found = [scripts[i]];
      for (const file of found) {
        for (const other of await importsOf(file)) {
          if (known.has(other)) continue;
          known.add(other);
          found.push(other);
        }
      }
      const links = found
        .slice(1)
        .map((file) => `\n<link rel="modulepreload" href="${path.posix.relative(path.posix.dirname(page), file)}">`);
      named = named.replace(tag, () => tag + links.join(""));
    }
    if (named !== html) await writeFile(path.join(out, page), named);
  }
}

/** The file that a name in another file stands for. A name can't lead out of a web address, however many "../" it has. */
const resolve = (name, from) => new URL(name, `http://site/${from}`).pathname.slice(1);
