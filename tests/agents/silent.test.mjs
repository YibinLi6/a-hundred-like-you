// A website or an AI that says nothing. The visitor's "Stop" ends the wait at once, and after 20 seconds
// without a sign of the AI the page answers without it.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { neighbour } from "./helpers/neighbour.mjs";
import { askAgents, close, model, openPage, putOnline } from "./helpers/web.mjs";

after(close);
askAgents();

const GARDEN = "https://wbavon.github.io/sow-clock/sow_clock";
const WISH = "My new knee is planned for March. What could I still sow in my garden this year, once I may kneel again?";

/** Somebody keeps us waiting: all clocks run so many times as fast until restore(). */
function hurry(t, times) {
  const usual = globalThis.setTimeout;
  return t.mock.method(globalThis, "setTimeout", (work, ms = 0, ...more) => usual(work, ms / times, ...more)).mock;
}

test("Stop ends the wait for a website that says nothing", async () => {
  putOnline(neighbour({ url: GARDEN }), { isSilent: true });
  const { agents, said } = await openPage();
  let stoppedAt = 0;
  agents.on("ask-partner", ({ site }) => {
    if (site.name === "Sow Clock")
      setTimeout(() => {
        stoppedAt = performance.now();
        agents.stop();
      }, 100);
  });
  const turn = await said(WISH);
  assert.equal(turn.stopped, true);
  assert.equal(agents.isOut, false, "that somebody pressed Stop says nothing about the AI");
  assert.ok(performance.now() - stoppedAt < 2000, "it waited for the website all the same"); // it has 8 seconds
});

test("after 20 seconds without a sign of the AI, the page answers without it", async (t) => {
  const words = "Can you write me a poem about my knee?";
  model.when(words, () => new Promise(() => {}));
  const { agents, said } = await openPage();
  const clocks = hurry(t, 20);
  const turn = await said(words);
  clocks.restore();
  assert.equal(turn.stopped, undefined);
  assert.ok(turn.text, "the page says nothing");
  assert.equal(agents.isOut, true);
  const next = "Do you like my armchair?";
  model.when(next, () => ({ text: "What would you like to do again?" }));
  await said(next);
  assert.equal(agents.isOut, false, "it is there again");
  const [first, ...more] = agents.log.filter(({ agent }) => agent !== "listener");
  assert.deepEqual([first.agent, Boolean(first.failed), more], ["guide", true, []]);
  assert.ok(first.ms < 30_000 / 20, `given up only after ${(first.ms * 20) / 1000} seconds`); // our relay gives a model 45
});

// Our relay sends nothing before the first words, so this is about an AI that the page asks directly.
test("an AI that thinks aloud has longer", async (t) => {
  const words = "I am nervous and I would like to talk.";
  let done;
  const thinks = new Promise((resolve) => {
    done = resolve;
  });
  model.when(words, () => ({ thinks, text: "What do you want to do again?" }));
  const { agents, said } = await openPage({ own: true });
  const usual = globalThis.setTimeout,
    clocks = hurry(t, 100);
  const turn = said(words);
  await new Promise((resolve) => usual(resolve, 1200)); // two minutes for the page, and one on their computer has a minute and a half
  done();
  await turn;
  clocks.restore();
  const [first] = agents.log.filter(({ agent }) => agent !== "listener");
  assert.deepEqual([first.agent, first.failed], ["guide", undefined]);
});
