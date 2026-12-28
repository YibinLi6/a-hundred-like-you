// Our free allowance on this computer: the real relay from worker/, with a local model behind it
// in place of Workers AI. empty() uses the allowance up, the way Cloudflare says it.

import { once } from "node:events";
import { createServer } from "node:http";
import { Readable } from "node:stream";
import { addressOf } from "../../tools/serve.mjs";
import { serveRelay } from "../../worker/dev.mjs";

const USED_UP = "4006: you have used up your daily free allocation of 10,000 neurons";

/**
 * :param port: where the relay answers
 * :param origin: the site it works for
 * :param modelUrl: a server with the OpenAI protocol, such as http://127.0.0.1:8300/v1
 * :param model: the name the server knows its model by
 */
export async function openAllowance({ port, origin, modelUrl, model }) {
  let isEmpty = false;
  const gate = createServer(async (request, response) => {
    let body = "";
    for await (const part of request) body += part;
    if (isEmpty)
      return response
        .writeHead(429, { "Content-Type": "application/json" })
        .end(JSON.stringify({ errors: [{ message: USED_UP }] }));
    // Whoever leaves stops the model too.
    const left = new AbortController();
    response.on("close", () => left.abort());
    try {
      const reply = await fetch(`${modelUrl.replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...JSON.parse(body), model }),
        signal: left.signal,
      });
      response.writeHead(reply.status, { "Content-Type": reply.headers.get("content-type") ?? "application/json" });
      return Readable.fromWeb(reply.body)
        .on("error", () => response.destroy())
        .pipe(response);
    } catch {
      return response.headersSent ? response.destroy() : response.writeHead(502).end();
    }
  });
  await once(gate.listen(0, "localhost"), "listening");
  const relay = await serveRelay({ port, origin, modelUrl: addressOf(gate) });
  return {
    address: `http://localhost:${port}/v1`,
    empty() {
      isEmpty = true;
    },
    async close() {
      for (const server of [relay, gate]) {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
      }
    },
  };
}
