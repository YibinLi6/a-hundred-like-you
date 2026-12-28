// The relay on this computer, from worker/dev.mjs, with a model that a test plays.

import assert from "node:assert/strict";
import { createServer, request } from "node:http";
import { after, before, test } from "node:test";
import { serveRelay } from "../../worker/dev.mjs";
import { ORIGIN, ask } from "./fake.js";

let model, relay;
let answer = () => {}; // what the model does with a request
before(async () => {
  // If a name pattern leaves out every test here, `after` runs before this is done. Then nobody closes the servers.
  model = createServer((incoming, outgoing) => answer(outgoing)).unref();
  await new Promise((resolve) => model.listen(0, "localhost", resolve));
  relay = (await serveRelay({ port: 0, origin: ORIGIN, modelUrl: `http://localhost:${model.address().port}` })).unref();
});
after(() => {
  for (const server of [relay, model]) {
    server?.closeAllConnections();
    server?.close();
  }
});

const send = (path, options) =>
  request({ host: "127.0.0.1", port: relay.address().port, path, signal: AbortSignal.timeout(5000), ...options });

test("a request that no browser can send is refused, and the relay goes on", async () => {
  const statusOf = (path, method) =>
    new Promise((resolve, reject) => {
      send(path, { method })
        .on("response", (response) => resolve(response.resume().statusCode))
        .on("error", reject)
        .end();
    });
  assert.equal(await statusOf("//", "GET"), 400);
  assert.equal(await statusOf("/health", "TRACE"), 400);
  assert.equal(await statusOf("/health", "GET"), 200);
});

test("a visitor who leaves before the first word stops the model, too", async () => {
  const asked = new Promise((resolve) => {
    answer = resolve;
  });
  const visitor = send("/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: ORIGIN },
  });
  visitor.on("error", () => {}).end(JSON.stringify(ask()));
  const reply = await asked,
    closed = new Promise((resolve) => {
      reply.on("close", () => resolve("the model may stop"));
    });
  visitor.destroy();
  await new Promise((resolve) => {
    setTimeout(resolve, 100);
  }); // the relay hears of it
  reply.write('data: {"choices":[{"delta":{"content":"Well"}}]}\n\n'); // and nothing after it
  assert.equal(
    await Promise.race([
      closed,
      new Promise((resolve) => {
        setTimeout(resolve, 2000, "the model has to go on");
      }),
    ]),
    "the model may stop",
  );
});
