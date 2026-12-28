// The main site, the evidence desk and the nine regions, served straight from the project's folders
// with the headers the real host sends. Only the hospitals' desks have to be built, and that takes
// no time if they are up to date.

import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { agesFile } from "../../../tools/ages.mjs";
import { buildDesks } from "../../../tools/build-desks.mjs";
import { epochFile } from "../../../tools/epoch.mjs";
import { inRoot, readJson } from "../../../tools/files.mjs";
import { headersFile, headersFor, parseHeaders } from "../../../tools/headers.mjs";
import { REGIONS } from "../../../tools/regions.mjs";
import buildEvidence from "../../../sites/evidence/build.mjs";
import { packFiles, publicNumbers } from "../../../sites/main/check/build.mjs";

const TYPES = {
  ".bin": "application/octet-stream",
  ".css": "text/css; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};
const RULES = parseHeaders(headersFile());
const SHARED = ["agents", "catalogue", "count", "crowd", "guard", "ui"];
const RUNTIME = inRoot("vendor", "skills", "agentify-website", "runtime");

/** What `read` gives, or nothing if there is no such file. Windows can keep a file for itself for a moment, say to look for viruses. */
async function patiently(read) {
  for (let i = 0; ; i += 1) {
    try {
      return await read();
    } catch (error) {
      if (["ENOENT", "ENOTDIR", "EISDIR"].includes(error.code)) return null;
      if (i === 20) throw error;
      await sleep(100);
    }
  }
}

/** The folder a path of the main site comes from, the way tools/build.mjs puts the site together. */
function mainFile(pathname) {
  const [, first, ...rest] = pathname.split("/");
  if (SHARED.includes(first)) return inRoot("shared", first, ...rest);
  if (first === "kit" && rest[0] === "lib") return inRoot("kit", ...rest);
  if (first === "runtime") return path.join(RUNTIME, ...rest);
  if (pathname === "/desks.json") return inRoot("data", "desks.json");
  if (pathname === "/check/results/unseen-year.txt") return inRoot("research", "unseen-year.md");
  if (pathname === "/check/results/next-year.txt") return inRoot("research", "NEXT-YEAR.md");
  if (pathname.startsWith("/check/results/")) return inRoot("research", "results", path.basename(pathname));
  return inRoot("sites", "main", ...pathname.split("/"));
}

/** The evidence desk with its agent, put together in a folder of its own the way tools/build.mjs does. */
async function evidenceFolder(built) {
  const from = inRoot("sites", "evidence");
  const out = await mkdtemp(path.join(tmpdir(), "evidence-"));
  await cp(from, out, { recursive: true });
  const { shared } = await readJson(path.join(from, "site.json"));
  await Promise.all(shared.map((part) => cp(inRoot("shared", part), path.join(out, part), { recursive: true })));
  await cp(RUNTIME, path.join(out, "runtime"), { recursive: true });
  await buildEvidence({ env: "local", root: inRoot(), out, ...built });
  return out;
}

/**
 * Opens all sites the page needs.
 *
 * :param port: the port of the main site, 0 for any free one. The others follow it, or are free ones.
 * :return: { url, origins, desks, asked, faults, close }. `desks` is the folder with the desks' files.
 *   `asked` lists every request as "GET http://localhost:1234/path?query". `faults` maps an address
 *   without its query to what is wrong there: a function (bytes) => bytes, other bytes, or a status
 *   such as 404.
 */
export async function openSite({ port = 0 } = {}) {
  const desks = await buildDesks();
  const asked = [];
  const faults = new Map();
  const servers = [];
  const next = (i) => (port === 0 ? 0 : port + i);

  const serve = async (number, read) => {
    const server = createServer(async (request, response) => {
      const { pathname, search } = new URL(request.url, "http://localhost");
      const address = `http://${request.headers.host}${pathname}`;
      asked.push(`${request.method} ${address}${search}`);
      const fault = faults.get(address);
      const name = pathname.endsWith("/") ? `${pathname}index.html` : pathname;
      const found =
        typeof fault === "number" ? null : Buffer.isBuffer(fault) ? fault : await patiently(() => read(name));
      const headers = headersFor(RULES, pathname, {
        "Cache-Control": "no-store",
        "Content-Type": TYPES[path.extname(name)] ?? "application/octet-stream",
      });
      if (!found) response.writeHead(typeof fault === "number" ? fault : 404, headers).end("Not found");
      else response.writeHead(200, headers).end(typeof fault === "function" ? fault(found) : found);
    });
    await new Promise((resolve, reject) => {
      server.once("error", reject);
      server.listen(number, "localhost", resolve);
    });
    servers.push(server);
    return `http://localhost:${server.address().port}`;
  };

  // The sites name each other's addresses, so every server listens before anything is put together.
  const made = {};
  let evidenceSite;
  const origins = { desks: {} };
  origins.main = await serve(next(0), async (name) => made[name] ?? readFile(mainFile(name)));
  origins.evidence = await serve(next(1), (name) => readFile(path.join(evidenceSite, name)));
  for (const [i, { id }] of REGIONS.entries()) {
    origins.desks[id] = await serve(next(11 + i), (name) => readFile(path.join(desks, id, name)));
  }
  const [catalogue, facts] = await Promise.all(
    ["catalogue", "facts"].map((name) => readJson(inRoot("shared", "catalogue", `${name}.json`))),
  );
  evidenceSite = await evidenceFolder({
    origins,
    catalogue,
    facts,
    desks: await readJson(inRoot("data", "desks.json")),
  });
  const ages = await agesFile(catalogue);
  made["/ages.json"] = Buffer.from(ages);
  made["/epoch.json"] = Buffer.from(await epochFile({ data: desks, origins, out: inRoot("sites"), catalogue, ages }));
  const copies = await packFiles({ level: 1 }); // the build packs them harder, and that takes longer
  for (const [name, bytes] of copies) made[`/check/${name}`] = bytes;
  made["/check/numbers.json"] = Buffer.from(JSON.stringify(await publicNumbers({ copies })));

  return {
    url: origins.main,
    origins,
    desks,
    asked,
    faults,
    close: async () => {
      await Promise.all(
        servers.map(
          (server) =>
            new Promise((resolve) => {
              server.closeAllConnections();
              server.close(resolve);
            }),
        ),
      );
      await rm(evidenceSite, { recursive: true, force: true });
    },
  };
}
