// The relay and the official runtime's client understand each other.

import assert from "node:assert/strict";
import test from "node:test";
import { isPublisherFundedRouter, selectTopRouter } from "../../vendor/skills/agentify-website/runtime/engine.js";
import { GEMMA, GLM, GPT_OSS, SYSTEM, USAGE, ask, chat, makeEnv, post, sse } from "./fake.js";

const user = { role: "user", content: "Can people kneel after a new knee?" };
const messages = [SYSTEM, user];
const tool = (name) => ({
  type: "function",
  function: {
    name,
    description: `Do ${name}.`,
    parameters: { type: "object", properties: { question: { type: "string" } } },
  },
});
const tools = [tool("website_look"), tool("website_show_answer")];
const one = [["website_show_answer", { question: "knee-kneel" }]];
const two = [...one, ["website_look", { question: "knee-pain" }]];
const parsed = (calls) => calls.map((c) => [c.function.name, JSON.parse(c.function.arguments)]);
// US dollars for a call of USAGE: 900 tokens in and 40 out, at $0.011 for 1,000 neurons.
const COSTS = { [GEMMA]: 0.000102001, [GLM]: 0.000070466, [GPT_OSS]: 0.000192002 };

for (const [label, model, shape] of [
  ["gemma", GEMMA, "chat"],
  ["glm", GLM, "chat"],
  ["older shape", GEMMA, "legacy"],
  ["gpt-oss", GPT_OSS, "responses"],
]) {
  test(`${label}: plain answer, with reasoning left out`, async () => {
    const { env, seen } = makeEnv(() => ({ text: "Some people can. Ça dépend, 7 ✓.", reasoning: "secret thoughts" }), {
      shape,
    });
    const out = await chat(env, { model, messages });
    assert.equal(out.content, "Some people can. Ça dépend, 7 ✓.");
    assert.equal(out.log.deltas, out.content);
    assert.equal(out.finishReason, "stop");
    assert.deepEqual(out.toolCalls, []);
    assert.deepEqual(out.usage, { ...USAGE, cost: COSTS[model] });
    assert.equal(out.model, model);
    assert.equal(out.log.end.verifiedReal, true);
    assert.equal(seen[0].model, model);
    assert.ok(!("Authorization" in out.log.headers[0]));
  });

  for (const [count, calls] of [
    ["one tool call", one],
    ["two tool calls", two],
  ]) {
    test(`${label}: ${count}`, async () => {
      const { env, seen } = makeEnv(() => ({ calls }), { shape });
      const out = await chat(env, { model, messages, tools });
      assert.deepEqual(parsed(out.toolCalls), calls);
      assert.equal(new Set(out.toolCalls.map((c) => c.id)).size, calls.length);
      assert.equal(out.finishReason, "tool_calls");
      assert.equal(out.content, "");
      assert.equal(seen[0].input.tools.length, 2);
      assert.equal(seen[0].input.tool_choice, "auto");
    });
  }

  test(`${label}: tool result round trip`, async () => {
    const { env, seen } = makeEnv(
      (_, __, n) => (n === 1 ? { calls: one } : { text: "Here it is [count:knee-kneel]." }),
      { shape },
    );
    const first = await chat(env, { model, messages, tools });
    // Exactly what runner.js adds to the history.
    const next = [
      ...messages,
      { role: "assistant", content: null, tool_calls: first.toolCalls },
      { role: "tool", tool_call_id: first.toolCalls[0].id, name: "website_show_answer", content: "shown" },
    ];
    const second = await chat(env, { model, messages: next, tools });
    assert.equal(second.content, "Here it is [count:knee-kneel].");
    assert.deepEqual(seen[1].input.messages[3], {
      role: "tool",
      content: "shown",
      tool_call_id: first.toolCalls[0].id,
    });
    assert.equal(seen[1].input.messages[2].tool_calls[0].id, first.toolCalls[0].id);
    assert.equal(seen[1].input.messages[2].content, "");
  });
}

test("what each model is asked for", async () => {
  const { env, seen } = makeEnv(() => ({ text: "Hi." }));
  await chat(env, { messages });
  assert.deepEqual(seen[0].input.chat_template_kwargs, { enable_thinking: false });
  assert.equal(seen[0].input.max_tokens, 1200);
  assert.equal(seen[0].input.temperature, 0.3);
  assert.equal(seen[0].input.stream, true);
  const oss = makeEnv(() => ({ text: "Hi." }), { shape: "responses" });
  await chat(oss.env, { model: GPT_OSS, messages });
  assert.equal(oss.seen[0].input.reasoning_effort, "low");
  assert.equal(oss.seen[0].input.stream, undefined);
});

