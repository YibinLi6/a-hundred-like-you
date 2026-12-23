# Our free AI allowance

A small Cloudflare Worker. It lets visitors talk to the guide without an AI key, by passing
the page's model requests to an open model on Cloudflare Workers AI. Visitors who add their
own key never reach it.

It has been tested against a stand-in for Workers AI, against a real model on our own computer
(`dev.mjs`), and in Cloudflare's own runtime on our computer (`wrangler dev`), the limit per
visitor included. It has not run at Cloudflare itself yet.

## What it does

- `POST /v1/chat/completions`, OpenAI form, with tools, streamed or not.
- `GET /v1/models`, and `GET /health`, which says `{"ok":true}` to anybody.
- Answers everything else only for the origins in `ALLOWED_ORIGINS`, and calls a model only if the
  first system message contains the `MARKER` phrase.
- Limits: 64 KB a request, 60 messages, 12 tools, 1,200 tokens of answer, 45 seconds,
  30 model calls a minute for one visitor.
- Keeps only the fields it knows.
- Turns model reasoning off or down, and takes out what comes all the same. One gap is left: if a
  model streams its reasoning without a start tag, only the end tag gives it away, and the words
  before that have gone out by then.

When the model cannot answer, the visitor still gets an ordinary reply with status 200. The
reply says so in plain words. The page can tell from the `X-Relay-Status` header, the
`relay_status` field, or `routeKind` in the runtime's trace of the call (`relay-<status>`).

| Status | When |
| --- | --- |
| `ok` | a model answered |
| `used-up` | today's free allowance is gone (it comes back at 00:00 UTC) |
| `busy` | no capacity, or too slow |
| `slow-down` | one visitor sent too much in a minute |
| `no-answer` | the model returned nothing |
| `unavailable` | any other model fault, such as a retired model |

## What it never does

- **Never takes a key.** A request with a key header, a cookie, anything after a `?`, or
  something that looks like a key anywhere in it is refused. The value is not passed on,
  logged or repeated. It cannot recognise a key that was deliberately disguised, or one from
  a provider with no recognisable form.
- **Stores and logs nothing** a visitor wrote. No analytics, no storage, no log lines.
  Workers logs and traces are switched off in `wrangler.jsonc`. Cloudflare says it does not
  keep Workers AI inputs or outputs or train on them, and does keep figures such as time,
  model, size and token count. Whoever owns the Cloudflare account could watch live requests
  with `wrangler tail`.
- **Keeps no address.** The per-visitor limit counts a hash of the address, the day and a
  secret.

### Keys and the page

The browser is the first guard. The relay's preflight allows only `Content-Type`, so a page on
another origin cannot send it an `Authorization` or API key header at all. This was checked in
Chrome.

The official runtime (`runtime/engine.js`, `selectTopRouter`) sends no key to the relay when
the manifest has `publisher_funded: true`, `mock` is not true, and `base_url` is the relay.

So the manifest needs:

```json
"llm_router": {
  "base_url": "https://RELAY-ADDRESS/v1",
  "byok_router": "https://A-PROVIDER-ADDRESS/v1",
  "publisher_funded": true
}
```

`byok_router` must not be the relay. Without it, a visitor who has a key gets an error. The
page must not call `enableLangChain()`: that runner asks for a key even when the site pays.

A key typed into the message box is part of the request body. The relay refuses it, but it has
then reached our server. The page should stop it first, with `findsKey` from `src/keys.js`.

## Deploy in five steps

1. Make a free Cloudflare account. Stay on the Workers Free plan, so nothing can be charged.
2. In `wrangler.jsonc`, put the origins of the sites that may use it in `ALLOWED_ORIGINS`, separated by
   commas: the main site, the evidence desk and the recovery desk. `tools/deploy.mjs --relay` does that.
3. In this folder, run `npx wrangler login`.
4. Run `npx wrangler deploy`, then `npx wrangler secret put RATE_SALT` and type any long
   random text.
5. Put `https://<the address it printed>/v1` in the main site's manifest. Open
   `/health`, send one message from the site, and check in the dashboard that the Worker's
   logs and traces are off.

For local work without an account, run the same code with a model on your own computer in
place of Workers AI: `node worker/dev.mjs --model-url http://127.0.0.1:8300`. With the account,
`npx wrangler dev --port 8290 --var ALLOWED_ORIGINS:http://localhost:8100` uses the real
allowance.

## Change the model

The page names the model in its network file (`llm_config.model_name`). The relay accepts the
names listed in `MODELS`:

| Name | Daily allowance gives about |
| --- | --- |
| `@cf/google/gemma-4-26b-a4b-it` | 220 model calls |
| `@cf/zai-org/glm-4.7-flash` | 300 model calls |
| `@cf/openai/gpt-oss-20b` | 120 model calls, and answers arrive in one piece |

These are estimates for calls of 4,000 tokens in and 300 out, from Cloudflare's price list of
December 2026. One visit makes several calls. To use a model that is not listed, add it to
`MODELS` and to `src/models.js`, check that it is free on the Workers Free plan, and try tool
calls with it. `@cf/qwen/qwen3-30b-a3b-fp8` was retired on 20 November 2026.

## Limits of the free plan

- The allowance is small: a few dozen visits a day at most.
- A script can copy the origin and the marker phrase, and so use up the day's allowance. It
  cannot cost money. The visitor limit is counted per Cloudflare location and is approximate.
- The Worker gets 10 ms of processing time per request. Measured on our computer, an ordinary call
  takes less than 1 ms and the longest message 1 to 2. Only a request made of thousands of tiny
  fields comes near the limit, with 6 to 13 ms, and our page sends none like that.

## Test

```
node --test "tests/worker/*.test.js"
```
