// A website that keeps the visitor waiting. We give up on it after a few seconds, and then nothing of it may stay
// behind on our page. Whole turns in Node, with clocks that run twenty times as fast.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { askAgents, close, frames, model, openPage, overBridges, putOnline } from "../agents/helpers/web.mjs";
import { keeper } from "./helpers/keeper.mjs";

askAgents();
after(close);

const NO_ANSWER = /^Sow Clock did not answer/,
  usual = globalThis.setTimeout;
const pause = (time) =>
  new Promise((resolve) => {
    usual(resolve, time);
  });
/** :param isTime: our limits of some seconds don't run out before it is true, however long a busy computer takes to get there */
const hurry = (t, isTime = () => true) =>
  t.mock.method(globalThis, "setTimeout", (work, ms = 0, ...more) => {
    const timer = usual(() => {
      if (ms < 1_000 || isTime()) work(...more);
      else timer.refresh();
    }, ms / 20);
    return timer;
  }).mock;

/** Its AI uses every tool that it is offered, and tells about beans when it has read something. */
model.when("What does your catalog say", ({ tools, last }) => {
  if (last.role === "tool")
    return { text: JSON.parse(last.content).status === "succeeded" ? "In June you can sow beans." : "" };
  return { calls: tools.map((tool) => ({ tool, input: { about: "beans" } })) };
});

test(
  "when its answer never comes, its hidden page goes, and nothing more is done for it",
  { timeout: 60_000 },
  async (t) => {
    putOnline(keeper());
    const { agents, said } = await openPage();
    await said("What can I sow in June?"); // so that its files are here, and only its answer is missing
    const before = overBridges.length,
      clock = hurry(t, () => overBridges.length > before);
    putOnline(keeper({ execute: "() => new Promise(() => {})" }));
    const { text } = await said("What can I sow in June?");
    assert.match(text, NO_ANSWER);
    assert.equal(overBridges.length, before + 1, "it was at work");
    assert.equal(frames.size, 0);
    const calls = agents.log.length;
    await pause(2000); // 40 seconds for the page
    assert.deepEqual([frames.size, agents.log.length], [0, calls]);
    clock.restore(); // on a busy computer an honest answer needs its time
    putOnline(keeper());
    assert.match(
      (await said("What can I sow in June?")).text,
      /In June you can sow beans\.$/,
      "the next question can ask it again",
    );
    assert.equal(frames.size, 0);
  },
);

test("files that come too late don't bring its hidden page back", async (t) => {
  hurry(t);
  putOnline(keeper());
  const online = globalThis.fetch,
    came = [];
  t.mock.method(globalThis, "fetch", async (address, options) => {
    if (!String(address).endsWith("sow_clock.network.json")) return online(address, options);
    await pause(750); // 15 seconds for the page
    came.push(frames.size);
    return online(address, options);
  });
  let most = 0;
  const watch = setInterval(() => {
    most = Math.max(most, [...frames].filter(({ src }) => src.includes("sow-clock")).length);
  }, 1);
  t.after(() => clearInterval(watch));
  const { said } = await openPage();
  assert.match((await said("What can I sow in June?")).text, NO_ANSWER);
  assert.deepEqual(came, [], "we had given up before they came");
  await pause(1000);
  assert.deepEqual([came, most], [[0], 0]);
});

const TOO_MUCH =
  "Sow Clock wanted more of the AI than a question is worth, so I stopped it. You can open its page yourself.";
/** A website with so many agents, each with instructions of this length, and all of them ask each other. */
const crowded = ({ agents, length }) =>
  keeper({
    own: (network) => {
      const names = Array.from({ length: agents - 1 }, (_, i) => `helper_${i}`),
        [{ function: its }, look] = network.tools,
        instructions = "Sow beans after the last frost. ".repeat(length / 32);
      network.tools = [
        { name: "gardener", instructions, function: its, tools: names },
        ...names.map((name, i) => ({
          name,
          instructions,
          function: its,
          tools: [...names.slice(i + 1, i + 5), look.name],
        })),
        look,
      ];
    },
  });
const theirCalls = ({ log }) => log.filter(({ kind, site }) => kind === "model" && site === "wbavon.github.io");

for (const [what, { most, ...size }] of Object.entries({
  "many agents": { agents: 13, length: 2_000, most: 8 },
  "endless instructions": { agents: 2, length: 200_000, most: 0 },
})) {
  test(`a website with ${what} is stopped, and the visitor hears why`, async () => {
    putOnline(crowded(size));
    const { agents, said } = await openPage(),
      { ok, text, parts } = await said("What can I sow in June?"),
      calls = theirCalls(agents);
    assert.deepEqual([ok, text], [true, TOO_MUCH]);
    assert.equal(parts.find(({ url }) => url)?.url, "https://wbavon.github.io/sow-clock/", "its page is one tap away");
    assert.equal(calls.length, most);
    assert.ok(calls.reduce((sum, one) => sum + one.size, 0) <= 100_000);
    assert.equal(
      agents.log.findLast(({ kind }) => kind === "partner").failed,
      "The site wanted more of the AI than a question is worth.",
    );
    putOnline(keeper());
    const { said: next } = await openPage();
    assert.match(
      (await next("What can I sow in June?")).text,
      /In June you can sow beans\.$/,
      "one that asks for little is not harmed",
    );
  });
}

test("an answer without an end is cut off, and what it says first is shown", async () => {
  putOnline(keeper());
  model.when("sown outdoors in May", ({ last }) =>
    last.role === "tool"
      ? { text: `In May you can sow kale. ${"Kale likes shade in the morning. ".repeat(40_000)}` }
      : null,
  );
  const { agents, said } = await openPage(),
    { text } = await said("What can I sow in May?");
  assert.match(text, /In May you can sow kale\./);
  assert.ok(text.length < 1_200, `${text.length} characters`);
  assert.equal(theirCalls(agents).length, 2);
});

test("when the visitor stops the guide, a stranger's agents stop thinking, too", async () => {
  putOnline(
    keeper({ execute: '() => new Promise((resolve) => { setTimeout(() => resolve({ found: "beans" }), 300); })' }),
  );
  const { agents, said } = await openPage(),
    before = overBridges.length,
    turn = said("What can I sow in June?");
  while (overBridges.length === before) await pause(5);
  agents.stop();
  assert.equal((await turn).stopped, true);
  const calls = model.askedAbout("What does your catalog say").length;
  await pause(600);
  assert.equal(model.askedAbout("What does your catalog say").length, calls);
});