test("think tags split across pieces are removed", async () => {
  const { env } = makeEnv(() => ({ text: "<think>do not show this</think>Yes <b>some</b> can <" }));
  assert.equal((await chat(env, { messages })).content, "Yes <b>some</b> can <");
});

test("reasoning is left out under either name, and when a model begins it without saying so", async () => {
  const said = async (text, stream) => {
    const { env } = makeEnv(() => ({ text }));
    return stream
      ? (await chat(env, { messages })).content
      : (await (await post(env, ask("hi", { stream: false }))).json()).choices[0].message.content;
  };
  for (const stream of [true, false]) {
    assert.equal(await said("<thinking>secret</thinking>Some can.", stream), "Some can.");
    assert.equal(
      await said("Some <think>secret <think>twice</think>can.<thinking>and never ended", stream),
      "Some can.",
    );
    assert.equal(
      await said("a < b, <b>bold</b>, </b>, <thin> and <thinker>", stream),
      "a < b, <b>bold</b>, </b>, <thin> and <thinker>",
    );
  }
  // GLM's own template opens the tag before the model writes a word, so only the end tag arrives.
  assert.equal(await said("The visitor is anxious, I must not say so.</think>Some can.", false), "Some can.");
  // In a stream those words are gone by then. At least nobody sees the tag.
  assert.equal(await said("I must not say so.</think>Some can.", true), "I must not say so.Some can.");
});

test("calls in pieces that share an index are told apart by their ids", async () => {
  const piece = (...tool_calls) => ({ choices: [{ delta: { tool_calls } }] });
  const calls = (id, name, q) => [
    piece({ index: 0, id, function: { name, arguments: null } }),
    piece({ index: 0, function: { arguments: `{"question":` } }),
    piece({ index: 0, function: { arguments: `"${q}"}` } }),
  ];
  const { env } = makeEnv(() => ({
    raw: sse([...calls("a", "website_show_answer", "knee-kneel"), ...calls("b", "website_look", "knee-pain")]),
  }));
  const out = await chat(env, { messages, tools });
  assert.deepEqual(parsed(out.toolCalls), two);
});

test("not streamed: OpenAI shape", async () => {
  const { env, seen } = makeEnv(() => ({ calls: two }));
  const response = await post(env, ask("hi", { stream: false, tools }));
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.object, "chat.completion");
  assert.equal(body.model, GEMMA);
  assert.equal(body.relay_status, "ok");
  assert.equal(body.choices[0].finish_reason, "tool_calls");
  assert.deepEqual(parsed(body.choices[0].message.tool_calls), two);
  assert.deepEqual(body.usage, { ...USAGE, cost: COSTS[GEMMA] });
  assert.equal(seen[0].input.stream, undefined);
});

test("a call cut off by the token limit is not run", async () => {
  const cut = {
    choices: [
      {
        finish_reason: "length",
        message: { content: null, tool_calls: [{ id: "a", function: { name: "website_look", arguments: '{"q' } }] },
      },
    ],
  };
  const { env } = makeEnv(() => ({ raw: cut }));
  const body = await (await post(env, ask("hi", { stream: false }))).json();
  assert.equal(body.relay_status, "no-answer");
  assert.equal(body.choices[0].message.tool_calls, undefined);
});

async function expectNotice(env, status, words) {
  const out = await chat(env, { messages });
  assert.match(out.content, words);
  assert.deepEqual(out.toolCalls, []);
  assert.equal(out.log.end.routeKind, `relay-${status}`);
  assert.equal(out.log.end.verifiedReal, false);
  const [response] = out.log.responses;
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("X-Relay-Status"), status);
  assert.match(
    response.headers.get("Access-Control-Expose-Headers"),
    /X-Relay-Status, X-Nsdeploy-LLM-Route, X-Relay-Left/,
  );
  const whole = await (await post(env, ask("hi", { stream: false }))).json();
  assert.equal(whole.relay_status, status);
  assert.equal(whole.model, undefined);
}

const boom = (message) => () => {
  throw new Error(message);
};

test("used-up allowance", async () => {
  for (const message of [
    "3036: you have used up your daily free allocation of 10,000 neurons",
    "4006: you have used up your daily free allocation of 10,000 neurons, please upgrade",
  ])
    await expectNotice(makeEnv(boom(message)).env, "used-up", /Our free AI allowance for today is used up/);
});

test("overloaded and broken model", async () => {
  await expectNotice(makeEnv(boom("3040: Capacity temporarily exceeded, please try again.")).env, "busy", /busy/);
  await expectNotice(makeEnv(boom("5028: this model was deprecated")).env, "unavailable", /not working/);
  await expectNotice(makeEnv(() => ({ raw: sse([], { fail: new Error("3040: capacity") }) })).env, "busy", /busy/);
  await expectNotice(
    makeEnv(() => ({ raw: sse([{ error: { message: "daily free allocation" } }]) })).env,
    "used-up",
    /used up/,
  );
});

