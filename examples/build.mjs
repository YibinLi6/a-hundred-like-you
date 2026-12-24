// Builds one of the example sites. Two are small agentic sites that ask A Hundred Like You. The third is a shop
// with our guard in front of its assistant.
//
//   node examples/build.mjs garden-club
//   node examples/build.mjs walking-group
//   node examples/build.mjs guarded-shop
//
//   --ask address      which A Hundred Like You it asks. Without this, the one that
//                      "npm run serve" serves on this computer.
//   --router address   a model that needs no key, such as one on this computer. Without this,
//                      visitors use their own AI.
//   --model name       the model to use there
//   --out folder       where to build it. Without this, dist/examples/, next to our own sites.
//
// The files in site/ of an example hold the real address of A Hundred Like You. So what stands there is what
// you would write into your own site.

import { spawnSync } from "node:child_process";
import { cp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { isStarted } from "../tools/files.mjs";
import { originsOf } from "../tools/origins.mjs";
import { copyGuard } from "./guard/copy.mjs";

const HERE = import.meta.dirname;
const SKILL = path.join(HERE, "../vendor/skills/agentify-website");
const REAL = originsOf("prod").main;
/** The examples, each a folder here, and the file of its assistant. */
const HOCON = { "garden-club": "garden_club.hocon", "walking-group": "walking_group.hocon", "guarded-shop": "guarded_shop.hocon" };
/** Those with a guard. All others ask us. */
const IS_GUARDED = new Set(["guarded-shop"]);

/** Builds an example and returns the folder it is in. */
export async function build({ example, ask = originsOf("local").main, router = null, model = null, out = path.join(HERE, "../dist/examples", example) }) {
  const address = new URL(ask).origin, hocon = path.join(out, HOCON[example]), manifest = path.join(out, "agent-manifest.json");
  await rm(out, { recursive: true, force: true });
  await cp(path.join(HERE, example, "site"), out, { recursive: true });
  await cp(path.join(SKILL, "runtime"), path.join(out, "runtime"), { recursive: true });
  if (IS_GUARDED.has(example)) await copyGuard(out);
  for (const file of [path.join(out, "index.html"), manifest, hocon]) {
    const text = await readFile(file, "utf8");
    await writeFile(file, text.replaceAll(REAL, address));
  }
  if (router) await useRouter({ manifest, hocon, router, model });

  const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(SKILL, "scripts/build_network.mjs"), hocon, "--manifest", manifest], { encoding: "utf8" });
  if (status !== 0) throw new Error(`The official build script refused the network:\n${stdout}${stderr}`);
  return { out, address, log: stdout + stderr };
}

/** Lets the site itself name a model that needs no key, instead of asking visitors for one. */
async function useRouter({ manifest, hocon, router, model }) {
  const settings = JSON.parse(await readFile(manifest, "utf8"));
  settings.llm_router = { ...settings.llm_router, base_url: router, publisher_funded: true };
  await writeFile(manifest, `${JSON.stringify(settings, null, 2)}\n`);
  if (!model) return;
  const text = await readFile(hocon, "utf8");
  await writeFile(hocon, text.replace(/"model_name": "[^"]*"/, `"model_name": ${JSON.stringify(model)}`));
}

async function main() {
  const { values, positionals: [example] } = parseArgs({ allowPositionals: true, options: { ask: { type: "string" }, router: { type: "string" }, model: { type: "string" }, out: { type: "string" } } });
  if (!HOCON[example]) throw new Error(`Name the example to build: ${Object.keys(HOCON).join(" or ")}.`);
  const { out, address } = await build({ ...values, example });
  console.log(`Built in ${out}.${IS_GUARDED.has(example) ? "" : ` It asks ${address}.`}`);
  console.log(`Serve it:\n  node vendor/skills/agentify-website/scripts/serve_site.mjs "${path.relative(process.cwd(), out).replaceAll("\\", "/")}" --port 8200 --open-as 127.0.0.1`);
}

if (isStarted(import.meta)) {
  await main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
