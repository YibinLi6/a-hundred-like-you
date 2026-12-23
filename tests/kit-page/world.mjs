// All our sites the way the real host serves them, and one site of a stranger.

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout } from "node:timers/promises";
import { chromium } from "playwright-core";
import { build } from "../../tools/build.mjs";
import { inRoot } from "../../tools/files.mjs";
import { sitesOf } from "../../tools/origins.mjs";
import { REGIONS } from "../../tools/regions.mjs";
import { serveSite } from "../../tools/serve.mjs";
import { NEEDS_DATA } from "../count/world.mjs";

const local = (port) => `http://localhost:${port}`;
const ORIGINS = { main: local(8350), evidence: local(8351), recovery: local(8352), desks: Object.fromEntries(REGIONS.map(({ id }, i) => [id, local(8353 + i)])) };
const STRANGER = 8362, MOST_SECONDS = 180;
/** Kept between runs, so that only what changed is copied again: there are thousands of files. */
const OUT = inRoot("dist", "kit-page-test");

export const browser = NEEDS_DATA ? null : await chromium.launch({ channel: "chrome" }).catch(() => null);
export const skip = NEEDS_DATA || (browser ? false : "needs Google Chrome");

/**
 * Builds and serves everything.
 *
 * :return: { origins, stranger, asked, turnOff(address), close }. `asked` lists every request that
 *   reached one of our servers, as "GET http://localhost:8350/kit/".
 */
export async function openWorld() {
  const servers = new Map(), asked = [];
  const stop = async (origin) => {
    const server = servers.get(origin);
    servers.delete(origin);
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  };
  const close = async () => { for (const origin of [...servers.keys()].reverse()) await stop(origin); };
  try {
    servers.set(local(STRANGER), await whenFree(serveStranger));
    const { problems } = await build({ env: "local", origins: ORIGINS, out: OUT });
    if (problems.length > 0) throw new Error(`Not everything could be built: ${problems.join(" ")}`);
    for (const [name, origin] of Object.entries(sitesOf(ORIGINS))) {
      const server = await serveSite(path.join(OUT, name), Number(new URL(origin).port));
      server.on("request", ({ method, url }) => asked.push(`${method} ${origin}${url}`));
      servers.set(origin, server);
    }
  } catch (error) {
    await close(); // an open server would keep the tests from ending
    throw error;
  }
  return { origins: ORIGINS, stranger: local(STRANGER), asked, turnOff: (address) => stop(new URL(address).origin), close };
}

/**
 * Two runs of these tests need the same ports and build into the same folder. So the second one waits here
 * until the first has closed its servers. The stranger's site opens first and closes last.
 */
async function whenFree(serve) {
  for (let seconds = 0; ; seconds += 1) {
    try {
      return await serve();
    } catch (error) {
      if (error.code !== "EADDRINUSE") throw error;
      if (seconds === MOST_SECONDS) throw new Error(`Port ${STRANGER} is still in use. Please close what runs on the ports 8350 to ${STRANGER}, then try again.`);
      await setTimeout(1000);
    }
  }
}

/** An empty page on a site that has nothing to do with ours, with the official runtime every agentic site has. */
async function serveStranger() {
  const runtime = inRoot("vendor", "skills", "agentify-website", "runtime");
  const server = createServer(async ({ url }, response) => {
    const file = url.startsWith("/runtime/") ? await readFile(path.join(runtime, path.basename(url))).catch(() => null) : null;
    response.writeHead(200, { "Content-Type": file ? "text/javascript" : "text/html" }).end(file ?? "<!doctype html><title>A stranger</title>");
  });
  await new Promise((resolve, reject) => server.once("error", reject).listen(STRANGER, "localhost", resolve));
  return server;
}
