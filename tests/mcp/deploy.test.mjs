// What tools/deploy.mjs does with --ask, as far as it can be tried without sending anything.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";
import { buildAsk } from "../../mcp/build.mjs";
import { askOptions, buildAskCleanly, checkAsk } from "../../tools/ask.mjs";
import { inRoot } from "../../tools/files.mjs";
import { originsOf, sitesOf } from "../../tools/origins.mjs";
import { addressOf, serveSite } from "../../tools/serve.mjs";

const SECRET = { secrets: new Set(), files: new Map(), folders: [] };
const settings = JSON.parse(readFileSync(inRoot("mcp", "wrangler.jsonc"), "utf8").replace(/^\s*\/\/.*$/gm, ""));

let out;
before(async () => {
  out = await mkdtemp(path.join(tmpdir(), "ask-deploy-test-"));
});
after(() => rm(out, { recursive: true }));

test("it goes to the address that the documents and the page name", () => {
  const origins = originsOf("prod");
  assert.deepEqual(askOptions(origins), ["--name", "ask"]);
  assert.equal(settings.name, "ask");
  assert.ok(!Object.values(sitesOf(origins)).includes(origins.ask), "it is none of our twelve websites");
  const relay = readFileSync(inRoot("worker", "wrangler.jsonc"), "utf8");
  for (const { namespace_id: id } of settings.ratelimits)
    assert.ok(!relay.includes(`"${id}"`), "the relay counts its own visitors");
});

test("what is sent has nothing private in it, and its page lacks nothing", async () => {
  const origins = originsOf("prod"),
    addresses = [...Object.values({ ...sitesOf(origins), ...origins.examples }), origins.relay, origins.ask];
  const { leftovers, missing } = await buildAskCleanly(origins, out, SECRET, addresses);
  assert.deepEqual([leftovers, missing], [[], []]);
});

test("the server online is compared with the one that was built", async () => {
  const site = await serveSite(path.join(out, "ask", "page"), 0),
    page = addressOf(site);
  let isOlder = false;
  // It stands in for Cloudflare: /mcp is the server, and everything else a file.
  const online = createServer(async (request, response) => {
    if (request.url !== "/mcp") {
      const file = await fetch(new URL(request.url, page), { redirect: "manual" });
      response.writeHead(file.status, Object.fromEntries(file.headers));
      return response.end(Buffer.from(await file.arrayBuffer()));
    }
    const { default: worker } = await import(
      `file:///${path.join(out, "ask/code/src/index.js").replaceAll("\\", "/")}`
    );
    const body = Buffer.concat(await request.toArray());
    const answer = await worker.fetch(
      new Request("http://x/mcp", { method: "POST", headers: request.headers, body }),
      {},
      { waitUntil() {} },
    );
    response.writeHead(answer.status, Object.fromEntries(answer.headers));
    response.end(isOlder ? (await answer.text()).replaceAll("hip", "wrist") : await answer.text());
  });
  await new Promise((resolve) => online.listen(0, "localhost", resolve));
  const ask = addressOf(online),
    real = globalThis.fetch;
  // Our websites are never asked in a test. The desks' cards come from this folder, and the tables are missing.
  globalThis.fetch = async (address, options) => {
    const { hostname, pathname } = new URL(address.url ?? address);
    if (hostname === "localhost") return real(address, options);
    const [desk] = hostname.split(".");
    if (desk === "a-hundred") throw new TypeError("Failed to fetch");
    return new Response(
      readFileSync(inRoot(...(pathname === "/cards.json" ? ["sites", desk] : ["shared"]), pathname.slice(1))),
    );
  };
  try {
    const problems = async () => (await checkAsk({ ask }, out)).problems;
    const [noTables, ...more] = await problems();
    assert.match(noTables, /^ask: tools\/call of people_like has no answer here either/);
    assert.deepEqual(more, []);
    isOlder = true;
    assert.match((await problems()).join("\n"), /tools\/list is answered otherwise than by the server we built/);
  } finally {
    globalThis.fetch = real;
    for (const server of [site, online]) (server.closeAllConnections(), server.close());
  }
});

test("a build for this computer has this computer's addresses", async () => {
  await buildAsk({ env: "local", out: path.join(out, "local") });
  assert.match(readFileSync(path.join(out, "local", "code", "src", "sites.js"), "utf8"), /http:\/\/localhost:8100/);
});
