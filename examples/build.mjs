// Builds one of the example sites. Two are small agentic sites that ask A Hundred Like You. The third is a shop
// with our guard in front of its assistant.
//
//   node examples/build.mjs garden-club
//   node examples/build.mjs walking-group
//   node examples/build.mjs guarded-shop
//
// The fourth, examples/veins, has no files to copy: the outcome desk kit makes all of it from a table, see below.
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
import { headersFile } from "../tools/headers.mjs";
import { originsOf } from "../tools/origins.mjs";
import { preload } from "../tools/preload.mjs";
import { run as makeSite } from "../kit/commands/site.mjs";
import { copyGuard } from "./guard/copy.mjs";

const HERE = import.meta.dirname;
const SKILL = path.join(HERE, "../vendor/skills/agentify-website");
const REAL = originsOf("prod").main;
/** The examples, each a folder here, and the file of its assistant. */
const HOCON = {
  "garden-club": "garden_club.hocon",
  "walking-group": "walking_group.hocon",
  "guarded-shop": "guarded_shop.hocon",
};
/** Those with a guard. All others ask us. */
const IS_GUARDED = new Set(["guarded-shop"]);
/** The model that our free AI runs. See worker/wrangler.jsonc. */
const FREE_MODEL = "@cf/google/gemma-4-26b-a4b-it";
/** What is different in the files of an example once our free AI answers there: file, words, and the words instead. */
const WITH_FREE_AI = [
  [
    "index.html",
    "Your messages go to the AI provider that you choose in the settings.",
    "You need no key while the day's free share lasts. An open AI model at Cloudflare answers, on the account of A Hundred Like You. If you add a key of your own, your messages go to that company instead.",
  ],
  ["site.js", "./runtime/index.js", "./free-ai.js"],
  ["index.html", 'href="runtime/index.js"', 'href="free-ai.js"'],
];

/** Builds an example and returns the folder it is in. */
export async function build({
  example,
  ask = originsOf("local").main,
  router = null,
  model = null,
  out = path.join(HERE, "../dist/examples", example),
}) {
  if (!HOCON[example])
    throw new Error(`There is no example called "${example}". There are: ${Object.keys(HOCON).join(", ")}.`);
  const address = new URL(ask).origin,
    hocon = path.join(out, HOCON[example]),
    manifest = path.join(out, "agent-manifest.json");
  await rm(out, { recursive: true, force: true });
  await cp(path.join(HERE, example, "site"), out, { recursive: true });
  await cp(path.join(SKILL, "runtime"), path.join(out, "runtime"), { recursive: true });
  if (IS_GUARDED.has(example)) await copyGuard(out);
  for (const file of [path.join(out, "index.html"), manifest, hocon]) {
    const text = await readFile(file, "utf8");
    await writeFile(file, text.replaceAll(REAL, address));
  }
  if (router) await useRouter({ manifest, hocon, router, model });

  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [path.join(SKILL, "scripts/build_network.mjs"), hocon, "--manifest", manifest],
    { encoding: "utf8" },
  );
  if (status !== 0) throw new Error(`The official build script refused the network:\n${stdout}${stderr}`);
  return { out, address, log: stdout + stderr };
}

/**
 * Builds an example as it stands at a web address of its own, beside our websites. Its files in site/ are
 * those that anybody can copy. What only this copy needs comes on top, from the folder online/ next to them.
 *
 * :param origins: our web addresses, as in tools/origins.json. With a `relay` our free AI answers. Without
 *   one, visitors use their own AI
 */
export async function buildOnline({ example, origins, out }) {
  if (example === "veins") return buildVeins(origins, out);
  const { main, relay } = origins;
  const { log } = await build({ example, ask: main, out, ...(relay && { router: relay, model: FREE_MODEL }) });
  await cp(path.join(HERE, example, "online"), out, { recursive: true });
  await cp(path.join(HERE, "../shared/guard/keys.js"), path.join(out, "keys.js"));
  await writeFile(path.join(out, "_headers"), headersFile());
  for (const [file, words, instead] of relay ? WITH_FREE_AI : []) {
    const text = await readFile(path.join(out, file), "utf8");
    if (text.split(words).length !== 2)
      throw new Error(`examples/${example}/site/${file} should have this once: ${words}`);
    await writeFile(
      path.join(out, file),
      text.replace(words, () => instead),
    );
  }
  await preload(out);
  return { out, log };
}

/** Real answers about varicose veins, which the kit has as an example of its own. */
const VEINS = path.join(HERE, "../kit/examples/veins");

/** Where NHS England keeps the answers that the veins website counts, as kit/README.md says. */
const VEINS_ANSWERS =
  "https://www.data.gov.uk/dataset/684bc07b-ff17-4f3d-8560-a52f52216353/finalised_patient_reported_outcome_measures_proms_in_england";

/** The website that the kit's command "site" makes from a table, with our headers and our free AI. */
async function buildVeins({ examples, relay }, out) {
  await rm(out, { recursive: true, force: true });
  await makeSite([
    ...["--catalogue", path.join(VEINS, "catalogue.json")],
    ...["--answers", path.join(VEINS, "fina-prom-eng-apr-10-mar-11-pre-post-ta12.csv")],
    ...["--name", "Varicose veins"],
    ...[
      "--source",
      "Answers without names that patients in England gave the NHS, published by NHS Digital (now part of NHS England) under the Open Government Licence, from operations between April 2010 and March 2011.",
    ],
    ...["--note", "From operations in 2010 and 2011. It shows what our kit can do, and is no advice."],
    ...["--source-link", VEINS_ANSWERS],
    ...["--address", examples.veins],
    ...["--out", out],
    "--records-are-public",
    ...(relay ? ["--router", relay] : []),
  ]);
  await writeFile(path.join(out, "_headers"), headersFile());
  await preload(out);
  return { out, log: "" };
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
  const {
    values,
    positionals: [example],
  } = parseArgs({
    allowPositionals: true,
    options: {
      ask: { type: "string" },
      router: { type: "string" },
      model: { type: "string" },
      out: { type: "string" },
    },
  });
  if (!HOCON[example]) throw new Error(`Name the example to build: ${Object.keys(HOCON).join(" or ")}.`);
  const { out, address } = await build({ ...values, example });
  console.log(`Built in ${out}.${IS_GUARDED.has(example) ? "" : ` It asks ${address}.`}`);
  console.log(
    `Serve it:\n  node vendor/skills/agentify-website/scripts/serve_site.mjs "${path.relative(process.cwd(), out).replaceAll("\\", "/")}" --port 8200 --open-as 127.0.0.1`,
  );
}

if (isStarted(import.meta)) {
  await main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