test("slow model", async () => {
  const vars = { MODEL_TIMEOUT_MS: "40" };
  await expectNotice(makeEnv(() => new Promise(() => {}), { vars }).env, "busy", /busy/);
  await expectNotice(makeEnv(() => ({ raw: sse([], { stall: true }) }), { vars }).env, "busy", /busy/);
});

test("model that returns nothing", async () => {
  for (const raw of [{ response: "" }, { choices: [] }, {}, null]) {
    await expectNotice(makeEnv(() => ({ raw })).env, "no-answer", /gave no answer/);
  }
  await expectNotice(makeEnv(() => ({ raw: sse([]) })).env, "no-answer", /gave no answer/);
  await expectNotice(makeEnv(() => ({ text: "<think>only thoughts</think>" })).env, "no-answer", /gave no answer/);
});

test("a stream that breaks after it started ends cleanly", async () => {
  const part = () => ({
    raw: sse([{ choices: [{ delta: { content: "Some people" } }] }], { fail: new Error("lost") }),
  });
  const out = await chat(makeEnv(part).env, { messages });
  assert.equal(out.content, "Some people The answer stopped early. Please try again.");
  assert.equal(out.finishReason, "stop");
});

test("when the visitor leaves, the model may stop, too, however much they have read", async () => {
  const word = new TextEncoder().encode(
    `data: ${JSON.stringify({ choices: [{ delta: { content: "on and on " } }] })}\n\n`,
  );
  for (const pieces of [0, 1, 5]) {
    let closed;
    const isClosed = new Promise((resolve) => {
      closed = resolve;
    });
    const endless = new ReadableStream({
      pull: (controller) => controller.enqueue(word),
      cancel: () => closed("the model may stop"),
    });
    const reader = (await post(makeEnv(() => ({ raw: endless })).env, ask())).body.getReader();
    for (let i = 0; i < pieces; i += 1) await reader.read();
    await reader.cancel();
    assert.equal(
      await Promise.race([
        isClosed,
        new Promise((resolve) => {
          setTimeout(resolve, 2000, "the model goes on");
        }),
      ]),
      "the model may stop",
      `after ${pieces} pieces`,
    );
  }
});

test("too many requests from one visitor, without keeping the address", async () => {
  const keys = [];
  let allowed = 1;
  const vars = {
    RATE_LIMITER: {
      limit: async ({ key }) => {
        keys.push(key);
        return { success: allowed-- > 0 };
      },
    },
  };
  const { env, seen } = makeEnv(() => ({ text: "Hi." }), { vars });
  const headers = { "cf-connecting-ip": "203.0.113.9" };
  assert.equal((await post(env, ask(), { headers })).headers.get("X-Relay-Status"), "ok");
  const second = await post(env, ask(), { headers });
  assert.equal(second.status, 200);
  assert.equal(second.headers.get("X-Relay-Status"), "slow-down");
  assert.match(await second.text(), /wait a minute/);
  assert.equal(seen.length, 1);
  assert.equal(keys[0], keys[1]);
  assert.match(keys[0], /^[0-9a-f]{32}$/);
  await post(env, ask(), { headers: { "cf-connecting-ip": "203.0.113.10" } });
  assert.notEqual(keys[2], keys[0]);
});

test("a broken or missing counter does not shut visitors out", async () => {
  const vars = {
    RATE_LIMITER: {
      limit: async () => {
        throw new Error("down");
      },
    },
  };
  const { env } = makeEnv(() => ({ text: "Hi." }), { vars });
  assert.equal((await post(env, ask())).headers.get("X-Relay-Status"), "ok");
});

// The runtime's own choice of router: when could a key be sent to the relay?
test("how the runtime picks the router and the key", () => {
  const base_url = "https://relay.example/v1";
  const byok_router = "https://api.openai.com/v1";
  const manifest = { llm_router: { base_url, byok_router, publisher_funded: true } };
  const key = "sk-visitor";
  const pick = (override, k, model) => selectTopRouter(manifest, override, k, model);
  assert.deepEqual([pick("", "").baseUrl, pick("", "").publisherFunded], [base_url, true]);
  assert.equal(pick("", key).baseUrl, byok_router);
  assert.equal(pick("", "", "some-model").baseUrl, byok_router);
  assert.equal(pick(`${base_url}/`, key).baseUrl, byok_router);
  assert.equal(pick("HTTPS://RELAY.EXAMPLE:443/v1", key).baseUrl, byok_router);
  assert.throws(
    () => selectTopRouter({ llm_router: { base_url, publisher_funded: true } }, "", key),
    /no AI provider route/,
  );
});
