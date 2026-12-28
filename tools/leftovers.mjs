// What must never go online: traces of work on this computer, and anything private.

import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { exists, filesIn, inRoot, ROOT, sha256 } from "./files.mjs";

const TEXT = /\.(css|hocon|html|js|json|md|mjs|svg|txt)$|(^|\/)_headers$/;

const NEVER = [
  [/\b(?:localhost|127\.0\.0\.1):8[12]\d\d\b/, "an address of the test servers on this computer"],
  [/REPLACE-WITH|(?:RELAY|PROVIDER)-ADDRESS/, "a gap that somebody still has to fill"],
  [/\.private\//, "the name of a private folder"],
  // A list of words such as "patient/users/user" is no path: before "/users/" stands a word there.
  [/[a-z]:[\\/]+users[\\/]|\/c\/users\/|(?<!\w)\/(?:home|users)\/[\w-]+\//i, "a path on somebody's computer"],
];
/** In a page, "{{name}}" is a gap that a build forgot to fill. In a script it can be there for a reason. */
const GAP = [/\{\{\s*[\w-]+\s*\}\}/, "a gap that the build did not fill"];

/**
 * The folders that only this computer keeps out of git. Not even their names are for others, so they
 * stand in no .gitignore but in info/exclude, a list that git never passes on.
 */
export async function foldersOnlyHere(project = ROOT) {
  const { stdout } = spawnSync("git", ["rev-parse", "--git-path", "info/exclude"], { cwd: project, encoding: "utf8" });
  const list = stdout ? await readFile(path.resolve(project, stdout.trim()), "utf8").catch(() => "") : "";
  return list
    .split("\n")
    .map((line) => line.trim().replace(/^\//, ""))
    .filter((line) => /^[^#].*\/$/.test(line));
}

/**
 * What must stay on this computer: everything in .private/ that would give a desk's tables away, which
 * is its keys and the files themselves, and the names of private folders.
 */
export async function readPrivate(folder = inRoot(".private")) {
  const secrets = new Set(),
    files = new Map(),
    folders = await foldersOnlyHere();
  if (!(await exists(folder))) return { secrets, files, folders };
  for (const file of await filesIn(folder)) {
    const bytes = await readFile(path.join(folder, file)).catch((error) => {
      if (error.code === "ENOENT") return null; // the lock of another build, which has just finished
      throw error;
    });
    if (!bytes) continue;
    files.set(sha256(bytes), file);
    if (!file.endsWith("desk.private.json")) continue;
    const { agree, sign, noise } = JSON.parse(bytes);
    for (const secret of [agree.private, sign.private, noise]) secrets.add(secret);
  }
  return { secrets, files, folders };
}

/**
 * Looks through a folder that is about to be published.
 *
 * :param secrets, files, folders: what readPrivate returned
 * :param addresses: our own web addresses. Any other one on the same host is a mistake.
 * :return: a list of sentences, empty when everything is clean
 */
export async function leftoversIn(folder, { secrets, files, folders }, addresses) {
  const found = [];
  const ours = new Set(addresses.map((address) => new URL(address).host));
  for (const file of await filesIn(folder)) {
    const report = (what) => found.push(`${path.basename(folder)}/${file} holds ${what}`);
    const bytes = await readFile(path.join(folder, file));
    if (files.has(sha256(bytes))) report(`the same as the private file ${files.get(sha256(bytes))}`);
    if (/\.private\.json$|(^|\/)\.env/.test(file)) report("private settings, by its name");
    if (!TEXT.test(file)) continue;
    const text = bytes.toString("utf8");
    for (const [pattern, what] of /\.m?js$/.test(file) ? NEVER : [...NEVER, GAP]) {
      const match = text.match(pattern);
      if (match) report(`${what}: ${around(text, match)}`);
    }
    for (const name of folders)
      if (text.includes(name))
        report(`the name of a private folder: ${around(text, { index: text.indexOf(name), 0: name })}`);
    for (const [word] of text.matchAll(/[\w-]{40,}/g)) if (secrets.has(word)) report("a desk's private key");
    for (const [, host] of text.matchAll(/https?:\/\/([\w.-]+\.workers\.dev)\b/g))
      if (!ours.has(host)) report(`the address ${host}, which is not in tools/origins.json`);
  }
  return [...new Set(found)];
}

const around = (text, { index, 0: match }) =>
  `"${text
    .slice(Math.max(0, index - 20), index + match.length + 20)
    .replace(/\s+/g, " ")
    .trim()}"`;
