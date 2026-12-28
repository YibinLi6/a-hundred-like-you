// Puts together what the server runs, and the page at its address, in dist/<env>/ask/. Nothing is written twice:
// every file but those in mcp/ is the one that our websites have, too.
//
//   node mcp/build.mjs [--env local|prod]
//
//   code/src/                      mcp/src, and sites.js with our addresses
//   code/agents/, guard/, count/   from shared/, as on a site
//   code/bridge/                   how our main site answers strangers
//   code/evidence/, recovery/      the bridges of our two desks with cards
//   kit/lib/                       the arithmetic. count/ looks for it there: see shared/count/count.js
//   page/                          what somebody reads who opens the address in a browser

import { cp, mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { inRoot, isStarted } from "../tools/files.mjs";
import { headersFile } from "../tools/headers.mjs";
import { originsOf } from "../tools/origins.mjs";

const RUNTIME = ["vendor", "skills", "agentify-website", "runtime"];
/** These find their desk's cards by their own address. So each desk has its own, and shares all others. */
const KNOW_THEIR_PLACE = ["card-desk.js", "card-replies.js"];
/** The guide of a desk's own page. It needs a browser and an AI, and nobody asks for it here. */
const NO_GUIDE = "export class Agents {}\n";

/**
 * :param env: which set of addresses to use, "local" or "prod"
 * :param origins: other addresses than those in tools/origins.json
 * :param out: the folder to build into
 */
export async function buildAsk({ env = "local", origins = originsOf(env), out = inRoot("dist", env, "ask") } = {}) {
  const code = (...parts) => path.join(out, "code", ...parts);
  await rm(out, { recursive: true, force: true });
  for (const folder of ["agents", "guard", "count"])
    await cp(inRoot("shared", folder), code(folder), { recursive: true });
  await cp(inRoot("shared", "ui", "translate.js"), code("ui", "translate.js"));
  await cp(inRoot("kit", "lib"), path.join(out, "kit", "lib"), { recursive: true });
  await cp(inRoot("sites", "main", "bridge"), code("bridge"), { recursive: true });
  await cp(inRoot("worker", "src", "ratelimit.js"), code("relay", "ratelimit.js"));
  await cp(inRoot(...RUNTIME, "actions.js"), code("runtime", "actions.js"));
  await cp(inRoot("mcp", "src"), code("src"), { recursive: true });
  const { main, evidence, recovery, ask } = origins;
  await writeFile(
    code("src", "sites.js"),
    `export const SITES = ${JSON.stringify({ main, evidence, recovery, ask })};\n`,
  );
  await writeFile(code("agents", "agents.js"), NO_GUIDE);
  await rename(code("src", "about-us.js"), code("agents", "about-us.js"));
  for (const desk of ["evidence", "recovery"]) await addDesk({ desk, origins, to: code(desk) });
  await writeFile(path.join(out, "package.json"), '{ "type": "module" }\n');
  await buildPage({ origins, out: path.join(out, "page") });
  return out;
}

/** The bridge of a desk. On its site, import.meta.url is the address of a file. Here the build writes it out. */
async function addDesk({ desk, origins, to }) {
  const add = async (from, file) => {
    const address = JSON.stringify(`${origins[desk]}/${file}`),
      text = await readFile(from, "utf8");
    await write(path.join(to, file), text.replaceAll("import.meta.url", address));
  };
  for (const file of ["bridge/bridge-actions.js", "js/search.js"]) await add(inRoot("sites", desk, file), file);
  await write(path.join(to, "bridge", "main-page.js"), `export const MAIN_PAGE = ${JSON.stringify(origins.main)};\n`);
  for (const folder of ["agents", "guard"]) {
    for (const name of await readdir(inRoot("shared", folder))) {
      const file = `${folder}/${name}`;
      if (KNOW_THEIR_PLACE.includes(name)) await add(inRoot("shared", file), file);
      else if (name.endsWith(".js")) await write(path.join(to, file), `export * from "../../${file}";\n`);
    }
  }
}

async function buildPage({ origins, out }) {
  await cp(inRoot("mcp", "page"), out, { recursive: true });
  await cp(inRoot("shared", "ui", "fonts"), path.join(out, "ui", "fonts"), { recursive: true });
  for (const file of ["ui.css", "icon.svg", "icon-180.png"])
    await cp(inRoot("shared", "ui", file), path.join(out, "ui", file));
  await cp(inRoot("tools", "favicon.ico"), path.join(out, "favicon.ico"));
  await cp(inRoot("tools", "not-found.html"), path.join(out, "404.html"));
  const page = path.join(out, "index.html"),
    { protocol, host } = new URL(origins.ask);
  // Where the address needs two lines, the second begins with the name of the server, and not after a hyphen.
  const fill = { ...origins, address: `${protocol}//<span>${host}/mcp</span>` };
  await writeFile(
    page,
    (await readFile(page, "utf8")).replace(/\{(main|address)\}/g, (_, name) => fill[name]),
  );
  await writeFile(path.join(out, "_headers"), headersFile());
}

async function write(file, text) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, text);
}

if (isStarted(import.meta)) {
  const { values } = parseArgs({ options: { env: { type: "string", default: "local" } } });
  console.log(`Built into ${path.relative(inRoot(), await buildAsk({ env: values.env }))}`);
}
