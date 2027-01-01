// Compares what is online with what was built: the same files, and the headers we asked for. deploy.mjs does it after
// each upload, and compare.mjs for anybody.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { inParallel } from "../kit/lib/parallel.js";
import { filesIn, sha256 } from "./files.mjs";
import { headersFor, parseHeaders } from "./headers.mjs";

const AT_ONCE = 16,
  SITES_AT_ONCE = 12;
/** A hospital's website has to hand on its region's files. This one stands for all of them. */
const HANDED_ON = "ui/ui.css";
/** Files that others vouch for by their hash. The rest is looked at in samples. */
const PINNED = /^(cards|desks|epoch|plan|region|studies)\.json$|^bundles\/|^catalogue\//;
const SAMPLE = 10;
/** The file that ties a website to the others. For the desks of a region it is region.json. */
const TIES = { main: "epoch.json", evidence: "cards.json", recovery: "cards.json" };

/**
 * The files that hold hidden tables, show one or name its hash. The tables get new random numbers in every edition, and
 * only the desks' keys could make the same ones again.
 */
const HIDDEN = {
  main: /^epoch\.json$/,
  hospitals: /^(?:tables\/.+|index\.html|(?:desk|own|usual)\.json)$/,
  desks: /^(?:bundles\/.+|region\.json|index\.html|[^/]+\/(?:tables\/.+|index\.html|(?:desk|own|usual)\.json))$/,
};
const kindOf = (site) => (site.startsWith("desks-") ? "desks" : site.startsWith("desk-") ? "hospitals" : site);
export const isHidden = (site, file) => HIDDEN[kindOf(site)]?.test(file) ?? false;

/**
 * :param sites: { name: origin }
 * :param out: the folder with one folder for each of them
 * :param patience: how long to wait for a web address to answer, in milliseconds. A new one takes a while.
 * :param sample: 1 looks at every file, 10 at every tenth
 * :param behind: { name: another name }, for websites that hand on files of another one
 * :param leaves: says of the name of a website and of a file whether nobody looks at it
 * :return: { checked, problems }, the number of files looked at and a list of sentences
 */
export async function checkLive(sites, out, { patience = 0, sample = SAMPLE, behind = {}, leaves = () => false } = {}) {
  const results = await inParallel(Object.entries(sites), SITES_AT_ONCE, ([name, origin]) =>
    checkSite(name, origin, path.join(out, name), {
      patience,
      sample,
      leaves,
      other: behind[name] && path.join(out, behind[name]),
    }),
  );
  return {
    checked: results.reduce((sum, { checked }) => sum + checked, 0),
    problems: results.flatMap(({ problems }) => problems),
  };
}

/**
 * Which of these websites are online in another edition than the one we built. The hashes in epoch.json
 * tie them together, so websites from two editions don't fit each other.
 *
 * :param sites, out: as for checkLive
 * :return: a list of names
 */
export async function otherEditions(sites, out) {
  const names = Object.keys(sites);
  const found = await Promise.all(
    names.map((name) => checkFile(sites[name], path.join(out, name), TIES[name] ?? "region.json", [])),
  );
  return names.filter((_, i) => found[i]);
}

/**
 * Whether our free AI takes questions from the pages of a web address. This asks only for the names of its
 * models, and that uses up nothing.
 *
 * :param relay: the address of our free AI, from tools/origins.json
 * :param patience: as for checkLive. A relay that was just sent needs a moment, too
 */
export async function answersAt(relay, origin, { patience = 0 } = {}) {
  const refuses = async () => !(await fetch(`${relay}/models`, { headers: { Origin: origin } }).catch(() => null))?.ok;
  return !(await waitFor(refuses, Math.min(patience, 30_000)));
}

async function checkSite(name, origin, folder, { patience, sample, leaves, other }) {
  const rules = parseHeaders(await readFile(path.join(folder, "_headers"), "utf8"));
  const files = (await filesIn(folder)).filter(
    (file) => file !== "_headers" && file !== "404.html" && !leaves(name, file),
  );
  const chosen = files.filter((file, i) => PINNED.test(file) || i % sample === 0);
  const first = await waitFor(() => checkFile(origin, folder, chosen[0], rules), patience);
  if (first?.gone) return { checked: 1, problems: [`${name}: ${first.problem}`] };
  const found = await inParallel(chosen, AT_ONCE, (file) =>
    waitFor(() => checkFile(origin, folder, file, rules), Math.min(patience, 10_000)),
  );
  if (other) found.push(await checkFile(origin, other, HANDED_ON, rules));
  found.push(await checkNotFound(origin, folder));
  return {
    checked: chosen.length + (other ? 1 : 0),
    problems: found.filter(Boolean).map(({ problem }) => `${name}: ${problem}`),
  };
}

/** Tries again until check() finds no problem, or the time is over. */
export async function waitFor(check, patience) {
  const end = Date.now() + patience;
  for (;;) {
    const result = await check();
    if (!result || Date.now() >= end) return result;
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
}

/** Null if the file is right, or else { problem }, with `gone` if nothing answers there at all. */
async function checkFile(origin, folder, file, rules) {
  const address = new URL(addressOf(file), origin);
  let response;
  let body;
  try {
    response = await fetch(address, { redirect: "manual" });
    body = Buffer.from(await response.arrayBuffer());
  } catch {
    return { gone: true, problem: `${address} does not answer.` };
  }
  if (response.status !== 200) return { problem: `${address} answers with status ${response.status}.` };
  if (sha256(body) !== sha256(await readFile(path.join(folder, file))))
    return { problem: `${address} is not the file we built. An older version may be online.` };
  const wrong = Object.entries(headersFor(rules, address.pathname)).filter(
    ([header, value]) => response.headers.get(header) !== value,
  );
  if (wrong.length > 0)
    return {
      problem: `${address} comes with "${wrong[0][0]}: ${response.headers.get(wrong[0][0])}" instead of "${wrong[0][1]}".`,
    };
  return null;
}

/** An address that does not exist must say so, with our own page. */
async function checkNotFound(origin, folder) {
  const address = new URL("no-such-page", origin);
  try {
    const response = await fetch(address);
    const isOurs =
      sha256(Buffer.from(await response.arrayBuffer())) === sha256(await readFile(path.join(folder, "404.html")));
    if (response.status === 404 && isOurs) return null;
    return { problem: `${address} should answer with status 404 and our own page.` };
  } catch {
    return { gone: true, problem: `${address} does not answer.` };
  }
}

/** The host leaves index.html and .html out of addresses. */
const addressOf = (file) =>
  `/${file}`
    .replace(/\/index\.html$/, "/")
    .replace(/\.html$/, "")
    .split("/")
    .map(encodeURIComponent)
    .join("/");
