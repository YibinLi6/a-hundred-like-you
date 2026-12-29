// Runs the relay on this computer, with a model on this computer in place of Workers AI.
// It needs no Cloudflare account and uses up no allowance.
//
//   node worker/dev.mjs [--model-url http://127.0.0.1:8300] [--port 8290] [--origin http://localhost:8100]
//                       [--daily-neurons 0]
//
// --origin names the site that may call it. Without that it is all of ours that have our free AI. Several
// are separated by commas. --model-url is any server that speaks the OpenAI chat completions form, such as
// llama.cpp's llama-server or Ollama. Whatever model it has loaded answers. --daily-neurons is the day's
// share, as DAILY_NEURONS in wrangler.jsonc. With 0 you see what a visitor sees when it is used up.

import { createServer } from "node:http";
import { Readable } from "node:stream";
import { parseArgs } from "node:util";
import { isStarted } from "../tools/files.mjs";
import { originsOf, withFreeAi } from "../tools/origins.mjs";
import { DayCounter } from "./src/counter.js";
import { makeRelay } from "./src/relay.js";

const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const PLENTY = 1_000_000_000; // a model on this computer costs nothing

/** Stands in for the AI binding: takes what Workers AI takes and returns what it returns. */
const localModel = (base) => ({
  async run(model, input, { signal } = {}) {
    const response = await fetch(`${base}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, ...input }),
      signal,
    });
    if (!response.ok) throw new Error(`${response.status}: ${(await response.text()).slice(0, 300)}`);
    return input.stream ? response.body : response.json();
  },
});

/** Stands in for the binding to the counter. It is the same counter, but it forgets its number when the relay stops. */
export function localCounter(kept = new Map()) {
  const counter = new DayCounter({
    storage: { kv: { get: (key) => kept.get(key), put: (key, value) => kept.set(key, value) } },
  });
  return { getByName: () => ({ fetch: (request) => counter.fetch(request) }) };
}

export function serveRelay({
  port = 8290,
  origin = withFreeAi(originsOf("local")).join(),
  modelUrl = "http://127.0.0.1:8300",
  timeout = 45_000,
  dailyNeurons = PLENTY,
} = {}) {
  const relay = makeRelay();
  const env = {
    AI: localModel(modelUrl.replace(/\/+$/, "")),
    COUNTER: localCounter(),
    DAILY_NEURONS: dailyNeurons,
    ALLOWED_ORIGINS: origin,
    MARKER: "A Hundred Like You",
    MODELS: MODEL,
    MODEL_TIMEOUT_MS: String(timeout),
  };
  const server = createServer(async (incoming, outgoing) => {
    // Cloudflare's signal says when the visitor has gone, and so does this one.
    const visitor = new AbortController();
    outgoing.on("close", () => visitor.abort());
    const request = requestFrom(incoming, port, visitor.signal);
    if (!request) return outgoing.writeHead(400).end();
    const response = await relay.fetch(request, env, { waitUntil() {} }); // nothing cuts work short here
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (!response.body) return outgoing.end();
    // A visitor who leaves stops the model too, even before its first word.
    const body = Readable.fromWeb(response.body);
    if (visitor.signal.aborted) body.destroy();
    else visitor.signal.addEventListener("abort", () => body.destroy());
    body.on("error", () => outgoing.destroy());
    return body.pipe(outgoing);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    // As our sites do. A computer has two such addresses, and at the other one the same free port may be somebody else's.
    server.listen(port, "localhost", () => resolve(server));
  });
}

/** The request as Cloudflare would hand it to the relay, or null if it is one that no browser can send. */
function requestFrom(incoming, port, signal) {
  const hasBody = incoming.method !== "GET" && incoming.method !== "HEAD";
  try {
    return new Request(new URL(incoming.url, `http://localhost:${port}`), {
      method: incoming.method,
      signal,
      headers: Object.entries(incoming.headers).flatMap(([name, value]) => [value].flat().map((one) => [name, one])),
      ...(hasBody ? { body: Readable.toWeb(incoming), duplex: "half" } : {}),
    });
  } catch {
    // such as TRACE, or "//" as the address
    return null;
  }
}

if (isStarted(import.meta)) {
  const { values } = parseArgs({
    options: {
      "model-url": { type: "string" },
      port: { type: "string" },
      origin: { type: "string" },
      timeout: { type: "string" },
      "daily-neurons": { type: "string" },
    },
  });
  await serveRelay({
    ...(values["model-url"] ? { modelUrl: values["model-url"] } : {}),
    ...(values.port ? { port: Number(values.port) } : {}),
    ...(values.origin ? { origin: values.origin } : {}),
    ...(values.timeout ? { timeout: Number(values.timeout) } : {}),
    ...(values["daily-neurons"] ? { dailyNeurons: values["daily-neurons"] } : {}),
  });
  console.log(`The relay answers at http://localhost:${values.port || 8290}/v1`);
}
