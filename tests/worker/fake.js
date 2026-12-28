// A stand-in for Workers AI that answers in each model's documented shape, and the
// official runtime's LlmClient pointed at the relay.

import { readFileSync } from "node:fs";
import { localCounter } from "../../worker/dev.mjs";
import { makeRelay } from "../../worker/src/relay.js";
import { LlmClient } from "../../vendor/skills/agentify-website/runtime/llm.js";

export const ORIGIN = "https://site.example";
export const RELAY = "https://relay.example";
export const GEMMA = "@cf/google/gemma-4-26b-a4b-it";
export const GLM = "@cf/zai-org/glm-4.7-flash";
export const GPT_OSS = "@cf/openai/gpt-oss-20b";
/** Eight calls of our own pages on 23 December 2026: the size of the request, and the tokens in and out that Workers AI counted. */
export const OUR_CALLS = [
  [4747, 1120, 24],
  [3811, 863, 21],
  [6006, 1405, 28],
  [5557, 1309, 55],
  [5717, 1345, 24],
  [1899, 414, 25],
  [6085, 1415, 60],
  [2876, 692, 43],
];
export const SYSTEM = { role: "system", content: "You are the guide of A Hundred Like You. Be brief." };

/** What wrangler.jsonc says. */
export function readSettings() {
  const text = readFileSync(new URL("../../worker/wrangler.jsonc", import.meta.url), "utf8");
  return JSON.parse(text.replace(/^\s*\/\/.*$/gm, ""));
}

const encoder = new TextEncoder();

// Server-sent events, cut into small byte pieces as a network would cut them.
export function sse(objects, { piece = 7, stall = false, fail = null } = {}) {
  const bytes = encoder.encode(
    objects.map((o) => `data: ${JSON.stringify(o)}\n\n`).join("") + (stall || fail ? "" : "data: [DONE]\n\n"),
  );
  let at = 0;
  return new ReadableStream({
    pull(controller) {
      if (at < bytes.length) {
        controller.enqueue(bytes.slice(at, at + piece));
        at += piece;
        return undefined;
      }
      if (stall) return new Promise(() => {});
      if (fail) return controller.error(fail);
      return controller.close();
    },
  });
}

export const USAGE = { prompt_tokens: 900, completion_tokens: 40, total_tokens: 940 };
const delta = (d, finish = null) => ({
  id: "x",
  object: "chat.completion.chunk",
  model: "m",
  choices: [{ index: 0, delta: d, finish_reason: finish }],
});

// reply: { text?, calls?: [[name, args]], reasoning? }
const shapes = {
  // gemma and glm: OpenAI chat completions, reasoning in its own field.
  chat({ text = "", calls = [], reasoning = "" }, streamed) {
    const whole = calls.map(([name, args], i) => ({
      id: `tc${i}`,
      type: "function",
      function: { name, arguments: JSON.stringify(args) },
    }));
    const finish = calls.length ? "tool_calls" : "stop";
    if (!streamed) {
      return {
        id: "x",
        object: "chat.completion",
        choices: [
          {
            index: 0,
            finish_reason: finish,
            message: {
              role: "assistant",
              content: text || null,
              reasoning_content: reasoning,
              ...(calls.length ? { tool_calls: whole } : {}),
            },
          },
        ],
        usage: USAGE,
      };
    }
    const chunks = [delta({ role: "assistant", content: "" })];
    if (reasoning) chunks.push(delta({ reasoning_content: reasoning }), delta({ reasoning }));
    for (let i = 0; i < text.length; i += 5) chunks.push(delta({ content: text.slice(i, i + 5) }));
    // Arguments arrive in halves, and two calls take turns.
    whole.forEach((c, index) =>
      chunks.push(
        delta({
          tool_calls: [{ index, id: c.id, type: "function", function: { name: c.function.name, arguments: "" } }],
        }),
      ),
    );
    for (const half of [0, 1]) {
      whole.forEach((c, index) => {
        const a = c.function.arguments;
        const mid = a.length >> 1;
        chunks.push(delta({ tool_calls: [{ index, function: { arguments: half ? a.slice(mid) : a.slice(0, mid) } }] }));
      });
    }
    chunks.push(delta({}, finish), { choices: [], usage: USAGE });
    return sse(chunks);
  },
  // Older text models.
  legacy({ text = "", calls = [] }, streamed) {
    const tool_calls = calls.map(([name, args]) => ({ name, arguments: args }));
    if (!streamed) return { response: text, ...(calls.length ? { tool_calls } : {}), usage: USAGE };
    const chunks = [];
    for (let i = 0; i < text.length; i += 5) chunks.push({ response: text.slice(i, i + 5), p: "abc" });
    chunks.push({ response: "", ...(calls.length ? { tool_calls } : {}), usage: USAGE });
    return sse(chunks);
  },
  // gpt-oss in the responses form.
  responses({ text = "", calls = [], reasoning = "" }) {
    return {
      object: "response",
      output: [
        ...(reasoning ? [{ type: "reasoning", content: [{ type: "reasoning_text", text: reasoning }] }] : []),
        ...(text ? [{ type: "message", role: "assistant", content: [{ type: "output_text", text }] }] : []),
        ...calls.map(([name, args], i) => ({
          type: "function_call",
          call_id: `fc${i}`,
          name,
          arguments: JSON.stringify(args),
        })),
      ],
      usage: { input_tokens: 900, output_tokens: 40 },
    };
  },
};

