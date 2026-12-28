// The door that adds a key to the live test's calls, against a stand-in for the company.
import assert from "node:assert/strict";
import { createServer, request } from "node:http";
import { after, before, test } from "node:test";
import { openDoor, readPrice } from "./with-key.mjs";

const KEY = "sk-stand-in-0123456789abcdefghij";
const PAGE = { Origin: "http://localhost:8100", "Content-Type": "application/json" };
let company;
let seen;
let say; // how the stand-in answers: (body, answer) => void

const streamed = (body, answer) => {
  answer.writeHead(200, { "Content-Type": "text/event-stream" });
  answer.write('data: {"model":"m","choices":[{"delta":{"content":"Hello"}}]}\n\n');
  answer.end(
    'data: {"choices":[],"usage":{"prompt_tokens":1000,"completion_tokens":500,"completion_tokens_details":{"x":1}}}\n\ndata: [DONE]\n\n',
  );
};

before(async () => {
  company = createServer(async (asked, answer) => {
    let text = "";
    for await (const part of asked) text += part;
    seen = { url: asked.url, headers: asked.headers, body: JSON.parse(text) };
    say(seen.body, answer);
  });
  await new Promise((ready) => company.listen(0, "127.0.0.1", ready));
});
after(() => {
  company.closeAllConnections();
  company.close();
});

async function withDoor(options, use) {
  say = streamed;
  seen = undefined;
  const door = await openDoor({
    key: KEY,
    to: `http://127.0.0.1:${company.address().port}/v1`,
    prices: new Map([readPrice("m=2/10")]),
    most: 1,
    port: 0,
    ...options,
  });
  const call = (body = { model: "m", stream: true, messages: [] }, headers = PAGE) =>
    fetch(`http://127.0.0.1:${door.port}/v1/chat/completions`, { method: "POST", headers, body: JSON.stringify(body) });
  try {
    await use({ door, call });
  } finally {
    await door.close();
  }
}

test("it adds the key, passes the reply on, and counts what it cost", async () => {
  await withDoor({}, async ({ door, call }) => {
    const reply = await call(undefined, { ...PAGE, Authorization: "Bearer from-the-page" });
    const text = await reply.text();
    assert.match(text, /Hello/);
    assert.equal(seen.headers.authorization, `Bearer ${KEY}`);
    assert.equal(seen.headers.origin, undefined);
    assert.deepEqual(seen.body.stream_options, { include_usage: true });
    assert.equal(reply.headers.get("access-control-allow-origin"), "http://localhost:8100");
    assert.equal(door.spent.calls, 1);
    assert.ok(Math.abs(door.spent.dollars - 0.007) < 1e-9);
  });
});

test("it stops at the limit", async () => {
  await withDoor({ most: 0.01 }, async ({ door, call }) => {
    assert.equal((await call()).status, 200);
    assert.equal((await call()).status, 200);
    const third = await call();
    assert.equal(third.status, 402);
    assert.match(await third.text(), /limit of \$0\.01/);
    assert.equal(door.spent.calls, 2);
  });
});

test("it refuses models without a price, other sites, other hosts and other addresses", async () => {
  await withDoor({}, async ({ door, call }) => {
    assert.equal((await call({ model: "dear", messages: [] })).status, 400);
    assert.equal((await call(undefined, { ...PAGE, Origin: "https://example.com" })).status, 403);
    assert.equal((await call(undefined, { ...PAGE, Origin: "http://localhost.example.com" })).status, 403);
    assert.equal((await fetch(`http://127.0.0.1:${door.port}/v1/messages`)).status, 404);
    const status = await new Promise((done) =>
      request(
        { port: door.port, host: "127.0.0.1", path: "/v1/models", headers: { Host: "evil.example" } },
        (answer) => {
          answer.resume();
          done(answer.statusCode);
        },
      ).end(),
    );
    assert.equal(status, 403);
    assert.equal(seen, undefined);
  });
});

test("a reply that repeats the key is cleaned", async () => {
  await withDoor({}, async ({ door, call }) => {
    say = (_, answer) => {
      answer.writeHead(401, { "Content-Type": "application/json" });
      answer.end(`{"error":"bad key ${KEY}"}`);
    };
    const reply = await call();
    assert.equal(reply.status, 401);
    assert.equal(await reply.text(), '{"error":"bad key [key]"}');
    assert.equal(door.spent.calls, 0);
  });
});

test("a reply that breaks off is still paid for", async () => {
  await withDoor({}, async ({ door, call }) => {
    say = (_, answer) => {
      answer.writeHead(200, { "Content-Type": "text/event-stream" });
      answer.write("data: {}\n\n".repeat(40));
      setTimeout(() => answer.destroy(), 50);
    };
    await call()
      .then((reply) => reply.text())
      .catch(() => {});
    for (let i = 0; i < 40 && door.spent.calls === 0; i += 1) await new Promise((done) => setTimeout(done, 25));
    assert.equal(door.spent.calls, 1);
    assert.ok(door.spent.dollars > 0);
  });
});

test("it lists the models it may use, and a price must be a price", async () => {
  await withDoor({}, async ({ door }) => {
    assert.deepEqual(await (await fetch(`http://127.0.0.1:${door.port}/v1/models`)).json(), { data: [{ id: "m" }] });
  });
  assert.deepEqual(readPrice("claude-haiku-5-5=0.1/0.5"), ["claude-haiku-5-5", { in: 0.1, out: 0.5 }]);
  for (const wrong of ["m", "m=4", "m=4/", "=4/20", "m=a/b"]) assert.throws(() => readPrice(wrong), /Not a price/);
});
