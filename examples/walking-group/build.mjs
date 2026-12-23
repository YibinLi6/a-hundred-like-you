// Builds the Green Lane Walking Group: a small agentic site that asks A Hundred Like You.
//
//   node examples/walking-group/build.mjs
//
//   --ask address      which A Hundred Like You it asks. Without this, the one that
//                      "npm run serve" serves on this computer.
//   --router address   a model that needs no key, such as one on this computer. Without this,
//                      visitors use their own AI.
//   --model name       the model to use there
//   --out folder       where to build it. Without this, dist/ next to this file.
//
// The files in site/ hold the real address of A Hundred Like You. So what stands there is what
// you would write into your own site.

import { spawnSync } from "node:child_process";
import { cp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { originsOf } from "../../tools/origins.mjs";

const HERE = import.meta.dirname;
const SKILL = path.join(HERE, "../../vendor/skills/agentify-website");
const NETWORK = "walking_group";
const REAL = originsOf("prod").main;
const WITH_ADDRESS = ["index.html", "agent-manifest.json", `${NETWORK}.hocon`];

/** Builds the site and returns its folder. */
export async function build({ ask = originsOf("local").main, router = null, model = null, out = path.join(HERE, "dist") } = {}) {
  const address = new URL(ask).origin;
  await rm(out, { recursive: true, force: true });
  await cp(path.join(HERE, "site"), out, { recursive: true });
  await cp(path.join(SKILL, "runtime"), path.join(out, "runtime"), { recursive: true });
  for (const file of WITH_ADDRESS) {
    const text = await readFile(path.join(out, file), "utf8");
    await writeFile(path.join(out, file), text.replaceAll(REAL, address));
  }
  if (router) await useRouter(out, router, model);

  const manifest = path.join(out, "agent-manifest.json");
  const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(SKILL, "scripts/build_network.mjs"), path.join(out, `${NETWORK}.hocon`), "--manifest", manifest], { encoding: "utf8" });
  if (status !== 0) throw new Error(`The official build script refused the network:\n${stdout}${stderr}`);
  return { out, address, log: stdout + stderr };
}

/** Lets the site itself name a model that needs no key, instead of asking visitors for one. */
async function useRouter(out, router, model) {
  const file = path.join(out, "agent-manifest.json");
  const manifest = JSON.parse(await readFile(file, "utf8"));
  manifest.llm_router = { ...manifest.llm_router, base_url: router, publisher_funded: true };
  await writeFile(file, `${JSON.stringify(manifest, null, 2)}\n`);
  if (!model) return;
  const network = path.join(out, `${NETWORK}.hocon`);
  const text = await readFile(network, "utf8");
  await writeFile(network, text.replace(/"model_name": "[^"]*"/, `"model_name": ${JSON.stringify(model)}`));
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const { values } = parseArgs({ options: { ask: { type: "string" }, router: { type: "string" }, model: { type: "string" }, out: { type: "string" } } });
  const { out, address } = await build(values);
  console.log(`Built in ${out}. It asks ${address}.`);
  console.log(`Serve it:\n  node vendor/skills/agentify-website/scripts/serve_site.mjs "${path.relative(process.cwd(), out).replaceAll("\\", "/")}" --port 8200 --open-as 127.0.0.1`);
}
