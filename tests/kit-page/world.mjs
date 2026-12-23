// All our sites the way the real host serves them, and one site of a stranger. Each run has ports and a
// folder of its own, so that it is in nobody's way.

import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";
import { build } from "../../tools/build.mjs";
import { inRoot } from "../../tools/files.mjs";
import { sitesOf } from "../../tools/origins.mjs";
import { REGIONS } from "../../tools/regions.mjs";
import { addressOf, serveSite } from "../../tools/serve.mjs";
import { NEEDS_DATA } from "../needs.mjs";

export const browser = NEEDS_DATA ? null : await chromium.launch({ channel: "chrome" }).catch(() => null);
export const skip = NEEDS_DATA || (browser ? false : "needs Google Chrome");

function originsFrom(address) {
  const [main, evidence, recovery] = ["main", "evidence", "recovery"].map(address);
  return { main, evidence, recovery, desks: Object.fromEntries(REGIONS.map(({ id }) => [id, address(`desks-${id}`)])) };
}

/**
 * Builds and serves everything.
 *
 * :return: { origins, stranger, asked, turnOff(address), close }. `asked` lists every request that
 *   reached one of our servers, as "GET http://localhost:1234/kit/".
 */
export async function openWorld() {
  const home = await mkdtemp(path.join(tmpdir(), "kit-page-")), out = path.join(home, "sites"), servers = new Map(), asked = [];
  const stop = async (origin) => {
    const server = servers.get(origin);
    servers.delete(origin);
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  };
  const close = async () => {
    for (const origin of [...servers.keys()]) await stop(origin);
    await rm(home, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  };
  const keep = (server) => {
    servers.set(addressOf(server), server);
    return addressOf(server);
  };
  try {
    const stranger = keep(await serveStranger()), addresses = {};
    // The servers start before there is anything to serve: their addresses belong into the pages.
    for (const name of Object.keys(sitesOf(originsFrom(String)))) {
      const server = await serveSite(path.join(out, name), 0);
      addresses[name] = keep(server);
      server.on("request", ({ method, url }) => asked.push(`${method} ${addresses[name]}${url}`));
    }
    const origins = originsFrom((name) => addresses[name]);
    const { problems } = await build({ origins, out });
    if (problems.length > 0) throw new Error(`Not everything could be built: ${problems.join(" ")}`);
    return { origins, stranger, asked, turnOff: (address) => stop(new URL(address).origin), close };
  } catch (error) {
    await close(); // an open server would keep the tests from ending
    throw error;
  }
}

/** An empty page on a site that has nothing to do with ours, with the official runtime every agentic site has. */
async function serveStranger() {
  const runtime = inRoot("vendor", "skills", "agentify-website", "runtime");
  const server = createServer(async ({ url }, response) => {
    const file = url.startsWith("/runtime/") ? await readFile(path.join(runtime, path.basename(url))).catch(() => null) : null;
    response.writeHead(200, { "Content-Type": file ? "text/javascript" : "text/html" }).end(file ?? "<!doctype html><title>A stranger</title>");
  });
  await new Promise((resolve, reject) => server.once("error", reject).listen(0, "localhost", resolve));
  return server;
}
