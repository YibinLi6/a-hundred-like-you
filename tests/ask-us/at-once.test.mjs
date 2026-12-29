// at-once.mjs with a stand-in for the model: what reaches it, and what is counted. No AI is asked here.

import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { readJson } from "../../tools/files.mjs";
import { countsOf, FOUR, ONE, tryLines } from "./at-once.mjs";
import { keep } from "./helpers/record.mjs";
import { FOR_US, FOUR_PLACES, NOT_FOR_US } from "./messages.mjs";
import { QUESTIONS } from "./questions.mjs";

const ALL = [...FOR_US, ...NOT_FOR_US, ...FOUR_PLACES],
  PLACES = ["people_like", "evidence", "recovery", "rrf_desk"];

/**
 * Tries the lines on a model that does what `answer` says.
 *
 * :param answer: gets a visitor's message and how many came before it. It returns { calls }, the tools that the model calls,
 *   { status } for a server that refuses, or { ends: null } for a reply that breaks off
 * :return: { done, bodies }: what tryLines returns, and every request that reached the server
 */
async function tryOn(answer) {
  const bodies = [];
  const server = createServer(async (request, response) => {
    const parts = [];
    for await (const part of request) parts.push(part);
    const body = JSON.parse(Buffer.concat(parts).toString("utf8"));
    bodies.push(body);
    const { calls = [], status = 200, ends = "stop" } = answer(body.messages.at(-1).content, bodies.length - 1);
    const call = (name, index) => ({
      index,
      id: `call-${index}`,
      type: "function",
      function: { name, arguments: "{}" },
    });
    const chunk = (delta, finish_reason = null) =>
      `data: ${JSON.stringify({ choices: [{ index: 0, delta, finish_reason }] })}\n\n`;
    response.writeHead(status, { "Content-Type": "text/event-stream" });
    const said = calls.length ? { tool_calls: calls.map(call) } : { content: "Hello." };
    response.end(status === 200 ? chunk(said) + chunk({}, ends) : "");
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  const url = `http://127.0.0.1:${server.address().port}/v1`;
  try {
    return { done: await tryLines({ url, model: "nobody", parallel: 8, wait: 1 }), bodies };
  } finally {
    server.closeAllConnections();
    await new Promise((closed) => server.close(closed));
  }
}
const counted = ({ done }) => {
  const { when, ...counts } = countsOf(done);
  return counts;
};
const rightPlace = (say) => ({ calls: [ALL.find((message) => message.say === say).to].filter(Boolean) });

test("a model gets the lines as they stand on the page, in the message and with the tools that the toolkit makes", async () => {
  const { bodies } = await tryOn(() => ({}));
  assert.deepEqual(new Set(bodies.map(({ messages }) => messages[1].content)), new Set(ALL.map(({ say }) => say)));
  for (const {
    messages: [system, user, ...more],
    tools,
    ...rest
  } of bodies) {
    const asksFour = FOUR_PLACES.some(({ say }) => say === user.content),
      site = asksFour ? FOUR : ONE;
    const places = asksFour ? PLACES : ["people_like"];
    assert.deepEqual([rest, more, user.role], [{ model: "nobody", stream: true, tool_choice: "auto" }, [], "user"]);
    assert.ok(system.content.includes(`\n${site.lines}\n`), system.content);
    assert.match(system.content, /^You are the assistant on the Green Lane Walking Group website\./);
    assert.match(system.content, /\nPartner tools ask another site's assistant/);
    assert.doesNotMatch(system.content, /\{\w+\}/, "nothing is left to be filled in");
    assert.deepEqual(
      tools.map((tool) => tool.function.name),
      ["website_list_walks", ...places],
    );
    for (const place of places)
      assert.match(site.lines, new RegExp(`\\bcall ${place}\\b`), "the lines say when to call each");
    assert.match(tools[1].function.description, /^Hand off to the A Hundred Like You network\./);
  }
});

test("a model that does what the lines say has everything right, and one that always asks us only what is for us", async () => {
  assert.deepEqual(counted(await tryOn(rightPlace)), {
    forUs: { messages: 12, right: 12 },
    notForUs: { messages: 10, right: 10 },
    fourPlaces: { messages: 16, right: 16 },
    wrong: {},
  });
  const { wrong, ...always } = counted(await tryOn(() => ({ calls: ["people_like"] })));
  assert.deepEqual([always.forUs.right, always.notForUs.right, always.fourPlaces.right], [12, 0, 4]);
  assert.deepEqual(
    [Object.keys(wrong).length, wrong["old labrador"], wrong["car keys back"]],
    [22, "people_like", "people_like"],
  );
});

test("asking a second place as well is wrong, and what the group looks up on its own site doesn't matter", async () => {
  const both = counted(await tryOn(() => ({ calls: ["evidence", "recovery"] })));
  assert.deepEqual([both.fourPlaces.right, both.wrong["car keys back"]], [0, "evidence and recovery"]);
  const own = counted(await tryOn((say) => ({ calls: ["website_list_walks", ...rightPlace(say).calls] })));
  assert.deepEqual(own.wrong, {});
  const silent = counted(await tryOn(() => ({})));
  assert.deepEqual([silent.notForUs.right, silent.wrong["train set on carpet"]], [10, "nobody"]);
});

test("a busy server and a reply that broke off are tried again, and a server that says no ends it", async () => {
  for (const fault of [{ status: 503 }, { ends: null }]) {
    const { bodies, done } = await tryOn((say, before) => (before === 3 ? fault : rightPlace(say)));
    assert.deepEqual([bodies.length, countsOf(done).wrong], [39, {}]);
  }
  await assert.rejects(tryOn(() => ({ status: 402 })));
});

test("the record keeps what both tests counted about a model", async () => {
  const folder = await mkdtemp(path.join(tmpdir(), "record-")),
    file = path.join(folder, "results.json");
  try {
    await keep("Some model", { asked: 60, right: 50 }, file);
    await keep("Some model", { atOnce: { right: 1 } }, file);
    await keep("Some model", { asked: 60, right: 51 }, file);
    assert.deepEqual(await readJson(file), { "Some model": { asked: 60, right: 51, atOnce: { right: 1 } } });
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
});

test("the messages are none of those in the lines or in the other test, and every place gets four", () => {
  assert.deepEqual(
    [FOR_US, NOT_FOR_US, FOUR_PLACES].map((messages) => messages.length),
    [12, 10, 16],
  );
  assert.equal(new Set(ALL.map(({ name }) => name)).size, ALL.length, "each has a name of its own in the record");
  for (const place of PLACES) assert.equal(FOUR_PLACES.filter(({ to }) => to === place).length, 4, place);
  for (const { say } of ALL)
    assert.ok(!FOUR.lines.includes(say) && !QUESTIONS.some((question) => question.say === say), say);
});
