// What is missing in a build: a front page, or a file that a page or a script asks for.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { filesIn } from "./files.mjs";

const NOT_SHOWN = /<!--[\s\S]*?-->|(?<=<script\b[^>]*>)[\s\S]*?(?=<\/script>)/gi;
const ADDRESS = /<[a-z][^>]*?\s(?:href|src|property="og:image" content)="([^"]+)"/gi;
/** What a script imports, at once or later. */
const IMPORT = /(?:^[ \t]*(?:import|export)\b(?:[^"'`;]*?\bfrom)?\s*|\bimport\()"(\.[^"]+)"/gm;

/**
 * Looks at links, pictures, styles and scripts, at the picture that a chat shows for a link to the page, and
 * at what the scripts import. What a script fetches is not looked at.
 *
 * :param sites: the web addresses to look at, { name: origin }. Links between two of them are followed.
 * :param out: the folder that holds a folder for each of them
 * :param behind: { name: another name }, for a web address that hands on what it doesn't have to another one
 * :return: a sentence for each thing that is missing
 */
export async function missingIn(sites, out, behind = {}) {
  const built = await Promise.all(
    Object.entries(sites).map(async ([name, origin]) => ({
      name,
      origin,
      files: new Set(await filesIn(path.join(out, name))),
    })),
  );
  const others = new Map(); // name > the files of a web address that others hand on to
  for (const name of new Set(built.flatMap((site) => behind[site.name] ?? [])))
    others.set(name, new Set(await filesIn(path.join(out, name))));
  const filesOf = new Map(
    built.map(({ name, origin, files }) => [origin, behind[name] ? files.union(others.get(behind[name])) : files]),
  );
  const missing = new Set();
  for (const { name, origin, files } of built) {
    if (!files.has("index.html")) missing.add(`${name} has no front page, index.html`);
    for (const file of files) {
      const isPage = file.endsWith(".html");
      if (!isPage && !/\.m?js$/.test(file)) continue;
      const text = await readFile(path.join(out, name, file), "utf8");
      for (const [, address] of isPage ? text.replace(NOT_SHOWN, "").matchAll(ADDRESS) : text.matchAll(IMPORT)) {
        if (!isThere(new URL(address.replaceAll("&amp;", "&"), `${origin}/${file}`), filesOf))
          missing.add(`${name}/${file} asks for ${address}, which is not there`);
      }
    }
  }
  return [...missing];
}

/** Whether a host has something to send for an address. Of addresses that are not ours we know nothing, so they pass. */
function isThere({ origin, pathname }, filesOf) {
  const files = filesOf.get(origin);
  if (!files) return true;
  const file = decodeURIComponent(pathname.slice(1));
  return [file, `${file}index.html`, `${file}/index.html`, `${file}.html`].some((name) => files.has(name));
}
