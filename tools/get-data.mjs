// Downloads the files from NHS England that everything here is counted from, into data/raw/.
// tools/sources.json lists them. A new year begins with two more entries there, and docs/ARCHITECTURE.md
// says what else it needs.
//
//   node tools/get-data.mjs
//
// Each file must be exactly the one we used, down to the last byte. If NHS England publishes a
// corrected version, this says so and keeps your files as they are.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { inRoot, isStarted, sha256, writeWhole } from "./files.mjs";
import { sources } from "./records.mjs";

/**
 * :param files: what to fetch, each { file, url, sha256 }
 * :param folder: where to put them
 * :return: a list of { file, problem }, empty when every file is there and right
 */
export async function getData({ files, folder, say = console.log }) {
  const problems = [];
  for (const { file, url, sha256: expected } of files) {
    const target = path.join(folder, file);
    const there = await readFile(target).catch(() => null);
    if (there && sha256(there) === expected) {
      say(`${file}: already there`);
      continue;
    }
    try {
      say(`${file}: fetching it from ${new URL(url).host}`);
      const bytes = await download(url);
      if (sha256(bytes) !== expected) {
        throw new Error(
          "what came is not the file we counted from. NHS England may have published a corrected version, or the download was cut short. Try again. If it stays like this, the numbers here need to be made again from the new file: change its sha256 in tools/sources.json, then run every step after this one.",
        );
      }
      await writeWhole(target, bytes);
      say(`${file}: ${(bytes.length / 1e6).toFixed(1)} MB, as expected`);
    } catch (error) {
      problems.push({ file, problem: error.message });
    }
  }
  return problems;
}

/** npm goes through the proxy of a company or a university by itself. Node only does so when it is told to. */
const missesProxy = () => (process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY;

async function download(url) {
  let response, bytes;
  try {
    response = await fetch(url);
    bytes = Buffer.from(await response.arrayBuffer());
  } catch (error) {
    const advice =
      !response && missesProxy()
        ? "You are behind a proxy. Set NODE_USE_ENV_PROXY=1, so that Node 22.21 or later uses it, and try again."
        : "Check your connection and try again.";
    // Node itself only says "fetch failed" or "terminated". Its cause knows more, such as ENOTFOUND.
    throw new Error(
      `${new URL(url).host} ${response ? "broke off in the middle" : "does not answer"} (${error.cause?.code ?? error.message}). ${advice}`,
    );
  }
  if (!response.ok)
    throw new Error(
      `${url} is not there any more (status ${response.status}). Look for the file on the release page named in tools/sources.json.`,
    );
  return bytes;
}

if (isStarted(import.meta)) {
  const { files, publisher, licence } = await sources();
  const problems = await getData({ files, folder: inRoot("data", "raw") });
  for (const { file, problem } of problems) console.error(`\n${file}: ${problem}`);
  if (problems.length > 0) process.exitCode = 1;
  else console.log(`\nSource: ${publisher}. Contains public sector information licensed under the ${licence}.`);
}
