// Two limits that docs/ARCHITECTURE.md names: how many tools the guide has at once, and how long the page waits for a
// desk that opens its bridge and then says nothing.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load } from "./helpers/source.mjs";
import { close, model, openPage } from "./helpers/web.mjs";

const { askBridge, SEARCH } = await load("shared/agents/bridge.js");
after(close);

test("the guide has eight tools at most in one call, however much there is on the page", async () => {
  const offered = [];
  model.when("", ({ tools, messages }) => {
    if (!String(messages[0].content).startsWith("You are the guide")) return null;
    offered.push(tools);
    return tools.length ? { text: "I am not sure what you mean." } : null;
  });
  const { visit, said } = await openPage();
  await said("I want to kneel in my garden again. It is my new knee.");
  for (const { id } of visit.goals) visit.keep(id);
  for (const { name, answers } of visit.toAsk()) visit.tap(name, answers[0].value);
  await visit.answer("knee-kneel");
  visit.go("answer", "knee-kneel");
  await visit.showCards(["H03", "E07"]);
  await said("My cousin says something about paper, and about walking up the hill to school.");
  const most = Math.max(...offered.map(({ length }) => length));
  assert.ok(offered.some((tools) => tools.includes("my_hospital_desk")));
  assert.equal(most, 8, JSON.stringify(offered));
});

test("an answer to a search over the bridge may take 12 seconds, and one that counts at all desks 40", async (t) => {
  const waits = [];
  t.mock.method(AbortSignal, "timeout", (ms) => {
    waits.push(ms);
    return AbortSignal.abort(new Error("it took too long"));
  });
  const ask = (action) =>
    askBridge({
      address: "http://localhost/",
      label: "a desk",
      action,
      args: {},
      signal: new AbortController().signal,
    });
  for (const action of [SEARCH.evidence, SEARCH.recovery, "count_people_like"])
    await assert.rejects(ask(action), /took too long/);
  assert.deepEqual(waits, [12_000, 12_000, 40_000]);
});
