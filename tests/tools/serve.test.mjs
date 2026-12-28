import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { filesIn, inRoot } from "../../tools/files.mjs";
import { serveSite } from "../../tools/serve.mjs";

let folder;
let server;

before(async () => {
  folder = mkdtempSync(path.join(tmpdir(), "serve-"));
  const files = {
    "secret.txt": "outside",
    "site/index.html": "first page",
    "site/about.html": "about",
    "site/desk/index.html": "desk",
    "site/data.bin": Buffer.of(1, 2, 3),
    "site/404.html": "not here",
    "site/_headers": "/*\n  X-Test: yes\n/data.bin\n  Access-Control-Allow-Origin: *\n",
    "site/ü.txt": "umlaut",
  };
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(folder, file)), { recursive: true });
    writeFileSync(path.join(folder, file), content);
  }
  // If a name pattern leaves out every test here, `after` runs before this is done. Then nobody closes the server.
  server = (await serveSite(`${folder.replaceAll("\\", "/")}/site`, 0)).unref();
});
after(() => {
  server?.closeAllConnections();
  server?.close();
  rmSync(folder, { recursive: true });
});

/** Asks with the path exactly as it is given. fetch would tidy it up first. */
const get = (address, method = "GET") =>
  new Promise((resolve, reject) => {
    request({ host: "localhost", port: server.address().port, path: address, method }, (response) => {
      const parts = [];
      response.on("data", (part) => parts.push(part));
      response.on("end", () =>
        resolve({ status: response.statusCode, headers: response.headers, body: Buffer.concat(parts).toString() }),
      );
    })
      .on("error", reject)
      .end();
  });

test("pages have short addresses, as on the real host", async () => {
  const seen = {};
  for (const address of [
    "/",
    "/about",
    "/desk/",
    "/about.html?x=1",
    "/index.html",
    "/desk",
    "/about/",
    "/none",
    "/none.html",
  ]) {
    const { status, headers, body } = await get(address);
    seen[address] = status === 307 ? `to ${headers.location}` : `${status} ${body}`;
  }
  assert.deepEqual(seen, {
    "/": "200 first page",
    "/about": "200 about",
    "/desk/": "200 desk",
    "/about.html?x=1": "to /about?x=1",
    "/index.html": "to /",
    "/desk": "to /desk/",
    "/about/": "to /about",
    "/none": "404 not here",
    "/none.html": "404 not here",
  });
});

test("files come with their type, the headers from _headers, and are never cached", async () => {
  const { headers } = await get("/data.bin");
  assert.equal(headers["content-type"], "application/octet-stream");
  assert.equal(headers["access-control-allow-origin"], "*");
  assert.equal(headers["x-test"], "yes");
  assert.equal(headers["cache-control"], "no-store");
  assert.equal((await get("/%C3%BC.txt")).body, "umlaut");
});

test("nothing outside the folder can be read, nor the file with the headers", async () => {
  for (const address of [
    "/../secret.txt",
    "/%2e%2e/secret.txt",
    "/..%2fsecret.txt",
    "/..%5csecret.txt",
    "/desk/../../secret.txt",
    "/_headers",
    "//secret.txt",
    "/%ff",
  ]) {
    const { status, body } = await get(address);
    assert.deepEqual([status, body], [404, "not here"], address);
  }
});

test("only this computer can reach a server of ours", async () => {
  // Without a host, Node listens on every network, the Wi-Fi too. Anyone nearby could then read along.
  assert.match(server.address().address, /^(::1|127\.0\.0\.1)$/);
  let servers = 0;
  for (const part of ["tests", "tools", "worker", "examples"]) {
    for (const file of (await filesIn(inRoot(part))).filter(
      (name) => /\.m?js$/.test(name) && !name.includes("node_modules/"),
    )) {
      const text = readFileSync(inRoot(part, file), "utf8");
      if (!text.includes("createServer(")) continue;
      for (const [call] of text.matchAll(/\.listen\(.*/g)) {
        servers += 1;
        assert.match(
          call,
          /"(localhost|127\.0\.0\.1)"/,
          `${part}/${file} starts a server that others can reach. Give listen() the host "localhost".`,
        );
      }
    }
  }
  assert.ok(servers > 5, `found ${servers}`);
});

test("a port that is taken is named in plain words", async () => {
  const { port } = server.address();
  await assert.rejects(serveSite(folder, port), {
    message: `Another program already uses port ${port}, perhaps an earlier run of this one. Close it and try again.`,
  });
});

test("it only reads", async () => {
  assert.deepEqual([(await get("/", "HEAD")).status, (await get("/", "HEAD")).body], [200, ""]);
  assert.equal((await get("/", "POST")).status, 405);
});
