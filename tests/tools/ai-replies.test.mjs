// The replies of an AI that the research keeps, so that a visit that was cut short goes on without asking twice.
// The page is only played here, and a server on this computer stands in for the AI.

import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, beforeEach, test } from "node:test";
import { connect, openReplies } from "../../research/ai_replies.mjs";

const chunk = (delta, end = null) => `data: ${JSON.stringify({ choices: [{ delta, finish_reason: end }] })}\n\n`;
const HELLO = `${chunk({ content: "Hello" })}${chunk({}, "stop")}data: [DONE]\n\n`;
let home, server, address, seen, say;

before(async () => {
  home = mkdtempSync(path.join(tmpdir(), "ai-replies-test-"));
  server = createServer(async (request, answer) => {
    let text = "";
    for await (const part of request) text += part;
    seen.push(JSON.parse(text));
    say(answer);
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  address = `http://127.0.0.1:${server.address().port}/v1/chat/completions`;
});
beforeEach(() => {
  seen = [];
  say = streams(HELLO);
});
after(() => {
  server.closeAllConnections();
  server.close();
  rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

const streams = (text) => (answer) => answer.writeHead(200, { "Content-Type": "text/event-stream" }).end(text);
const refuses = (status, message) => (answer) => {
  answer.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify({ error: { message } }));
};

/** As much of a browser's page as connect() needs. `says` sends something to the AI and gives what the page gets back. */
async function openPage(visit, replies) {
  let handler;
  const calls = await connect(
    {
      route: async (where, then) => {
        handler = then;
      },
    },
    address,
    visit,
    replies,
  );
  const says = async (content) => {
    let got;
    await handler({
      request: () => ({ postDataJSON: () => ({ model: "m", messages: [{ role: "user", content }], stream: true }) }),
      fetch: async ({ postData }) => {
        const response = await fetch(address, { method: "POST", body: postData });
        return {
          status: () => response.status,
          headers: () => Object.fromEntries(response.headers),
          text: () => response.text(),
        };
      },
      fulfill: async (what) => {
        got = what;
      },
    });
    return got;
  };
  return { calls, says };
}

test("the page gets what the AI has streamed, and no reply can become endless", async () => {
  const { calls, says } = await openPage("1 1", await openReplies());
  const got = await says("Hi");
  assert.deepEqual([got.status, got.contentType, got.body], [200, "text/event-stream", HELLO]);
  assert.equal(seen[0].max_completion_tokens, 4000);
  assert.deepEqual(calls.asked, [{ model: "m", messages: [{ role: "user", content: "Hi" }], stream: true }]);
  assert.deepEqual([calls.ended, calls.broken, calls.no], [[], null, null]);
});

test("a visit that starts again asks nothing twice, also after the program has stopped", async () => {
  const file = path.join(home, "again.log");
  const first = await openPage("1 1", await openReplies(file));
  await first.says("Hi");
  await first.says("Hi");
  await first.says("And now?");
  assert.equal(seen.length, 3);

  say = streams(`${chunk({ content: "Something else" })}${chunk({}, "stop")}`);
  const later = await openPage("1 1", await openReplies(file));
  for (const words of ["Hi", "Hi", "And now?"]) assert.equal((await later.says(words)).body, HELLO);
  assert.equal(seen.length, 3);
  assert.match((await later.says("Hi")).body, /Something else/); // a third time is new
  await later.says('{"requestId":"330f63de-e034-4b30-b405-3ca6e195ddda:0"}');
  await (await openPage("1 1", await openReplies(file))).says('{"requestId":"525b2c9a-b4aa-46f7-9458-b7a8c1d2e3f4:0"}');
  assert.equal(seen.length, 5); // such a number is another one each time, and the question is the same
  const other = await openPage("1 2", await openReplies(file)); // and so is another visitor
  assert.match((await other.says("Hi")).body, /Something else/);
  assert.equal(seen.length, 6);
});

test("what is kept of a visit goes when the visit is over", async () => {
  const file = path.join(home, "over.log"),
    replies = await openReplies(file);
  for (const visit of ["1 1", "1 2"]) await (await openPage(visit, replies)).says("Hi");
  replies.over("1 1");
  await replies.close();
  assert.equal(readFileSync(file, "utf8").trim().split("\n").length, 2);
  const next = await openReplies(file, new Set(["1 1"]));
  assert.deepEqual([next.of("1 1").length, next.of("1 2").length], [0, 1]);
  next.over("1 2");
  await next.close();
  assert.equal(existsSync(file), false);
});

test("a reply that broke off, a busy server and one that is gone end the visit, and nothing is kept", async () => {
  const broken = {
    "Its reply broke off.": streams(chunk({ content: "Hel" })),
    "429: Too many.": refuses(429, "Too many."),
    "529: Overloaded": refuses(529, "Overloaded"),
    "503: Nobody answers there.": (answer) => answer.destroy(),
  };
  for (const [why, how] of Object.entries(broken)) {
    const replies = await openReplies(),
      { calls, says } = await openPage("1 1", replies);
    say = how;
    await says("Hi");
    assert.deepEqual([calls.broken, calls.no, replies.of("1 1")], [why, null, []]);

    say = streams(HELLO); // it is back, but this visit starts again, so nothing more is asked for it
    const before = seen.length;
    assert.deepEqual([(await says("Hi")).status, seen.length, replies.of("1 1")], [503, before, []]);
  }
});

test("a server that says no is quoted, and nothing is kept", async () => {
  say = refuses(402, "The limit of $5 is reached.");
  const replies = await openReplies(),
    { calls, says } = await openPage("1 1", replies);
  assert.equal((await says("Hi")).status, 402);
  assert.deepEqual([calls.broken, calls.no, replies.of("1 1")], [null, "402: The limit of $5 is reached.", []]);
});

test("a reply that was cut off or held back is a reply, and the visit says so", async () => {
  const { calls, says } = await openPage("1 1", await openReplies());
  say = streams(`${chunk({ content: "About" })}${chunk({}, "length")}`);
  await says("Hi");
  say = streams(chunk({}, "content_filter"));
  await says("And now?");
  say = streams(chunk({ tool_calls: [{ index: 0 }] }, "tool_calls"));
  await says("Please ask them.");
  assert.deepEqual([calls.ended, calls.broken, calls.no], [["length", "content_filter"], null, null]);
});
