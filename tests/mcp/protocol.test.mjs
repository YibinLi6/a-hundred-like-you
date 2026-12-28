// The Model Context Protocol, in its newest revision and in those that many clients still speak.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { ADDRESS, NEWEST, OLDER, openServer, request, requestNow } from "./helper.mjs";

let server;
before(async () => {
  server = await openServer();
});
after(() => server.close());

const NAMES = ["people_like", "find_evidence", "first_weeks"];
const codeOf = ({ body }) => body.error?.code;

test("a client of each older revision shakes hands, and gets the tools", async () => {
  for (const protocolVersion of OLDER) {
    const hello = request("initialize", {
      protocolVersion,
      capabilities: {},
      clientInfo: { name: "test", version: "1" },
    });
    const { status, headers, body } = await server.send(hello);
    assert.equal(status, 200);
    assert.equal(headers.get("content-type"), "application/json");
    assert.equal(headers.get("mcp-session-id"), null, "there are no sessions");
    assert.equal(body.id, 1);
    assert.equal(body.result.protocolVersion, protocolVersion);
    assert.deepEqual(body.result.capabilities, { tools: {} });
    assert.equal(body.result.serverInfo.name, "a-hundred-like-you");
    assert.match(body.result.instructions, /keeps and logs nothing/);

    const options = { headers: { "MCP-Protocol-Version": protocolVersion } };
    const ready = await server.send({ jsonrpc: "2.0", method: "notifications/initialized" }, options);
    assert.deepEqual([ready.status, ready.body], [202, null]);
    const list = await server.send(request("tools/list"), options);
    assert.deepEqual(
      list.body.result.tools.map(({ name }) => name),
      NAMES,
    );
    assert.deepEqual((await server.send(request("ping"), options)).body, { jsonrpc: "2.0", id: 1, result: {} });
  }
  const { body } = await server.send(request("initialize", { protocolVersion: "1999-01-01", capabilities: {} }));
  assert.equal(body.result.protocolVersion, OLDER[0], "an unknown one hears the newest that begins with a handshake");
});

test("a client of the newest revision asks at once, and hears who answers", async () => {
  const { status, body } = await server.send(requestNow("server/discover"), { now: true });
  assert.equal(status, 200);
  const { resultType, supportedVersions, capabilities, ttlMs, cacheScope, instructions, _meta } = body.result;
  assert.deepEqual([resultType, supportedVersions, capabilities], ["complete", [NEWEST], { tools: {} }]);
  assert.ok(Number.isInteger(ttlMs) && cacheScope === "public" && instructions);
  assert.equal(_meta["io.modelcontextprotocol/serverInfo"].title, "A Hundred Like You");

  const list = (await server.send(requestNow("tools/list"), { now: true })).body.result;
  assert.deepEqual(
    list.tools.map(({ name }) => name),
    NAMES,
  );
  assert.ok(list.resultType === "complete" && list.ttlMs === ttlMs);
  for (const method of ["initialize", "ping", "resources/list", "toString", "constructor"]) {
    const gone = await server.send(requestNow(method), { now: true });
    assert.deepEqual([gone.status, codeOf(gone), gone.body.id], [404, -32601, 1], method);
  }
});

test("in the newest revision the headers have to say what the message says", async () => {
  const list = requestNow("tools/list"),
    call = requestNow("tools/call", { name: "first_weeks", arguments: {} });
  const wrong = [
    [list, { "Mcp-Method": "tools/call" }],
    [list, { "Mcp-Method": "" }],
    [list, { "MCP-Protocol-Version": "2025-11-25" }],
    [call, { "Mcp-Name": "find_evidence" }],
    [call, { "Mcp-Name": "=?base64?%%%?=" }],
  ];
  for (const [message, headers] of wrong) {
    const answer = await server.send(message, { now: true, headers });
    assert.deepEqual([answer.status, codeOf(answer), answer.body.id], [400, -32020, 1], JSON.stringify(headers));
  }
  const packed = await server.send(call, { now: true, headers: { "Mcp-Name": `=?base64?${btoa("first_weeks")}?=` } });
  assert.equal(packed.status, 200);

  for (const missing of ["protocolVersion", "clientCapabilities"]) {
    const message = requestNow("tools/list");
    delete message.params._meta[`io.modelcontextprotocol/${missing}`];
    const answer = await server.send(message, { now: true });
    assert.deepEqual([answer.status, codeOf(answer)], [400, -32602], missing);
  }
});

