// Serves all our agentic websites from dist/local, at the twelve web addresses in origins.json, the
// way the real host does: with the headers from _headers, addresses without .html, and 404.html. Beside them
// it serves the example that has a web address of its own, the made-up garden club.
//
//   node tools/serve.mjs              all of them
//   node tools/serve.mjs main london  only the web addresses whose names contain one of these words

import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { sayWebsites } from "./agentic.mjs";
import { inRoot, isStarted } from "./files.mjs";
import { headersFor, parseHeaders } from "./headers.mjs";
import { originsOf, sitesOf } from "./origins.mjs";

const TYPES = {
  ".bin": "application/octet-stream",
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".md": "text/markdown; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webm": "video/webm",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

/**
 * Serves one folder.
 *
 * :param port: with 0 it takes any port that is free, and addressOf(server) says which
 * :param headers: the text of a _headers file, if the folder has none of its own
 * :return: the server, once it listens
 */
export async function serveSite(folder, port, { headers: rules } = {}) {
  const root = path.resolve(folder);
  const server = createServer((request, response) => {
    answerFrom(root, request, rules).then(
      ({ status, headers, body }) => {
        response.writeHead(status, headers).end(request.method === "HEAD" ? undefined : body);
      },
      (error) => {
        console.error(error);
        response.writeHead(500).end();
      },
    );
  });
  await new Promise((resolve, reject) => {
    server.once("error", (error) =>
      reject(
        error.code === "EADDRINUSE"
          ? new Error(
              `Another program already uses port ${port}, perhaps an earlier run of this one. Close it and try again.`,
            )
          : error,
      ),
    );
    server.listen(port, "localhost", resolve);
  });
  return server;
}

export const addressOf = (server) => `http://localhost:${server.address().port}`;

/** What the real host would answer from a folder: { status, headers, body }. */
export async function answerFrom(folder, { method, url }, headersText) {
  if (method !== "GET" && method !== "HEAD") return { status: 405, headers: { Allow: "GET, HEAD" } };
  const { pathname, search } = new URL(`http://localhost${url}`);
  const wanted = decode(pathname);
  // Read again for every request, so that a new build shows without a restart.
  const rules = parseHeaders(headersText ?? (await readFile(path.join(folder, "_headers"), "utf8").catch(() => "")));
  const headers = (own) => headersFor(rules, pathname, { "Cache-Control": "no-store", ...own });
  const reply = (status, file, body) => ({
    status,
    body,
    headers: headers({ "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" }),
  });
  const sendTo = (address) => ({ status: 307, headers: headers({ Location: address + search }) });

  const shorter = shorterAddress(wanted);
  if (shorter && (await readInside(folder, wanted.replace(/(\.html)?$/, ".html")))) return sendTo(encodeURI(shorter));
  const tries = wanted.endsWith("/") ? [`${wanted}index.html`] : [wanted, `${wanted}.html`];
  for (const file of tries) {
    const body = await readInside(folder, file);
    if (body) return reply(200, file, body);
  }
  // A folder without the slash at the end, or a page with one too many.
  if (!wanted.endsWith("/") && (await readInside(folder, `${wanted}/index.html`))) return sendTo(`${pathname}/`);
  if (wanted.endsWith("/") && (await readInside(folder, `${wanted.slice(0, -1)}.html`)))
    return sendTo(pathname.slice(0, -1));
  return reply(404, "404.html", (await readInside(folder, "/404.html")) ?? "Not found");
}

/** The host leaves .html and index out of a page's address, and sends people to the shorter one. */
function shorterAddress(wanted) {
  if (/\/index(\.html)?$/.test(wanted)) return wanted.replace(/index(\.html)?$/, "");
  return wanted.endsWith(".html") ? wanted.slice(0, -5) : null;
}

function decode(pathname) {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

/** Reads a file, but never one outside the folder, and never the file with the headers. */
async function readInside(folder, wanted) {
  const file = path.join(folder, wanted);
  if (!file.startsWith(folder + path.sep) || path.basename(file) === "_headers") return null;
  return readFile(file).catch(() => null);
}

if (isStarted(import.meta)) {
  const words = process.argv.slice(2),
    origins = originsOf("local");
  const pick = (sites) =>
    Object.entries(sites).filter(([name]) => words.length === 0 || words.some((word) => name.includes(word)));
  const chosen = pick(sitesOf(origins)),
    examples = pick(origins.examples);
  for (const [name, origin] of [...chosen, ...examples]) {
    try {
      await serveSite(inRoot("dist", "local", name), Number(new URL(origin).port));
      console.log(`${name.padEnd(22)} ${origin}`);
    } catch (error) {
      console.error(`${name}: ${error.message}`);
      process.exitCode = 1;
    }
  }
  const websites = await sayWebsites(
      inRoot("dist", "local"),
      chosen.map(([name]) => name),
    ),
    example = examples.map(([name]) => name).join(", ");
  const served = !example
    ? websites
    : chosen.length > 0
      ? `${websites}, and beside them the example ${example}`
      : `Only the example ${example}`;
  console.log(`\n${served}. Press Ctrl+C to stop.`);
}
