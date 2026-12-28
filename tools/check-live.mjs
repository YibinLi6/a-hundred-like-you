// Compares what is online with what was built: the same files, and the headers we asked for.
//
//   npm run compare
//
// builds all our websites afresh in a temporary folder and compares them with those online. It needs the files from NHS
// England ("npm run data") and nothing of ours, so anybody can see whether the code that runs is the code in here.

import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { inParallel } from "../kit/lib/parallel.js";
import { build } from "./build.mjs";
import { filesIn, isStarted, sha256 } from "./files.mjs";
import { headersFor, parseHeaders } from "./headers.mjs";
import { originsOf, sitesOf } from "./origins.mjs";

const AT_ONCE = 16;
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
  desks: /^(?:bundles\/.+|region\.json|index\.html|[^/]+\/(?:tables\/.+|index\.html|(?:desk|own|usual)\.json))$/,
};
export const isHidden = (site, file) => HIDDEN[site.startsWith("desks-") ? "desks" : site]?.test(file) ?? false;

/**
 * :param sites: { name: origin }
 * :param out: the folder with one folder for each of them
 * :param patience: how long to wait for a web address to answer, in milliseconds. A new one takes a while.
 * :param sample: 1 looks at every file, 10 at every tenth
 * :param leaves: says of the name of a website and of a file whether nobody looks at it
 * :return: { checked, problems }, the number of files looked at and a list of sentences
 */
export async function checkLive(sites, out, { patience = 0, sample = SAMPLE, leaves = () => false } = {}) {
  const results = await Promise.all(
    Object.entries(sites).map(([name, origin]) =>
      checkSite(name, origin, path.join(out, name), { patience, sample, leaves }),
    ),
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

async function checkSite(name, origin, folder, { patience, sample, leaves }) {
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
  found.push(await checkNotFound(origin, folder));
  return { checked: chosen.length, problems: found.filter(Boolean).map(({ problem }) => `${name}: ${problem}`) };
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

/** As anybody can do it: every file but the hidden tables, which the kit looks at. */
async function main() {
  const origins = originsOf("prod"),
    sites = sitesOf(origins),
    out = await mkdtemp(path.join(tmpdir(), "compare-"));
  try {
    console.log("Building everything afresh.");
    const built = await build({ env: "prod", out });
    if (built.problems.length > 0) throw new Error(`The build is not complete:\n  ${built.problems.join("\n  ")}`);
    const { checked, problems } = await checkLive(sites, out, { patience: 10_000, sample: 1, leaves: isHidden });
    if (problems.length > 0)
      throw new Error(`What is online is not what this repository builds:\n  ${problems.join("\n  ")}`);
    const all = (await Promise.all(Object.keys(sites).map((name) => filesIn(path.join(out, name))))).flat().length;
    console.log(
      `${checked} files online are those that this repository builds, and come with the headers that it asks for.`,
    );
    console.log(
      `About ${all - checked} more hold hidden tables or belong to them. They get new random numbers in every edition, so nobody can build them a second time. This checks them: node kit/desk.mjs verify ${origins.main}`,
    );
  } finally {
    await rm(out, { recursive: true, force: true });
  }
}

if (isStarted(import.meta)) {
  await main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
