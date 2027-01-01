// Gives every hospital's website a folder of its own, for the address that is its own: dist/prod/desk-rrf/ for
// https://desk-rrf.like-you.workers.dev. Only its own files are in there. The code that all of them share
// stays at the address of the region, and hand-on.js asks for it there.

import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { inParallel } from "../kit/lib/parallel.js";
import { bringUpToDate } from "./files.mjs";
import { listPages } from "./listed.mjs";

const AT_ONCE = 8;
/** What each address needs besides, from the address of the region. */
const ALSO = ["_headers", "404.html"];

/**
 * What changes in a hospital's files when its folder becomes an address. There is nothing above it any more.
 *
 * :param place: { origin, folder, region }: its own address, its folder at the region's address, and that address
 */
const CHANGES = {
  "index.html": (text, { origin, folder, region }) =>
    text
      .replaceAll(`content="${region}/${folder}/"`, `content="${origin}/"`)
      .replaceAll(`content="${region}/card.png"`, `content="${origin}/card.png"`)
      .replaceAll('href="../"', `href="${region}/"`)
      .replace(/(href|src)="\.\.\//g, '$1="'),
  "agent-manifest.json": (text) => text.replaceAll('"../', '"./'),
  "bridge/action-bridge.html": (text) => text.replaceAll('"../../', '"../'),
  "bridge/agent-manifest.json": (text) => text.replaceAll('"../../', '"../'),
};

/**
 * Builds these websites from the folders they have at their region's address.
 *
 * :param hospitals: a list from hospitalsOf in origins.mjs
 * :param out: the folder that holds a folder for each web address
 * :param staging: a folder for the work, which is removed afterwards
 * :return: { files, changed }, for all of them together
 */
export async function buildHospitals(hospitals, { out, staging }) {
  const built = await inParallel(hospitals, AT_ONCE, async ({ name, origin, folder, behind, region }) => {
    const draft = path.join(staging, name),
      from = path.join(out, behind);
    await rm(draft, { recursive: true, force: true });
    await mkdir(draft, { recursive: true });
    for (const file of ALSO) await cp(path.join(from, file), path.join(draft, file), { preserveTimestamps: true });
    for (const [file, change] of Object.entries(CHANGES)) {
      const text = await readFile(path.join(from, folder, file), "utf8").catch(() => null);
      if (text === null) continue; // the address of the region doesn't have it, either
      const changed = change(text, { origin, folder, region });
      if (/"\.\.\/\.\./.test(changed) || (!file.startsWith("bridge/") && changed.includes('"../')))
        throw new Error(`${behind}/${folder}/${file} still has a way to above its own address.`);
      await mkdir(path.dirname(path.join(draft, file)), { recursive: true });
      await writeFile(path.join(draft, file), changed);
    }
    await listPages(draft, origin);
    return bringUpToDate(path.join(out, name), [path.join(from, folder), draft]);
  });
  const sum = (what) => built.reduce((all, one) => all + one[what], 0);
  return { files: sum("files"), changed: sum("changed") };
}
