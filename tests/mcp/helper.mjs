// The server that AI assistants ask, built like the real one, but with made-up addresses and without a network.

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildAsk } from "../../mcp/build.mjs";
import { read } from "../agents/helpers/source.mjs";
import { World } from "../count/world.mjs";
import { NEEDS_DATA } from "../needs.mjs";

export { NEEDS_DATA };
export const NEWEST = "2026-07-28";
export const OLDER = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
export const ADDRESS = "http://ask.test/mcp";
const ORIGINS = {
  main: "http://main.test",
  evidence: "http://evidence.test",
  recovery: "http://recovery.test",
  ask: "http://ask.test",
};
const META = "io.modelcontextprotocol/";

/**
 * Resolves to { world, page, limit, send(message, options), call(name, input), close() }.
 *
 * `world` is where the tables come from, and can be told to misbehave: see tests/count/world.mjs. It is missing on
 * a computer without the source data. `limit.isReached` lets every request be one too many. `limit.asked` counts them.
 */
export async function openServer() {
  const out = await mkdtemp(path.join(tmpdir(), "ask-test-")),
    real = globalThis.fetch,
    world = NEEDS_DATA ? null : await World.open(),
    limit = { isReached: false, asked: 0 };
  await buildAsk({ origins: ORIGINS, out });
  const { default: worker } = await import(pathToFileURL(path.join(out, "code", "src", "index.js")).href);
  globalThis.fetch = async (address, options) => {
    // Cloudflare throws at every other word.
    if (![undefined, "no-store", "no-cache"].includes(options?.cache)) throw new TypeError("Unsupported cache mode");
    const { hostname, pathname } = new URL(address),
      [, desk] = /^(evidence|recovery)\.test$/.exec(hostname) ?? [];
    if (!desk) return world.fetch(String(address), options);
    if (world?.faults.has(hostname)) throw new TypeError("Failed to fetch");
    return new Response(read(pathname === "/cards.json" ? `sites/${desk}/cards.json` : `shared${pathname}`));
  };
  const env = {
    ASSETS: { fetch: async (request) => new Response(`the file ${new URL(request.url).pathname}`) },
    RATE_LIMITER: { limit: async () => ({ success: !(limit.asked++, limit.isReached) }) },
  };
  const later = [];
  const fetchHere = (address, options) =>
    worker.fetch(new Request(address, { duplex: "half", ...options }), env, { waitUntil: (work) => later.push(work) });

  /** Sends a message as an older client does, or with `now` as a new one. :return: { status, headers, body } */
  async function send(message, { headers = {}, now = false } = {}) {
    const response = await fetchHere(ADDRESS, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(now && mirrored(message)), ...headers },
      body: typeof message === "string" ? message : JSON.stringify(message),
    });
    const text = await response.text();
    return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : null };
  }
  return {
    world,
    limit,
    send,
    fetch: fetchHere,
    page: path.join(out, "page"),
    code: path.join(out, "code"),
    call: async (name, input) => (await send(request("tools/call", { name, arguments: input }))).body.result,
    async close() {
      await Promise.all(later);
      globalThis.fetch = real;
      await rm(out, { recursive: true });
    },
  };
}

export const request = (method, params, id = 1) => ({ jsonrpc: "2.0", id, method, ...(params && { params }) });

/** A request in the newest revision, which says for itself which one it is in. */
export const requestNow = (method, params = {}, version = NEWEST) =>
  request(method, { ...params, _meta: { [`${META}protocolVersion`]: version, [`${META}clientCapabilities`]: {} } });

/** What it repeats in headers. */
const mirrored = ({ method, params }) => ({
  "MCP-Protocol-Version": params?._meta?.[`${META}protocolVersion`] ?? NEWEST,
  "Mcp-Method": method,
  ...(params?.name && { "Mcp-Name": params.name }),
});
