// The relay for our free AI allowance. It passes the page's model requests to Workers
// AI. It takes no keys, logs nothing, and stores nothing about a visitor. All that is kept is
// how much of today's allowance is used, by everybody together: see allowance.js.

import { Allowance, nextDay } from "./allowance.js";
import { LIMITS, readConfig } from "./config.js";
import { headersHaveKey } from "./keys.js";
import { tooFast } from "./ratelimit.js";
import { KEY_SENT, Refusal } from "./refusal.js";
import { readChatRequest } from "./request.js";
import { notice, respond } from "./respond.js";
import { runModel } from "./run.js";
import { askTwice } from "./twice.js";

const ROUTES = { "/v1/chat/completions": "POST", "/v1/models": "GET", "/v1/allowance": "GET", "/health": "GET" };

// Content-Type is the only header a page may send. A browser therefore stops any
// request with a key header before it leaves the visitor's computer.
const cors = (origin) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Expose-Headers": "X-Relay-Status, X-Nsdeploy-LLM-Route, X-Relay-Left",
  Vary: "Origin",
});

// The answer to one request, as long as the day's share lasts. onSecond hears if the model is asked twice.
async function* answerTo(chat, { allowance, env, config, ctx, visitor, onSecond }) {
  const share = { counter: env.COUNTER, limit: config.dailyNeurons, later: (work) => ctx.waitUntil(work) };
  const onEnd = await allowance.begin(chat, share);
  const deadline = Date.now() + config.modelMs; // for both calls
  yield* askTwice({
    ask: (signal, hear) => runModel(env.AI, chat, { deadline, signal, onEnd: hear }),
    onEnd,
    after: chat.input.max_tokens <= LIMITS.oneWord ? config.secondTryForOneWordMs : config.secondTryMs,
    second() {
      const hear = allowance.beginSecond(chat, share);
      if (hear) onSecond();
      return hear;
    },
    visitor,
  });
}

async function route(request, { allowance, env, config, ctx, origin }) {
  const { pathname, search } = new URL(request.url);
  const method = Object.hasOwn(ROUTES, pathname) ? ROUTES[pathname] : null;
  if (!method) throw new Refusal(404, "There is nothing at this address.");

  // None of our addresses takes anything after a question mark.
  if (search) throw new Refusal(400, "This address takes no extra settings.");
  if (headersHaveKey(request.headers)) throw new Refusal(400, KEY_SENT);

  if (pathname === "/health" && request.method === "GET") {
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  }
  if (!origin) throw new Refusal(403, "Our free AI only works from this site's own pages.");

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Methods": method,
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "600",
      },
    });
  }
  if (request.method !== method) throw new Refusal(405, "This address does not take that kind of request.");

  if (pathname === "/v1/models") {
    return Response.json(
      { object: "list", data: config.models.map((id) => ({ id, object: "model", owned_by: "cloudflare-workers-ai" })) },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (pathname === "/v1/allowance") {
    const left = await allowance.look({ counter: env.COUNTER, limit: config.dailyNeurons });
    return Response.json(
      { model: config.models[0], neurons_a_day: config.dailyNeurons, percent_left: left, back_at: nextDay() },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const chat = await readChatRequest(request, config);
  let tries = 1;
  const gone = new AbortController(),
    visitor = AbortSignal.any([request.signal, gone.signal]);
  const response = (await tooFast(request, env, chat.bytes))
    ? await respond(notice("slow-down"), { ...chat, status: "slow-down" })
    : await respond(
        answerTo(chat, {
          allowance,
          env,
          config,
          ctx,
          visitor,
          onSecond: () => {
            tries = 2;
          },
        }),
        { ...chat, onLeave: () => gone.abort() },
      );
  // The model has begun to answer by now, so nobody waits for this. When Cloudflare says that the day is
  // used up, it is, whatever we have counted.
  const left = response.headers.get("X-Relay-Status") === "used-up" ? 0 : allowance.left(config.dailyNeurons);
  if (left !== null) response.headers.set("X-Relay-Left", left);
  if (tries > 1) response.headers.set("X-Relay-Tries", tries); // for whoever measures. Our pages don't read it
  return response;
}

/** One copy of the relay. What it knows of the day's share is its own. */
export const makeRelay = (allowance = new Allowance()) => ({
  async fetch(request, env, ctx) {
    const config = readConfig(env);
    const asked = request.headers.get("origin");
    const origin = config.origins.includes(asked) ? asked : null;
    let response;
    try {
      response = await route(request, { allowance, env, config, ctx, origin });
    } catch (error) {
      // Nothing is logged: an error can quote what a visitor wrote.
      const refusal =
        error instanceof Refusal ? error : new Refusal(500, "Our free AI had a fault. You can go on by tapping.");
      response = new Response(refusal.message, {
        status: refusal.status,
        headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
      });
    }
    if (origin) for (const [name, value] of Object.entries(cors(origin))) response.headers.set(name, value);
    return response;
  },
});
