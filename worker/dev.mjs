// Runs the relay on this computer, with a model on this computer in place of Workers AI.
// It needs no Cloudflare account and uses up no allowance.
//
//   node worker/dev.mjs [--model-url http://127.0.0.1:8300] [--port 8290] [--origin http://localhost:8100]
//
// --model-url is any server that speaks the OpenAI chat completions form, such as
// llama.cpp's llama-server or Ollama. Whatever model it has loaded answers.

import { createServer } from "node:http";
import { Readable } from "node:stream";
import { parseArgs } from "node:util";
import relay from "./src/index.js";

const MODEL = "@cf/google/gemma-4-26b-a4b-it";

/** Stands in for the AI binding: takes what Workers AI takes and returns what it returns. */
export const localModel = (base) => ({
  async run(model, input) {
    const response = await fetch(`${base}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, ...input }),
    });
    if (!response.ok) throw new Error(`${response.status}: ${(await response.text()).slice(0, 300)}`);
    return input.stream ? response.body : response.json();
  },
});

export function serveRelay({ port = 8290, origin = "http://localhost:8100", modelUrl = "http://127.0.0.1:8300", timeout = 45_000 } = {}) {
  const env = {
    AI: localModel(modelUrl.replace(/\/+$/, "")),
    ALLOWED_ORIGINS: origin,
    MARKER: "A Hundred Like You",
    MODELS: MODEL,
    MODEL_TIMEOUT_MS: String(timeout),
  };
  const server = createServer(async (incoming, outgoing) => {
    const hasBody = incoming.method !== "GET" && incoming.method !== "HEAD";
    const request = new Request(new URL(incoming.url, `http://localhost:${port}`), {
      method: incoming.method,
      headers: Object.entries(incoming.headers).flatMap(([name, value]) => [value].flat().map((one) => [name, one])),
      ...(hasBody ? { body: Readable.toWeb(incoming), duplex: "half" } : {}),
    });
    const response = await relay.fetch(request, env);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (!response.body) return outgoing.end();
    // A visitor who leaves stops the model too.
    const body = Readable.fromWeb(response.body);
    outgoing.on("close", () => body.destroy());
    body.on("error", () => outgoing.destroy());
    return body.pipe(outgoing);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

if (import.meta.filename === process.argv[1]) {
  const { values } = parseArgs({ options: {
    "model-url": { type: "string" }, port: { type: "string" }, origin: { type: "string" }, timeout: { type: "string" },
  } });
  await serveRelay({
    ...(values["model-url"] ? { modelUrl: values["model-url"] } : {}),
    ...(values.port ? { port: Number(values.port) } : {}),
    ...(values.origin ? { origin: values.origin } : {}),
    ...(values.timeout ? { timeout: Number(values.timeout) } : {}),
  });
  console.log(`The relay answers at http://localhost:${values.port || 8290}/v1`);
}
