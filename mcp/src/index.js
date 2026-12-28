// What Cloudflare runs: one address, /mcp, that an AI assistant asks over MCP. The page beside it is made of plain
// files. It keeps nothing between two requests, and writes nothing down.

import { answer, PLAIN_ERRORS, problem } from "./protocol.js";

const MOST_BYTES = 64 * 1024;
/** Anybody may ask from any website: it only reads what is public, and there is no cookie or key that a website could misuse. */
const FOR_EVERYBODY = {
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};
const PREFLIGHT = {
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Max-Age": "86400",
};

export default {
  async fetch(request, env, context) {
    if (!/^\/mcp\/?$/.test(new URL(request.url).pathname)) return env.ASSETS.fetch(request);
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers: { ...FOR_EVERYBODY, ...PREFLIGHT } });
    if (request.method !== "POST") return notAsked(request);
    const work = read(request).then((message) => answer(message, { request, env }));
    // The desks' cards are fetched once for everybody. Whoever leaves must not take them away from the next one.
    context.waitUntil(work.catch(() => {}));
    const { status, body } = await work.catch((error) => error.reply ?? problem(500, PLAIN_ERRORS.ours));
    return body
      ? Response.json(body, { status, headers: FOR_EVERYBODY })
      : new Response(null, { status, headers: FOR_EVERYBODY });
  },
};

/** A person who opens the address wants to read. A program that wants a stream hears that there is none. */
function notAsked(request) {
  if (request.method === "GET" && request.headers.get("accept")?.includes("text/html"))
    return new Response(null, { status: 303, headers: { Location: "/" } });
  return new Response("Send a POST with an MCP message. There is no stream and no session here.\n", {
    status: 405,
    headers: { ...FOR_EVERYBODY, Allow: "POST, OPTIONS", "Content-Type": "text/plain; charset=utf-8" },
  });
}

/** The JSON of a request. It throws an error with a `reply` when there is none, or too much of it. */
async function read(request) {
  const refuse = (...why) => Object.assign(new Error(), { reply: problem(...why) });
  if (!/^application\/json\b/i.test(request.headers.get("content-type") ?? "")) throw refuse(415, PLAIN_ERRORS.type);
  const chunks = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > MOST_BYTES) throw refuse(413, PLAIN_ERRORS.long);
    chunks.push(chunk);
  }
  try {
    return JSON.parse(await new Blob(chunks).text());
  } catch {
    throw refuse(400, PLAIN_ERRORS.json);
  }
}