// answer: (model, input) => reply object for a shape, or anything run() should return.
// kept is what the counter of the day's neurons has stored.
export function makeEnv(answer, { shape = "chat", vars = {} } = {}) {
  const seen = [];
  const kept = new Map();
  const env = {
    COUNTER: localCounter(kept),
    DAILY_NEURONS: 10_000,
    ALLOWED_ORIGINS: `${ORIGIN},http://localhost:8100`,
    MARKER: "A Hundred Like You",
    MODELS: `${GEMMA},${GLM},${GPT_OSS}`,
    AI: {
      async run(model, input, { signal } = {}) {
        seen.push({ model, input, signal });
        const reply = await answer(model, input, seen.length, signal);
        return reply?.raw !== undefined ? reply.raw : shapes[shape](reply, input.stream === true);
      },
    },
    ...vars,
  };
  return { env, seen, kept };
}

// Cloudflare runs many copies of the relay, and each remembers for itself how much of the day is used. Here
// each env has its own. So { ...env } is another copy, with the same counter.
const copies = new WeakMap();
export function send(env, request) {
  if (!copies.has(env)) copies.set(env, { relay: makeRelay(), work: [] });
  const { relay, work } = copies.get(env);
  return relay.fetch(request, env, {
    waitUntil: (promise) => {
      work.push(promise);
    },
  });
}

/** Waits for what a copy still has to do when the visitor has the answer. */
export async function settled(env) {
  const { work } = copies.get(env);
  while (work.length) await work.shift();
}

export function post(
  env,
  body,
  { headers = {}, origin = ORIGIN, path = "/v1/chat/completions", method = "POST", signal } = {},
) {
  return send(
    env,
    new Request(`${RELAY}${path}`, {
      method,
      signal,
      headers: { "Content-Type": "application/json", ...(origin ? { Origin: origin } : {}), ...headers },
      body: method === "POST" ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
      duplex: "half",
    }),
  );
}

export const ask = (text = "Hello", extra = {}) => ({
  model: GEMMA,
  messages: [SYSTEM, { role: "user", content: text }],
  stream: true,
  ...extra,
});

// One turn through the official client. The browser's Origin header is added here.
export async function chat(env, { model = GEMMA, messages, tools } = {}) {
  const log = { headers: [], end: null, deltas: "", responses: [] };
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    log.headers.push(init.headers);
    const response = await send(env, new Request(url, { ...init, headers: { ...init.headers, Origin: ORIGIN } }));
    log.responses.push(response);
    return response;
  };
  const trace = {
    start: () => 1,
    update() {},
    end: (_, info) => {
      log.end = info;
    },
    fail: () => {},
  };
  // The key passed here must be ignored: the site pays for this router.
  const client = new LlmClient({
    baseUrl: `${RELAY}/v1`,
    publisherFunded: true,
    apiKey: "sk-visitor-0123456789abcdefghij",
    trace,
  });
  try {
    const result = await client.chat({
      model,
      messages,
      tools,
      onContentDelta: (t) => {
        log.deltas += t;
      },
    });
    return { ...result, log };
  } finally {
    globalThis.fetch = real;
  }
}
