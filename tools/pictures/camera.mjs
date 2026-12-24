// A window of the installed Chrome that sees our built sites and the posters, and nothing else.
//
// The pages know the web addresses they were built for, such as http://localhost:8100. Somebody may be
// using these ports, perhaps for another build. So each address is served at a port that is free, and
// Chrome is told where to find it. Any other address leads nowhere, so nothing leaves this computer.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import { exists, inRoot } from "../files.mjs";
import { originsOf, sitesOf } from "../origins.mjs";
import { serveSite } from "../serve.mjs";

const POSTERS = "http://posters.localhost";
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png" };

/**
 * :param built: the folder with the built sites, for local addresses
 * :return: { open(address, { width, height, density }), close(), sites, posters }. `open` returns a page
 *   of Playwright, `sites` are the addresses by name, and `posters` is where our own pages are
 */
export async function openCamera(built = inRoot("dist", "local")) {
  const servers = [], sites = sitesOf(originsOf("local")), rules = [];
  // Posters use the drawings, the fonts and the facts that the sites use, what these publish, the built examples, and our results.
  const parts = [["/shared/", inRoot("shared")], ["/built/", built], ["/examples/", inRoot("dist", "examples")], ["/results/", inRoot("research", "results")], ["/", inRoot("tools", "pictures")]];
  for (const name of Object.keys(sites)) if (!(await exists(path.join(built, name)))) throw new Error(`The website "${name}" is not built yet. Run "npm run build" first.`);
  for (const [name, origin] of Object.entries(sites)) {
    const server = await serveSite(path.join(built, name), 0), { address, family, port } = server.address();
    servers.push(server);
    rules.push(`MAP ${new URL(origin).host} ${family === "IPv6" ? `[${address}]` : address}:${port}`);
  }
  const stop = () => servers.forEach((server) => { server.closeAllConnections(); server.close(); });
  const browser = await chromium.launch({ channel: "chrome", args: [
    `--host-resolver-rules=${[...rules, "MAP * ~NOTFOUND"].join(",")}`,
    // The same picture every time and on every computer: no graphics card, no colours of a certain screen.
    "--disable-gpu", "--force-color-profile=srgb",
  ] }).catch((cause) => {
    stop();
    throw new Error("The pictures need Google Chrome, and it didn't start. Install it, or close some programs, and try again.", { cause });
  });

  async function poster(route) {
    const { pathname } = new URL(route.request().url()), [start, folder] = parts.find(([start]) => pathname.startsWith(start));
    const file = path.join(folder, decodeURIComponent(pathname.slice(start.length)));
    const body = await readFile(file).catch(() => null);
    return body ? route.fulfill({ body, contentType: TYPES[path.extname(file)] ?? "application/octet-stream" }) : route.fulfill({ status: 404 });
  }

  async function open(address, { width, height, density = 1, ...options }) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: density, reducedMotion: "reduce", locale: "en-GB", ...options });
    await context.route(`${POSTERS}/**`, poster);
    const page = await context.newPage();
    page.on("pageerror", (error) => console.error(`${address}: ${error.message}`));
    await page.goto(address);
    return page;
  }

  const close = async () => { await browser.close(); stop(); };
  return { open, close, sites, posters: POSTERS };
}
