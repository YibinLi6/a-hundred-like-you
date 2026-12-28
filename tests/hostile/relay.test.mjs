// Our free AI under a flood, on this computer and with a stand-in for the AI. The relay has a phrase that every agent
// of ours says, and everybody can read it in our code. So what holds is the day's limit and the limit for each visitor.

import assert from "node:assert/strict";
import { test } from "node:test";
import { GEMMA, ORIGIN, SYSTEM, ask, makeEnv, post, readSettings, settled } from "../worker/fake.js";

const {
  ratelimits: [{ simple }],
  vars: { DAILY_NEURONS },
} = readSettings();
/** The answer to a request of 60 KB. */
const large = () => ({
  raw: {
    choices: [{ message: { content: "Hi." } }],
    usage: { prompt_tokens: 15_000, completion_tokens: 100, total_tokens: 15_100 },
  },
});
const long = ask("x".repeat(60_000 - JSON.stringify(ask("")).length));
const usedIn = (kept) => kept.get("day")?.used ?? 0;

/** Cloudflare's limit as its settings say it, for one minute. */
function oneMinute() {
  const left = new Map();
  return {
    limit: async ({ key, delta = 1 }) => {
      const rest = (left.get(key) ?? simple.limit) - delta;
      if (rest >= 0) left.set(key, rest);
      return { success: rest >= 0 };
    },
  };
}

/** So many long calls at once, each from the address that addressOf(n) gives. */
async function flood(calls, vars, addressOf = () => "203.0.113.9") {
  const { env, kept } = makeEnv(large, { vars });
  for (let sent = 0; sent < calls; sent += 25) {
    const some = await Promise.all(
      Array.from({ length: Math.min(25, calls - sent) }, (_, i) =>
        post(env, long, { headers: { "cf-connecting-ip": addressOf(sent + i) } }),
      ),
    );
    await Promise.all(some.map((response) => response.text()));
    await settled(env);
  }
  return usedIn(kept);
}

test("in a minute one visitor can take no more than a twentieth of the day, however much they send", async () => {
  const used = await flood(200, { DAILY_NEURONS, RATE_LIMITER: oneMinute() });
  assert.ok(used > 0 && used <= DAILY_NEURONS / 18, `${Math.round(used)} of ${DAILY_NEURONS}`);
});

test("whoever has many addresses can use up the day, and it ends there", async () => {
  const calls = Math.ceil(DAILY_NEURONS / 50),
    used = await flood(calls, { DAILY_NEURONS, RATE_LIMITER: oneMinute() }, (n) => `203.0.${n >> 8}.${n & 255}`);
  assert.ok(used >= 0.9 * DAILY_NEURONS && used <= 1.6 * DAILY_NEURONS, `${Math.round(used)} of ${DAILY_NEURONS}`);
});

test("from another page, without our phrase or with a dearer model it answers nothing", async () => {
  const { env, kept } = makeEnv(large),
    body = JSON.parse(JSON.stringify(long));
  const answers = await Promise.all([
    post(env, long, { headers: { Origin: "https://other.example" } }),
    post(env, { ...body, messages: body.messages.filter(({ role }) => role !== SYSTEM.role) }),
    post(env, { ...body, model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast" }),
  ]);
  assert.deepEqual(
    answers.map(({ status }) => status),
    [403, 403, 400],
  );
  await settled(env);
  assert.equal(usedIn(kept), 0);
  assert.equal((await post(env, long, { headers: { Origin: ORIGIN } })).status, 200, `${GEMMA} from our page`);
});
