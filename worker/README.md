# Our free AI allowance

A small Cloudflare Worker. It lets visitors talk to the guide without an AI key, by passing
the page's model requests to an open model on Cloudflare Workers AI. Visitors who add their
own key never reach it.

It has been tested against a stand-in for Workers AI, against a real model on our own computer
(`dev.mjs`), and in Cloudflare's own runtime on our computer (`wrangler dev`), the limit per
visitor, the limit per day and the second call included. At Cloudflare itself every answer shows that the day is
being counted, in its header `X-Relay-Left`.

## What it does

- `POST /v1/chat/completions`, OpenAI form, with tools, streamed or not. Next to the tokens, in
  `usage`, stands what the answer cost in US dollars.
- `GET /v1/allowance` says what everybody may know of the day: the model, the limit in neurons, how
  many percent of it are left for all visitors together, and when the next day begins. The same share
  comes with every answer, in the header `X-Relay-Left`. Nobody waits for that one: it is what this
  copy of the relay knows, and if the counter has not spoken yet, it is left out.
- `GET /v1/models`, and `GET /health`, which says `{"ok":true}` to anybody.
- Answers everything else only for the origins in `ALLOWED_ORIGINS`, and calls a model only if the
  first system message contains the `MARKER` phrase.
- Limits: 64 KB a request, 60 messages, 12 tools, 1,200 tokens of answer, 45 seconds,
  90 model calls a minute for one address, where a long request counts once for every 8 KB.
