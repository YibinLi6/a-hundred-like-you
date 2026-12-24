// A website that keeps the visitor waiting. We give up on it after a few seconds, and then nothing of it may stay
// behind on our page. Whole turns in Node, with clocks that run a hundred times as fast.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { close, frames, model, openPage, overBridges, putOnline } from "../agents/helpers/web.mjs";
import { keeper } from "./helpers/keeper.mjs";

after(close);

const NO_ANSWER = /^Sow Clock did not answer/, usual = globalThis.setTimeout;
const pause = (time) => new Promise((resolve) => { usual(resolve, time); });
const hurry = (t) => t.mock.method(globalThis, "setTimeout", (work, ms = 0, ...more) => usual(work, ms / 100, ...more));

/** Its AI uses every tool that it is offered, and tells about beans when it has read something. */
model.when("What does your catalog say", ({ tools, last }) => {
  if (last.role === "tool") return { text: JSON.parse(last.content).status === "succeeded" ? "In June you can sow beans." : "" };
  return { calls: tools.map((tool) => ({ tool, input: { about: "beans" } })) };
});

test("when its answer never comes, its hidden page goes, and nothing more is done for it", async (t) => {
  putOnline(keeper());
  const { agents, said } = await openPage();
  await said("What can I sow in June?"); // so that its files are here, and only its answer is missing
  hurry(t);
  putOnline(keeper({ execute: "() => new Promise(() => {})" }));
  const before = overBridges.length, { text } = await said("What can I sow in June?");
  assert.match(text, NO_ANSWER);
  assert.equal(overBridges.length, before + 1, "it was at work");
  assert.equal(frames.size, 0);
  const calls = agents.log.length;
  await pause(400); // 40 seconds for the page
  assert.deepEqual([frames.size, agents.log.length], [0, calls]);
  putOnline(keeper());
  assert.match((await said("What can I sow in June?")).text, /In June you can sow beans\.$/, "the next question can ask it again");
  assert.equal(frames.size, 0);
});

test("files that come too late don't bring its hidden page back", async (t) => {
  hurry(t);
  putOnline(keeper());
  const online = globalThis.fetch, came = [];
  t.mock.method(globalThis, "fetch", async (address, options) => {
    if (!String(address).endsWith("sow_clock.network.json")) return online(address, options);
    await pause(150); // 15 seconds for the page
    came.push(frames.size);
    return online(address, options);
  });
  let most = 0;
  const watch = setInterval(() => { most = Math.max(most, [...frames].filter(({ src }) => src.includes("sow-clock")).length); }, 1);
  t.after(() => clearInterval(watch));
  const { said } = await openPage();
  assert.match((await said("What can I sow in June?")).text, NO_ANSWER);
  assert.deepEqual(came, [], "we had given up before they came");
  await pause(400);
  assert.deepEqual([came, most], [[0], 0]);
});
