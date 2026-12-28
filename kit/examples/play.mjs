// Plays a whole region on one computer, one command after another, and shows each one.

import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { listNumber } from "../lib/region.js";

const KIT = fileURLToPath(new URL("../desk.mjs", import.meta.url));

/**
 * :param example: { region: { id, name }, desks: [{ code, name, answers, words }], catalogue, statement, ask }.
 *   The answers are the text of a CSV file, `words` the text of a file with the desk's own words, if it has
 *   any, the catalogue is a path, and `ask` holds the arguments for "combine"
 * :param folder: the folder for the results, or nothing for a new temporary one
 */
export async function play(
  { region, desks, catalogue, statement, ask },
  folder = mkdtempSync(path.join(tmpdir(), "outcome-desks-")),
) {
  const out = path.resolve(folder);
  console.log(`Working in ${out}`);

  // Each folder stands for a computer at one clinic. In real life nobody has all of them.
  for (const { code, answers, words } of desks) {
    mkdirSync(path.join(out, code), { recursive: true });
    writeFileSync(path.join(out, code, "answers.csv"), answers);
    if (words) writeFileSync(path.join(out, code, "words.json"), words);
  }
  copyFileSync(catalogue, path.join(out, "catalogue.json"));

  const run = (args, { show = true } = {}) => {
    console.log(
      `${show ? "\n" : ""}$ node desk.mjs ${args.map((arg) => (/[\s()=]/.test(arg) ? `"${arg}"` : arg)).join(" ")}${show ? "\n" : ""}`,
    );
    const { status } = spawnSync(process.execPath, [KIT, ...args], {
      stdio: ["ignore", show ? "inherit" : "ignore", "inherit"],
      cwd: out,
    });
    if (status !== 0) process.exit(status ?? 1);
  };
  // What the first clinic sees is shown. The others see the same with numbers of their own.
  const each = (argsOf) =>
    desks.forEach((desk, i) => {
      if (i === 1) console.log("\nThe others do the same:\n");
      run(argsOf(desk), { show: i === 0 });
    });

  each(({ code, name }) => ["keys", "--code", code, "--name", name, "--out", code]);
  run([
    "roster",
    "--region",
    region.id,
    "--name",
    region.name,
    "--catalogue",
    "catalogue.json",
    "--out",
    "roster.json",
    ...desks.map(({ code }) => `${code}/desk.public.json`),
  ]);
  // In real life the clinics would now read this number to each other.
  const list = await listNumber(JSON.parse(readFileSync(path.join(out, "roster.json"), "utf8")));
  each(({ code, words }) => [
    "publish",
    "--private",
    `${code}/desk.private.json`,
    "--roster",
    "roster.json",
    "--catalogue",
    "catalogue.json",
    "--answers",
    `${code}/answers.csv`,
    ...(words ? ["--words", `${code}/words.json`] : []),
    "--site",
    "site",
    "--list",
    list,
    "--statement",
    statement,
  ]);
  run(["bundle", "--roster", "roster.json", "--catalogue", "catalogue.json", "--site", "site"]);
  run(["verify", "site"]);
  run(["combine", "site", ...ask]);
}