test("a call that names no tool lacks a parameter, whatever its headers say", async () => {
  for (const headers of [{}, { "Mcp-Name": "find_evidence" }]) {
    const answer = await server.send(requestNow("tools/call", { arguments: {} }), { now: true, headers });
    assert.deepEqual([answer.status, codeOf(answer), answer.body.id], [400, -32602, 1]);
  }
});

test("a revision that nobody here knows is refused, with those that we do", async () => {
  const now = await server.send(requestNow("tools/list", {}, "2099-01-01"), { now: true });
  assert.deepEqual([now.status, codeOf(now)], [400, -32022]);
  assert.deepEqual(now.body.error.data, { supported: [NEWEST], requested: "2099-01-01" });
  const before = await server.send(request("tools/list"), { headers: { "MCP-Protocol-Version": "2099-01-01" } });
  assert.deepEqual([before.status, codeOf(before)], [400, -32022]);
  assert.deepEqual(before.body.error.data.supported, [NEWEST, ...OLDER]);
});

test("what is not a message is refused, and says why", async () => {
  const cases = [
    ["{", 400, -32700],
    ["null", 400, -32600],
    ['"hello"', 400, -32600],
    [{ id: 1, method: "ping" }, 400, -32600],
    [{ jsonrpc: "2.0", id: 1 }, 400, -32600],
    [{ jsonrpc: "2.0", id: null, method: "ping" }, 400, -32600],
    [{ jsonrpc: "2.0", id: 1.5, method: "ping" }, 400, -32600],
    [{ jsonrpc: "2.0", id: 1, method: "ping", params: [] }, 400, -32602],
    [request("ping", { padding: "x".repeat(65 * 1024) }), 413, -32600],
    [request("resources/list"), 200, -32601],
    [request("__proto__"), 200, -32601],
    [request("tools/call", { name: "nobody" }), 200, -32602],
    [request("tools/call"), 200, -32602],
  ];
  for (const [message, status, code] of cases) {
    const answer = await server.send(message),
      which = JSON.stringify(message).slice(0, 80);
    assert.deepEqual([answer.status, codeOf(answer)], [status, code], which);
    assert.ok(answer.body.error.message.length > 10, which);
  }
  const noJson = await server.send("a=1", { headers: { "Content-Type": "application/x-www-form-urlencoded" } });
  assert.equal(noJson.status, 415);
});

test("whatever wants no answer gets none", async () => {
  for (const message of [
    { jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: 1 } },
    { jsonrpc: "2.0", method: "notifications/nobody-knows-this" },
    { jsonrpc: "2.0", id: 7, result: {} },
    { jsonrpc: "2.0", id: 7, error: { code: 1, message: "no" } },
  ]) {
    const { status, body } = await server.send(message);
    assert.deepEqual([status, body], [202, null], JSON.stringify(message));
  }
  const { status, body } = await server.send({ jsonrpc: "2.0", method: "notifications/initialized", params: [] });
  assert.deepEqual([status, body.error.code, "id" in body], [400, -32602, false], "one that nobody can read");
});

test("one POST has one message, in every revision", async () => {
  for (const version of [NEWEST, ...OLDER]) {
    const several = await server.send([request("ping")], { headers: { "MCP-Protocol-Version": version } });
    assert.deepEqual([several.status, codeOf(several)], [400, -32600], version);
  }
});

test("a page of any website may ask, with any header, and there is no stream", async () => {
  const before = await server.fetch(ADDRESS, {
    method: "OPTIONS",
    headers: { Origin: "https://garden.test", "Access-Control-Request-Headers": "mcp-protocol-version,content-type" },
  });
  assert.equal(before.status, 204);
  assert.equal(before.headers.get("access-control-allow-origin"), "*");
  assert.equal(before.headers.get("access-control-allow-headers"), "*");
  assert.match(before.headers.get("access-control-allow-methods"), /POST/);
  const { headers } = await server.send(request("ping"), { headers: { Origin: "https://garden.test" } });
  assert.equal(headers.get("access-control-allow-origin"), "*");
  assert.equal(headers.get("access-control-allow-credentials"), null);
  assert.equal(headers.get("cache-control"), "no-store");

  for (const method of ["GET", "DELETE", "PUT"]) {
    const refused = await server.fetch(ADDRESS, { method, headers: { Accept: "text/event-stream" } });
    assert.deepEqual([refused.status, refused.headers.get("allow")], [405, "POST, OPTIONS"], method);
  }
  const person = await server.fetch(ADDRESS, { headers: { Accept: "text/html,*/*" } });
  assert.deepEqual([person.status, person.headers.get("location")], [303, "/"]);
  assert.equal(await (await server.fetch("http://ask.test/css/ask.css")).text(), "the file /css/ask.css");
});
