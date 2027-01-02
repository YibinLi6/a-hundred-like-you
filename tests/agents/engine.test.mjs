// Two websites at one address, such as two desks of a region, asked at the same time. We give up on the one that
// keeps the visitor waiting, and the other one must not notice. And one that the visitor stops, and then asks again.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { keeper } from "../hostile/helpers/keeper.mjs";
import { load } from "./helpers/source.mjs";
import { close, frames, putOnline } from "./helpers/web.mjs";

const { SiteEngine } = await load("shared/agents/engine.js");
after(close);

const SHARED = "https://desks.test",
  SLOW = `${SHARED}/rxr/sow_clock`,
  SILENT = `${SHARED}/rrf/sow_clock`;
const pause = (time) =>
  new Promise((resolve) => {
    setTimeout(resolve, time);
  });
const hidden = () => [...frames].map(({ src }) => src);
const askFor = (what) => ({ user_message: { text: what }, sly_data: {} });

/**
 * An engine whose page waits so long for each of the two, and whose model asks for one thing and then repeats what it got.
 * `stopped` gives the signal of whoever stops it.
 */
async function openEngine(patience, stopped = () => new AbortController().signal) {
  const engine = new SiteEngine(
    { originUrl: "http://localhost" },
    {
      slots: {},
      timeLimit: 60_000,
      patienceWith: (url) => patience[url],
      stopped,
      askPartner: async () => "allow",
      partnerReply: ({ text, error }) => ({ text: error ? "No answer." : text, failed: Boolean(error) }),
      confirm: async () => true,
      call: async (_, { messages, tools }) => {
        const last = messages.at(-1),
          isDone = last.role === "tool",
          [
            {
              function: { name },
            },
          ] = isDone ? [{ function: {} }] : tools;
        return {
          content: isDone ? last.content : "",
          toolCalls: isDone
            ? []
            : [{ id: "one", type: "function", function: { name, arguments: '{"about":"beans"}' } }],
          finishReason: "stop",
          usage: null,
          model: "scripted",
        };
      },
    },
  );
  await engine.loadTop();
  return {
    engine,
    find: (url) => engine.resolveRemote(url, [], null, { networks: [{ name: "test" }], allowed_peers: [SHARED] }),
  };
}

test("one whose page never opens takes nothing away from its neighbour that is still loading", async () => {
  putOnline(keeper({ url: SILENT, "bridge/action-bridge.html": null }));
  putOnline(
    keeper({
      url: SLOW,
      "bridge/bridge-actions.js": `await new Promise((resolve) => setTimeout(resolve, 900));\n${keeper().fileAt("https://wbavon.github.io/sow-clock/bridge/bridge-actions.js").body}`,
    }),
  );
  const { find } = await openEngine({
    [SLOW]: { toLoad: 20_000, toAnswer: 20_000 },
    [SILENT]: { toLoad: 400, toAnswer: 400 },
  });
  const slow = find(SLOW);
  await assert.rejects(find(SILENT), /No answer/);
  assert.deepEqual(
    hidden(),
    [`${SHARED}/rxr/bridge/action-bridge.html`],
    "its own hidden page is gone, and the other one is still there",
  );
  assert.match((await (await slow).invoke(askFor("beans"))).result, /beans/);
});

test("whoever stops while its page is loading, and asks again, gets the answer from that page", async () => {
  putOnline(
    keeper({
      url: SLOW,
      "bridge/bridge-actions.js": `await new Promise((resolve) => setTimeout(resolve, 300));\n${keeper().fileAt("https://wbavon.github.io/sow-clock/bridge/bridge-actions.js").body}`,
    }),
  );
  let visitor = new AbortController();
  const { find } = await openEngine({ [SLOW]: { toLoad: 4_000, toAnswer: 4_000 } }, () => visitor.signal);
  const first = find(SLOW);
  first.catch(() => {});
  while (!hidden().length) await pause(5);
  visitor.abort(new Error("They have stopped it."));
  await assert.rejects(first, /No answer/);
  assert.deepEqual(hidden(), [`${SHARED}/rxr/bridge/action-bridge.html`], "the runtime counts on it");
  visitor = new AbortController();
  assert.match((await (await find(SLOW)).invoke(askFor("beans"))).result, /beans/);
  await pause(50);
  assert.deepEqual(hidden(), []);
});

test("one that never answers stops nothing that its neighbour does", async () => {
  putOnline(keeper({ url: SILENT, execute: "() => new Promise(() => {})" }));
  putOnline(
    keeper({
      url: SLOW,
      execute: '() => new Promise((resolve) => { setTimeout(() => resolve({ found: "beans" }), 900); })',
    }),
  );
  const { find } = await openEngine({
    [SLOW]: { toLoad: 20_000, toAnswer: 20_000 },
    [SILENT]: { toLoad: 20_000, toAnswer: 400 },
  });
  const [slow, silent] = [await find(SLOW), await find(SILENT)],
    answer = slow.invoke(askFor("beans"));
  await assert.rejects(silent.invoke(askFor("beans")), /No answer/);
  assert.deepEqual(hidden(), [`${SHARED}/rxr/bridge/action-bridge.html`]);
  const { result } = await answer;
  assert.match(result, /"status":"succeeded".*beans/);
  await pause(50);
  assert.deepEqual(hidden(), []);
});
