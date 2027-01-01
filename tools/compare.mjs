// Is the code that runs online the code in this repository?
//
//   npm run compare
//
// builds all our websites afresh in a temporary folder and compares every file with the one online, with its headers.
// Then it asks our server for AI assistants the same questions as the one that was just built. It needs the files from
// NHS England ("npm run data") and nothing of ours, so anybody can see it.

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildAsk } from "../mcp/build.mjs";
import { checkAsk } from "./ask.mjs";
import { build } from "./build.mjs";
import { checkLive, isHidden } from "./check-live.mjs";
import { filesIn, inRoot, readJson } from "./files.mjs";
import { hospitalsOf, originsOf, sitesOf } from "./origins.mjs";

const PATIENCE = 10_000;

async function main() {
  const origins = originsOf("prod"),
    hospitals = hospitalsOf(origins, await readJson(inRoot("data", "desks.json"))),
    sites = { ...sitesOf(origins), ...Object.fromEntries(hospitals.map(({ name, origin }) => [name, origin])) },
    behind = Object.fromEntries(hospitals.map((hospital) => [hospital.name, hospital.behind])),
    out = await mkdtemp(path.join(tmpdir(), "compare-"));
  try {
    console.log("Building everything afresh.");
    const built = await build({ env: "prod", out });
    if (built.problems.length > 0) throw new Error(`The build is not complete:\n  ${built.problems.join("\n  ")}`);
    await buildAsk({ origins, out: path.join(out, "ask") });

    const files = await checkLive(sites, out, { patience: PATIENCE, sample: 1, behind, leaves: isHidden }),
      server = await checkAsk(origins, out, { patience: PATIENCE });
    const problems = [...files.problems, ...server.problems];
    if (problems.length > 0)
      throw new Error(`What is online is not what this repository builds:\n  ${problems.join("\n  ")}`);

    const all = (await Promise.all(Object.keys(sites).map((name) => filesIn(path.join(out, name))))).flat().length;
    console.log(
      `${files.checked} files online are those that this repository builds, and come with the headers that it asks for.`,
    );
    console.log("The server that AI assistants ask answers as the one that this repository builds.");
    console.log(
      `About ${all - files.checked} more files hold hidden tables or belong to them. They get new random numbers in every edition, so nobody can build them a second time. This checks them: node kit/desk.mjs verify ${origins.main}`,
    );
  } finally {
    await rm(out, { recursive: true, force: true });
  }
}

await main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
