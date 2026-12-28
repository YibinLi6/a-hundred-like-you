// The recovery desk, asked by an assistant. Its bridge keeps its cards where the one of the evidence desk does, so it
// has a test file of its own.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { openBridge } from "../agents/helpers/bridge.mjs";
import { openServer } from "./helper.mjs";

const ABOUT = [
  { about: "When can I drive after a new hip?" },
  { about: "What should somebody who lives alone get ready before a new knee?" }, // the example in its description
  { about: "I live alone. What do I need at home?", joint: "knee" },
  { about: "There are stairs at home.", joint: "hip" },
  { about: "How do I get ready for a new knee?", ask_back: "stairs" },
  { about: "My wound is red and leaks after my new hip" },
];

let server, wanted;
before(async () => {
  const real = globalThis.fetch,
    desk = await openBridge("recovery");
  wanted = [];
  for (const { about, joint, ask_back: back } of ABOUT) {
    const reply = JSON.stringify(await desk.ask(about, { joint, back }));
    wanted.push(JSON.parse(reply.replaceAll(desk.home, "http://recovery.test/")));
  }
  globalThis.fetch = real;
  server = await openServer();
});
after(() => server.close());

test("first_weeks answers with the desk's own replies, and ends with its question", async () => {
  let asked = 0;
  for (const [at, input] of ABOUT.entries()) {
    const { isError, content, structuredContent: parts } = await server.call("first_weeks", input),
      { replies, question } = wanted[at];
    assert.equal(isError, false);
    assert.equal(content[0].text, [...replies, ...(question ? [question] : [])].join("\n\n"), input.about);
    assert.equal(parts.question, question);
    if (question) asked++;
  }
  assert.ok(asked > 0, "one of them brings a question back");
});

test("a desk that can't be reached is no reason to invent advice, and a later call finds it again", async () => {
  const other = await openServer();
  other.world?.break("recovery.test", "no network");
  if (!other.world) return other.close();
  const { isError, content } = await other.call("first_weeks", ABOUT[0]);
  assert.ok(isError);
  assert.match(content[0].text, /^I have no answer from A Hundred Like You\./);
  other.world.repair();
  assert.equal((await other.call("first_weeks", ABOUT[0])).content[0].text.includes("6 weeks"), true);
  await other.close();
});