- Keeps [a daily limit](#the-daily-limit) for all visitors together.
- Asks the model [a second time](#a-second-call) when nothing has come after 2.5 seconds.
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
| `used-up` | today's free allowance is gone, by our own limit or by Cloudflare's (it comes back at 00:00 UTC) |
| `busy` | no capacity, or too slow |
| `slow-down` | one visitor sent too much in a minute |
| `no-answer` | the model returned nothing |
| `unavailable` | any other fault, such as a retired model, or a counter that has been silent for too long |

## What it never does

- **Never takes a key.** A request with a key header, a cookie, anything after a `?`, or
  something that looks like a key anywhere in it is refused. The value is not passed on,
  logged or repeated. It cannot recognise a key that was deliberately disguised, or one from
  a provider with no recognisable form.
- **Stores and logs nothing** a visitor wrote. No analytics, no log lines. All it keeps is one
  number with its date: how much AI all visitors together have used today. Cloudflare can bring
  back older values of that number for 30 days. Workers logs and traces are switched off in
  `wrangler.jsonc`. Cloudflare says it does not keep Workers AI inputs or outputs or train on
  them, and does keep figures such as time, model, size and token count. Whoever owns the
  Cloudflare account could watch live requests with `wrangler tail`.
- **Keeps no address.** The per-visitor limit counts a hash of the address, the day and a
  secret. Of an IPv6 address it takes the first half, which is the same for a whole connection.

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

## The daily limit

`DAILY_NEURONS` in `wrangler.jsonc` is the most that our free AI may use in a day, for all visitors
together. Neurons are Cloudflare's measure for what a model call costs. An account has 10,000 a day
for free. On the Workers Paid plan it can use more, and 1,000 of those cost $0.011. We have that
plan and 50,000 a day. [Thirty visits to the live site](../docs/checks/thirty-visits.md) took about 80
each, or 90 with [second calls](#a-second-call), so a day is enough for more than 500 like them, and one
costs about a tenth of a US cent. The day begins at 00:00 UTC. A call like
ours takes 11 neurons: eight of them had about 1,070 tokens in and 35 out (December 2026). The
listener, which reads each message that somebody types, takes 4: sixteen calls had about 440 tokens
in and 2 out.

| `DAILY_NEURONS` | A day costs, when it is used up | Calls like ours |
| --- | --- | --- |
| 10,000 on the free plan | nothing | 900 |
| 50,000 | $0.44 | 4,600 |
| 100,000 | $0.99 | 9,300 |

To change the limit, change the number and upload the relay again. With `0`, or with something that
is no number, our free AI is off, and visitors read that it is used up for today. To see that
without uploading anything, run `node worker/dev.mjs --daily-neurons 0`.

**How it counts.** Cloudflare runs many copies of the relay at the same time. One counter
(`src/counter.js`, a Durable Object) has the sum for all of them. It hears of each model call twice:
when it begins, what it will take at a guess, and when it is over, how far off the guess was. That
comes from the token counts of Workers AI and the prices in `src/models.js`. Workers AI sends its
count last. When a visitor leaves, or our page has read enough, it never comes, and the guess stays.
For calls like ours the guess is one and a half times the truth. So the limit comes a little early
rather than late. On the free plan that means a little before Cloudflare's own.

When the counter's answer gets lost, the relay can't know whether the counter has heard it. What was used
it then says again, but what a guess was too high by it gives up. And a call that runs over midnight (UTC)
gives nothing back to the new day. So a fault like that makes the limit come early, too.

**Nobody waits for it.** The model starts at once, while the counter is told. A call waits for the
counter's word only in the last tenth of the day's share, or when its copy of the relay is more than
100 neurons ahead of the counter. That is so in a rush, and with any very long request.

**It can go over a little.** A copy that has not heard yet that the day is used up may begin calls
for up to 100 neurons. Usually that is one call. With a hundred such copies it is 10,000 neurons, or
11 cents. Somebody who wants to do harm can push a day further, at worst to six times the limit:
$3.20 at 50,000, and $6.50 at 100,000.

**If the counter fails,** the answer still comes. Each copy of the relay then goes on for 1,000
neurons, about one cent. After that it says that our free AI is not working just now, until the
counter answers again and hears what it has missed. But Cloudflare starts new copies all the time,
and each has a cent of its own. So this slows a bill down and does not stop it. Behind it stands only
Cloudflare's own limit of 300 calls a minute: about $2 an hour with calls like ours, and up to $240
with the longest ones. Cloudflare has a spending limit for Workers and for Durable Objects, but none
for Workers AI (December 2026). So set a budget alert before you pay for more. It only sends an
e-mail. What stops everything at once is `DAILY_NEURONS` at 0, which needs no counter.

**One visitor can use up the day for everybody.** The limit for each visitor slows that down and does
not stop it. Then everybody reads that our free AI is used up for today, and the rest of the page goes
on working. A share of the day for each address would help more. It is not built, because we would then
keep more than one number, and because people behind one address, such as an office, would have to
divide it.

## A second call

About one call in twelve gets stuck at Workers AI and brings nothing for 14 to 25 seconds, while an
equal call that begins meanwhile is through in 2 or 3 (December 2026). Our page gives up after 20. So when
the relay has nothing to pass on after `SECOND_TRY_MS` in `wrangler.jsonc`, it asks the same a second time
(`src/twice.js`). The visitor gets whichever answers first, and the other call is ended. `0` switches it off.

- For a request that wants at most 16 tokens it is `SECOND_TRY_FOR_ONE_WORD_MS`, 1.2 seconds: the page asks one agent for a
  single word, whether somebody needs help now, and there every second counts.
- There is never a third call, and no second one after a call that has failed or a visitor who has left.
  If one of the two fails, the relay waits for the other. Both together have the 45 seconds of one.
- An answer whose first word has gone out is never begun again.
- There is no second call in the last tenth of the day's share, or when the counter has not spoken.
- The limit for each visitor counts what the page asks, so a second call does not count there.
- An answer that needed it has the header `X-Relay-Tries: 2`. Nothing else is said or kept about it.

**What it brings and costs.** We asked for the goals in a message 60 times. Nine answers in ten were there after 3.1
seconds, and none took 5. With the second call after 4 seconds, 4 of 70 did. It takes about 20 calls more for every
hundred. Cloudflare's pages say how a call can be ended, with a `signal` for `env.AI.run`, but not what such a call
costs. So it counts at our guess, like one that a visitor leaves, and the day's share is used up sooner. In our
thirty visits 18 of 342 calls needed it, one in twenty. The most that a day can cost stays the same.

The relay on your own computer (`dev.mjs`) never asks twice.

## Deploy in five steps

1. Make a free Cloudflare account. On the Workers Free plan nothing can be charged. Before you pay
   for more, read [The daily limit](#the-daily-limit), and upload the relay again afterwards. Until
   then it keeps the short processing time of the free plan.
2. In `wrangler.jsonc`, put the origins of the sites that may use it in `ALLOWED_ORIGINS`, separated by
   commas: the main site, the evidence desk, the recovery desk and the garden club. Our own
   `tools/deploy.mjs --relay` leaves the file as it is and names them when it uploads the relay.
3. In this folder, run `npx wrangler login`.
4. Run `npx wrangler deploy`, then `npx wrangler secret put RATE_SALT` and type any long
   random text. The first `deploy` also makes the counter, over an older relay as well. From then
   on Cloudflare refuses a relay that has no `exports` in its `wrangler.jsonc`.
5. Put `https://<the address it printed>/v1` in `tools/origins.json` under `relay`, and build the
   sites again: the build writes it into their manifests. Open
   `/health`, send one message from the site, and check in the dashboard that the Worker's
   logs and traces are off.

The commands from here on are for the project's main folder. For local work without an account, run the same code with a model on your own computer in
place of Workers AI: `node worker/dev.mjs --model-url http://127.0.0.1:8300`. With the account,
`npx wrangler dev --port 8290 --var ALLOWED_ORIGINS:http://localhost:8100` uses the real
allowance, and a counter on your computer. So the relay that is online does not know of it. That one
runs in this folder. For pages that use either, build them with
`node tools/build.mjs --relay http://localhost:8290/v1`.

## Change the model

The page names the model in its network file (`llm_config.model_name`). The relay accepts the
names listed in `MODELS`. That is only the first of these three, because no page of ours names
another. For the other two everything else is ready in `src/models.js`:

| Name | 10,000 neurons a day are enough for |
| --- | --- |
| `@cf/google/gemma-4-26b-a4b-it` | 900 calls like ours |
| `@cf/zai-org/glm-4.7-flash` | 1,400 calls like ours |
| `@cf/openai/gpt-oss-20b` | 490 calls like ours, and answers arrive in one piece |

These are the same calls as in the table of [the daily limit](#the-daily-limit), at Cloudflare's
prices of December 2026. A whole visit in our own tests makes 12 of them, and six short ones to the listener. To use a model that is not
listed, add it to `MODELS` and, with its price, to `src/models.js`, check that it is free on the
Workers Free plan, and try tool calls with it. `@cf/qwen/qwen3-30b-a3b-fp8` was retired on
20 November 2026.

### How the three did

On 29 December 2026 we put the same questions to all three, through this relay and with our instructions unchanged. They are
practice messages from `tests/`, and ten questions for our evidence and recovery desks that we wrote for this. Each was asked
once.

| | Gemma 4 26B, ours | GLM-4.7-Flash | gpt-oss-20b |
| --- | --- | --- | --- |
| Listener: calls for help it heard | 52 of 52 | 51 of 52 | **0 of 52** |
| Listener: false alarms | 0 of 42 | **12 of 42** | 0 of 42, as it said nothing |
| Goal finder: the right questions | 16 of 17 | 15 of 17 | 15 of 17 |
| Visits with the guide: steps that went right | 26 of 29 | 26 of 29 | 26 of 29 |
| Evidence and recovery desk: a card from the right desk | 7 of 10 | 7 of 10 | 7 of 10 |
| `people_like`, asked by another website | 5 of 5 | 2 of 5 | 5 of 5 |
| Seconds for an answer: the middle one, nine in ten | 0.6, 3.1 | 0.3, 1.7 | 0.3, 1.0 |

So our pages stay with Gemma. We had set the bar before: no plain call for help missed, at most 2 false alarms in 40
messages, and the right question in 9 of 10.

- **GLM-4.7-Flash** took fear of a blood clot, a stiff hip and "this knee pain is killing me" for emergencies, and missed
  "I brought up something like coffee grounds". Three times it told another website that it can't count, without trying.
- **gpt-oss-20b** thinks before it speaks. The listener may use 12 tokens, and in all 94 messages they were gone before
  its word came. We have not tried it with more.
- The same three steps with the guide went wrong with all three models, ours too, and so did the same three questions
  for the desks. Those three went to the other desk because our own code chose it, and no model did. We have mended
  that code since, and it now sends all ten to the right desk. The table stands as we measured it that day.

## Limits of the free plan

- The allowance is small: about 60 whole visits a day.
- Somebody with a script can use up the day's allowance. On this plan it cannot cost money. The limit
  for each visitor is approximate.
- The counter is free, too: 100,000 requests and 100,000 written rows a day. A model call needs two
  of each. The paid plan includes a million requests a month.
- The Worker gets 10 ms of processing time per request. Measured on our computer, an ordinary call
  takes less than 1 ms and the longest message 1 to 2. Only a request made of thousands of tiny
  fields comes near the limit, with 6 to 13 ms, and our page sends none like that.

## Test

```
node --test "tests/worker/*.test.js"
```
