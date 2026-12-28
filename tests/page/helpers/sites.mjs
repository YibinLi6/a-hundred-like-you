// All our websites with our relay, built and served for one run of these tests at ports that are free.

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { build } from "../../../tools/build.mjs";
import { sitesOf, withFreeAi } from "../../../tools/origins.mjs";
import { addressOf, serveSite } from "../../../tools/serve.mjs";
import { serveRelay } from "../../../worker/dev.mjs";
import { originsFrom } from "../../sites.mjs";
import { startModel } from "./model.mjs";

const stop = (server) =>
  new Promise((resolve) => {
    server.closeAllConnections();
    server.close(resolve);
  });

/** Where the made-up garden club would be that asks us, and our code. Nobody goes there in these tests. */
export const CLUB = "https://garden-club.example",
  CODE = "https://code.example/a-hundred-like-you";

/** :return: { origins, relay, model, folder, close }, with `folder` the one the main site is served from */
export async function openSites() {
  const home = await mkdtemp(path.join(tmpdir(), "main-page-")),
    out = path.join(home, "sites"),
    servers = new Map();
  const model = await startModel();
  const close = async () => {
    await Promise.all([...servers.values()].map(stop));
    await model.close();
    await rm(home, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  };
  try {
    // The servers start before there is anything to serve: their addresses belong into the pages.
    for (const name of Object.keys(sitesOf(originsFrom(String))))
      servers.set(name, await serveSite(path.join(out, name), 0));
    const origins = originsFrom((name) => addressOf(servers.get(name)));
    servers.set("relay", await serveRelay({ port: 0, origin: withFreeAi(origins).join(), modelUrl: model.url }));
    const relay = addressOf(servers.get("relay"));
    const { problems } = await build({
      origins: { ...origins, source: CODE, relay: `${relay}/v1`, examples: { "garden-club": CLUB } },
      out,
    });
    if (problems.length > 0) throw new Error(`The sites could not be built.\n${problems.join("\n")}`);
    return { origins, relay, model, folder: path.join(out, "main"), close };
  } catch (error) {
    await close();
    throw error;
  }
}
