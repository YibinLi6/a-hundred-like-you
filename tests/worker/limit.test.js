// The day's share of free AI: how it is counted, and what happens when it is used up.

import assert from "node:assert/strict";
import { test } from "node:test";
import { serveRelay } from "../../worker/dev.mjs";
import * as main from "../../worker/src/index.js";
import { neurons } from "../../worker/src/models.js";
import { makeRelay } from "../../worker/src/relay.js";
import { GEMMA, GLM, GPT_OSS, ORIGIN, OUR_CALLS, ask, makeEnv, post, readSettings, settled, sse } from "./fake.js";

const hi = () => ({ text: "Hi." });
const PER_CALL = 9.27282; // neurons for a call of USAGE, 900 tokens in and 40 out, with gemma
const GUESS = neurons(GEMMA, new TextEncoder().encode(JSON.stringify(ask())).length / 4, 200); // for the same call, before it begins
const near = (one, other) => Math.abs(one - other) < 0.001;
const statusOf = (response) => response.headers.get("X-Relay-Status");
const usedToday = (kept) => kept.get("day")?.used ?? 0;
const long = (bytes) => ask("x".repeat(bytes - JSON.stringify(ask("")).length));
// The answer to a request of 60 KB.
const large = () => ({
  raw: {
    choices: [{ message: { content: "Hi." } }],
    usage: { prompt_tokens: 15_000, completion_tokens: 100, total_tokens: 15_100 },
  },
});

// One call to its end, with all that the relay does after it.
async function call(env, body = ask(), options) {
  const response = await post(env, body, options);
  const text = await response.text();
  await settled(env);
  return { status: statusOf(response), text, response };
}

// Listens in on what the counter hears. `first` runs before each of its answers.
function listen(env, first = async () => {}) {
  const { COUNTER } = env,
    heard = [];
  env.COUNTER = {
    getByName: (name) => ({
      async fetch(request) {
        heard.push(await request.clone().json());
        await first(heard.length);
        return COUNTER.getByName(name).fetch(request);
      },
    }),
  };
  return heard;
}

// --- Counting ---------------------------------------------------------------------------------

test("a call counts what Workers AI says it took, at the price of its model", async () => {
  for (const [model, shape, expected] of [
    [GEMMA, "chat", PER_CALL],
    [GLM, "chat", 6.406],
    [GPT_OSS, "responses", 17.45472],
  ]) {
    for (const stream of [true, false]) {
      const { env, kept } = makeEnv(hi, { shape });
      await call(env, ask("hi", { model, stream }));
      assert.ok(near(usedToday(kept), expected), `${model}: ${usedToday(kept)}`);
      await call(env, ask("hi", { model, stream }));
      assert.ok(near(usedToday(kept), 2 * expected), `${model}, twice: ${usedToday(kept)}`);
    }
  }
});

test("every model that we offer has a price of its own, and one without counts as very dear", () => {
  const prices = { [GEMMA]: [9091, 27273], [GLM]: [5500, 36400], [GPT_OSS]: [18182, 27273] };
  for (const model of readSettings().vars.MODELS.split(",")) {
    assert.deepEqual([neurons(model, 1_000_000, 0), neurons(model, 0, 1_000_000)], prices[model], model);
    assert.ok(neurons("@cf/new/model", 1000, 100) > 5 * neurons(model, 1000, 100), model);
  }
});

test("without a word from Workers AI a call counts as a careful guess", async () => {
  for (const [bytes, tokensIn, tokensOut] of OUR_CALLS) {
    const pieces = Array(tokensOut).fill({ choices: [{ delta: { content: "a" } }] });
    const { env, kept } = makeEnv(() => ({ raw: sse(pieces) }));
    await call(env, long(bytes));
    const took = neurons(GEMMA, tokensIn, tokensOut);
    assert.ok(
      usedToday(kept) > took && usedToday(kept) < 2 * took + 3,
      `${bytes} bytes took ${took} and count as ${usedToday(kept)}`,
    );
  }
  // Of a whole answer nobody knows how long it became, so it counts as the longest there can be.
  const { env, kept } = makeEnv(() => ({ raw: { response: "Hi." } }));
  await call(env, ask("hi", { stream: false }));
  assert.ok(usedToday(kept) > neurons(GEMMA, 0, 1200));
});

test("a visitor who leaves in the middle has used what was written by then, and a little more", async () => {
  const word = new TextEncoder().encode(
    `data: ${JSON.stringify({ choices: [{ delta: { content: "on and on " } }] })}\n\n`,
  );
  const counted = async (pieces) => {
    const { env, kept } = makeEnv(() => ({
      raw: new ReadableStream({ pull: (controller) => controller.enqueue(word) }),
    }));
    const reader = (await post(env, ask())).body.getReader();
    for (let i = 0; i < pieces; i += 1) await reader.read();
    await reader.cancel();
    await settled(env);
    return usedToday(kept);
  };
  assert.ok((await counted(1)) > neurons(GEMMA, 0, 200));
  assert.ok((await counted(500)) > neurons(GEMMA, 0, 700));
});

test("a call whose end we never see has counted from its beginning", async () => {
  const { env, kept } = makeEnv(() => new Promise(() => {}), { vars: { MODEL_TIMEOUT_MS: "500" } });
  post(env, long(5000));
  await new Promise((resolve) => {
    setTimeout(resolve, 50);
  });
  assert.ok(usedToday(kept) > neurons(GEMMA, 5000 / 4, 100), String(usedToday(kept)));
});

test("a call that Workers AI does not take counts nothing", async () => {
  const { env, kept } = makeEnv(() => {
    throw new Error("3040: Capacity temporarily exceeded");
  });
  assert.equal((await call(env)).status, "busy");
  assert.ok(near(usedToday(kept), 0));
});

test("many copies of the relay at the same time come to the right sum", async () => {
  const { env, kept } = makeEnv(hi);
  const copies = Array.from({ length: 20 }, () => ({ ...env }));
  await Promise.all(copies.flatMap((copy) => Array.from({ length: 5 }, () => call(copy))));
  assert.ok(near(usedToday(kept), 100 * PER_CALL), String(usedToday(kept)));
});

test("a new day begins at 00:00 UTC, for the counter and for every copy", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-31T23:59:58Z") });
  const { env, kept } = makeEnv(hi, { vars: { DAILY_NEURONS: 6 } });
  assert.equal((await call(env)).status, "ok");
  assert.equal((await call(env)).status, "used-up");
  t.mock.timers.setTime(Date.parse("2026-12-31T23:59:59.999Z"));
  assert.equal((await call({ ...env })).status, "used-up"); // another copy asks the same counter
  t.mock.timers.setTime(Date.parse("2027-01-01T00:00:00Z"));
  assert.equal((await call(env)).status, "ok");
  assert.deepEqual([...kept.keys()], ["day"]);
  assert.equal(kept.get("day").day, "2027-01-01");
  assert.ok(near(usedToday(kept), PER_CALL));
});

test("a call over midnight takes nothing off the new day, and what it took more than its guess counts there", async (t) => {
  const midnight = Date.parse("2027-01-01T00:00:00Z");
  t.mock.timers.enable({ apis: ["Date"], now: midnight });
  // What the new day has counted when a call of yesterday is over and another copy has had one of today. The report
  // of its end leaves before midnight and arrives after it, or the call itself takes that long.
  const sumOfToday = async (end, isToldBefore) => {
    t.mock.timers.setTime(midnight - 2000);
    let finish = () => {};
    const { env, kept } = makeEnv(async (model, input, count) => {
      if (count === 1)
        await new Promise((resolve) => {
          finish = resolve;
        });
      return count === 1 ? end() : hi();
    });
    listen(env, async (count) => {
      if (count === 2) t.mock.timers.setTime(midnight);
    });
    const late = call(env);
    await new Promise((resolve) => {
      setTimeout(resolve, 5);
    });
    assert.ok(near(usedToday(kept), GUESS), "yesterday has counted the guess");
    if (!isToldBefore) {
      t.mock.timers.setTime(midnight);
      await call({ ...env });
    }
    finish();
    await late;
    if (isToldBefore) await call({ ...env });
    assert.equal(kept.get("day").day, "2027-01-01");
    return usedToday(kept);
  };
  for (const isToldBefore of [true, false]) {
    const refused = await sumOfToday(() => {
        throw new Error("3040: Capacity temporarily exceeded");
      }, isToldBefore),
      dearer = await sumOfToday(hi, isToldBefore);
    assert.ok(near(refused, PER_CALL), `${refused}`);
    assert.ok(near(dearer, PER_CALL + PER_CALL - GUESS), `${dearer}`);
  }
});

// --- The limit --------------------------------------------------------------------------------

test("the limit is one setting, and without a number that can be read our free AI is off", async () => {
  assert.equal(readSettings().vars.DAILY_NEURONS, 50_000);
  for (const DAILY_NEURONS of [0, "0", "", undefined, null, "10,000", -5, Infinity]) {
    const { env, seen } = makeEnv(hi, { vars: { DAILY_NEURONS } });
    const heard = listen(env);
    assert.equal((await call(env)).status, "used-up", String(DAILY_NEURONS));
    assert.deepEqual([seen.length, heard.length], [0, 0], "neither the model nor the counter is asked");
  }
  assert.equal((await call(makeEnv(hi, { vars: { DAILY_NEURONS: "500" } }).env)).status, "ok");
});

test("at our limit a visitor gets exactly what they get at Cloudflare's", async () => {
  const theirs = makeEnv(() => {
    throw new Error("3036: you have used up your daily free allocation of 10,000 neurons");
  }).env;
  const ours = makeEnv(hi, { vars: { DAILY_NEURONS: 6 } }).env;
  await call(ours);
  const off = makeEnv(hi, { vars: { DAILY_NEURONS: 0 } }).env;
  const seenBy = async (env, stream) => {
    const { response, text } = await call(env, ask("hi", { stream }));
    return {
      status: response.status,
      headers: [...response.headers],
      text: text.replaceAll(/"id":"[^"]*"|"created":\d+/g, ""),
    };
  };
  for (const stream of [true, false]) {
    const expected = await seenBy(theirs, stream);
    assert.match(expected.text, /Our free AI allowance for today is used up\./);
    assert.deepEqual(await seenBy(ours, stream), expected);
    assert.deepEqual(await seenBy(off, stream), expected);
  }
});

test("near the limit only as many calls begin as still fit, whichever copy they come to", async () => {
  const { env, seen, kept } = makeEnv(hi, { vars: { DAILY_NEURONS: 6 } }); // one call is guessed at 5.8
  const answers = await Promise.all(Array.from({ length: 10 }, () => call({ ...env })));
  assert.deepEqual(answers.map(({ status }) => status).sort(), ["ok", ...Array(9).fill("used-up")]);
  assert.equal(seen.length, 1);
  assert.ok(near(usedToday(kept), PER_CALL));
});

test("nobody waits for the counter while much is left", async () => {
  const { env, seen } = makeEnv(hi);
  const heard = listen(env, () => new Promise(() => {})); // it never answers
  const started = performance.now();
  const response = await post(env, ask());
  assert.match(await response.text(), /Hi\./);
  assert.ok(performance.now() - started < 1000);
  assert.deepEqual([statusOf(response), seen.length], ["ok", 1]);
  assert.ok(heard.length >= 1, "the counter hears of the call meanwhile");
});

test("Cloudflare is asked to wait for both reports, because the answer may be over before them", async () => {
  const { env } = makeEnv(hi);
  const reports = [];
  const request = new Request("https://relay.example/v1/chat/completions", {
    method: "POST",
    headers: { Origin: ORIGIN },
    body: JSON.stringify(ask()),
  });
  const response = await makeRelay().fetch(request, env, {
    waitUntil: (promise) => {
      reports.push(promise);
    },
  });
  await response.text();
  assert.equal(reports.length, 2);
  for (const report of reports) assert.ok(report instanceof Promise);
});

test("near the limit the counter is asked before the model starts", async () => {
  const { env, seen, kept } = makeEnv(hi, { vars: { DAILY_NEURONS: 1000 } });
  let hasAnswered = () => {},
    waits = Promise.resolve();
  listen(env, () => waits);
  kept.set("day", { day: new Date().toISOString().slice(0, 10), used: 899 });
  await call(env); // this copy did not know yet, and now it does
  assert.equal(seen.length, 1);
  waits = new Promise((resolve) => {
    hasAnswered = resolve;
  });
  const answer = call(env);
  await new Promise((resolve) => {
    setTimeout(resolve, 50);
  });
  assert.equal(seen.length, 1, "the model waits");
  hasAnswered();
  assert.equal((await answer).status, "ok");
  assert.equal(seen.length, 2);
});

test("a copy that has not heard yet that the day is used up begins a few calls at most, and no long one", async () => {
  const usedUp = () => {
    const made = makeEnv(hi);
    made.kept.set("day", { day: new Date().toISOString().slice(0, 10), used: 10_000 });
    listen(
      made.env,
      () =>
        new Promise((resolve) => {
          setTimeout(resolve, 100);
        }),
    );
    return made;
  };
  const rush = usedUp();
  const answers = await Promise.all(Array.from({ length: 50 }, () => call(rush.env, long(5000)))); // 16.8 neurons each, at a guess
  assert.equal(rush.seen.length, 5); // 84 neurons. One more would be over 100
  assert.deepEqual(answers.map(({ status }) => status).sort(), [...Array(5).fill("ok"), ...Array(45).fill("used-up")]);
  const single = usedUp();
  assert.equal((await call(single.env, long(60_000))).status, "used-up");
  assert.equal(single.seen.length, 0);
});

test("after a no, a copy does not ask again for a minute", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-24T12:00:00Z") });
  const { env, kept } = makeEnv(hi, { vars: { DAILY_NEURONS: 6 } });
  const heard = listen(env);
  await call(env);
  await call(env);
  const asked = heard.length;
  for (let i = 0; i < 5; i += 1) assert.equal((await call(env)).status, "used-up");
  assert.equal(heard.length, asked);
  kept.clear(); // as if the guesses had been too high
  t.mock.timers.setTime(Date.parse("2026-12-24T12:01:01Z"));
  assert.equal((await call(env)).status, "ok");
});

// --- What is left -----------------------------------------------------------------------------

const leftOf = (response) => response.headers.get("X-Relay-Left");
const look = async (env) => (await post(env, "", { method: "GET", path: "/v1/allowance" })).json();
const at = (used) => ({ day: new Date().toISOString().slice(0, 10), used });

test("every answer says how much of the day is left for everybody", async () => {
  const { env, kept } = makeEnv(hi, { vars: { DAILY_NEURONS: 1000 } });
  kept.set("day", at(500));
  assert.equal(leftOf((await call(env)).response), "50"); // it was guessed at 5.8 while it ran: 49.4
  kept.set("day", at(700));
  assert.equal(leftOf((await call(env)).response), "30");
  kept.set("day", at(999));
  await call(env); // this copy did not know yet
  const { response, status } = await call(env);
  assert.deepEqual([status, leftOf(response)], ["used-up", "0"]);
});

test("whoever only wants to know what is left hears it without using anything up", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-24T18:30:00Z") });
  const { env, seen, kept } = makeEnv(hi, { vars: { DAILY_NEURONS: 1000 } });
  kept.set("day", at(380));
  const heard = listen(env),
    about = { model: GEMMA, neurons_a_day: 1000, back_at: "2026-12-25T00:00:00.000Z" };
  assert.deepEqual(await look(env), { ...about, percent_left: 62 }, "a copy that has just begun asks the counter");
  for (let i = 0; i < 5; i += 1) await look(env);
  assert.equal(heard.length, 1, "and does not ask again at once");
  assert.deepEqual([seen.length, usedToday(kept)], [0, 380]);
  kept.set("day", at(900));
  t.mock.timers.setTime(Date.parse("2026-12-24T18:30:11Z"));
  assert.deepEqual(await look(env), { ...about, percent_left: 10 });
  t.mock.timers.setTime(Date.parse("2026-12-25T00:00:00Z"));
  assert.deepEqual(await look(env), { ...about, percent_left: 100, back_at: "2026-12-26T00:00:00.000Z" });
  assert.equal((await look(makeEnv(hi, { vars: { DAILY_NEURONS: 0 } }).env)).percent_left, 0);
});

test("an answer of the counter that comes late does not take a copy back to an older sum", async () => {
  const { env, kept } = makeEnv(hi, { vars: { DAILY_NEURONS: 1000 } });
  const { COUNTER } = env;
  let sent = 0,
    letGo = () => {};
  env.COUNTER = {
    getByName: (name) => ({
      async fetch(request) {
        const isFirst = (sent += 1) === 1,
          answer = await COUNTER.getByName(name).fetch(request);
        if (isFirst)
          await new Promise((resolve) => {
            letGo = resolve;
          });
        return answer;
      },
    }),
  };
  await (await post(env, ask())).text(); // the counter's answer to its first report is on its way for a while
  kept.set("day", at(700)); // what the other copies have used meanwhile
  await (await post(env, ask())).text();
  await new Promise((resolve) => {
    setTimeout(resolve, 20);
  });
  letGo();
  await settled(env);
  assert.equal((await look(env)).percent_left, 30);
});

test("to ask what is left writes nothing", async () => {
  const { env, kept } = makeEnv(hi);
  let written = 0;
  const { set } = kept;
  kept.set = (...given) => {
    written += 1;
    return set.apply(kept, given);
  };
  await look(env);
  assert.equal(written, 0);
  await call(env);
  assert.equal(written, 2, "a call is counted when it begins and when it is over");
  await look({ ...env });
  assert.equal(written, 2);
});

test("a copy that has heard nothing from the counter says nothing about what is left", async () => {
  const { env } = makeEnv(hi);
  env.COUNTER = {
    getByName: () => ({
      fetch: async () => {
        throw new Error("Durable Object is overloaded.");
      },
    }),
  };
  const { response, status } = await call(env);
  assert.deepEqual([status, leftOf(response)], ["ok", null]);
  assert.equal((await look(env)).percent_left, null);
});

test("what refused calls were taken for comes back, and a copy sees that there is something left again", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-24T12:00:00Z") });
  const { env, kept } = makeEnv(hi, { vars: { DAILY_NEURONS: 1000 } });
  kept.set("day", at(1000));
  assert.equal((await look(env)).percent_left, 0);
  kept.set("day", at(400)); // another copy had begun calls that Workers AI did not take
  t.mock.timers.setTime(Date.parse("2026-12-24T12:00:11Z"));
  assert.equal((await look(env)).percent_left, 60);
});

// --- When the counter fails -------------------------------------------------------------------

test("when the counter fails the answer still comes, but not for ever, and nothing is forgotten", async () => {
  const { env, seen, kept } = makeEnv(large);
  const took = neurons(GEMMA, 15_000, 100); // 139
  let isDown = true;
  listen(env, async () => {
    if (isDown) throw new Error("Durable Object is overloaded.");
  });
  const statuses = [];
  for (let i = 0; i < 10; i += 1) statuses.push((await call(env, long(60_000))).status);
  assert.deepEqual(statuses, [...Array(7).fill("ok"), ...Array(3).fill("unavailable")]);
  assert.equal(seen.length, 7, "then no model is asked any more");
  assert.equal(usedToday(kept), 0);
  isDown = false;
  assert.equal((await call(env, long(60_000))).status, "ok");
  assert.ok(near(usedToday(kept), 8 * took), "the counter hears of all that it has missed");
});

test("a counter that fails after the day is used up opens nothing again", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-24T12:00:00Z") });
  const { env, seen, kept } = makeEnv(hi);
  let isDown = false;
  listen(env, async () => {
    if (isDown) throw new Error("Durable Object is overloaded.");
  });
  kept.set("day", at(10_000));
  assert.equal((await look(env)).percent_left, 0);
  isDown = true;
  t.mock.timers.setTime(Date.parse("2026-12-24T12:01:01Z"));
  assert.equal((await call(env)).status, "used-up");
  assert.equal(seen.length, 0);
});

test("whatever gets lost between a copy and the counter, the sum is never less than what was used", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-24T12:00:00Z") });
  const fates = ["arrives", "is lost on its way", "is heard, but its answer is lost"],
    wrong = [];
  for (let run = 0; run < 3 ** 4; run += 1) {
    const { env, kept } = makeEnv((model, input, count) => {
      if (count === 1) throw new Error("3040: Capacity temporarily exceeded");
      return hi();
    });
    const { COUNTER } = env,
      own = [0, 1, 2, 3].map((place) => fates[Math.floor(run / 3 ** place) % 3]);
    let sent = 0;
    env.COUNTER = {
      getByName: (name) => ({
        async fetch(request) {
          const fate = own[sent] ?? fates[0];
          sent += 1;
          if (fate === fates[1]) throw new Error("Network connection lost.");
          const answer = await COUNTER.getByName(name).fetch(request);
          if (fate === fates[2]) throw new Error("Network connection lost.");
          return answer;
        },
      }),
    };
    kept.set("day", at(500));
    await call(env); // Workers AI refuses this one, so its whole guess goes back
    await call(env);
    t.mock.timers.setTime(Date.now() + 11_000);
    await look(env); // this sends what is still to be sent
    const used = usedToday(kept) - 500;
    if (used < PER_CALL - 0.001) wrong.push(`${used.toFixed(1)}: ${own.join(", ")}`);
  }
  assert.deepEqual(wrong, [], `one call was used, ${PER_CALL} neurons`);
});

test("a counter that never answers holds nobody up for long, not even near the limit", async () => {
  const { env } = makeEnv(hi, { vars: { DAILY_NEURONS: 6 } });
  env.COUNTER = { getByName: () => ({ fetch: () => new Promise(() => {}) }) };
  const started = performance.now();
  const response = await post(env, ask());
  assert.equal(statusOf(response), "ok");
  assert.ok(performance.now() - started < 3000);
});

test("a counter that is not there is one that fails", async () => {
  const { env, seen } = makeEnv(large, { vars: { COUNTER: undefined } });
  for (let i = 0; i < 10; i += 1) await call(env, long(60_000));
  assert.equal(seen.length, 7);
});

// --- What is kept -----------------------------------------------------------------------------

test("the counter hears numbers and the date, keeps the sum of a day, and has nothing about a visitor", async () => {
  const { env, kept } = makeEnv(hi);
  const heard = listen(env);
  await call(env, ask("My name is Ada and my knee hurts."), { headers: { "cf-connecting-ip": "203.0.113.9" } });
  assert.equal(heard.length, 2);
  for (const message of heard) {
    const { date, ...numbers } = message;
    assert.match(date, /^\d{4}-\d\d-\d\d$/);
    assert.deepEqual(Object.keys(numbers), ["spent", "wants", "limit"]);
    for (const value of Object.values(numbers)) assert.equal(typeof value, "number");
  }
  assert.deepEqual([...kept.keys()], ["day"]);
  assert.deepEqual(Object.keys(kept.get("day")), ["day", "used"]);
  assert.match(kept.get("day").day, /^\d{4}-\d\d-\d\d$/);
  assert.equal(typeof kept.get("day").used, "number");
});

test("Cloudflare finds the counter that the settings name", () => {
  const {
    durable_objects: {
      bindings: [binding],
    },
    exports,
    migrations,
    main: file,
  } = readSettings();
  assert.equal(file, "src/index.js");
  assert.deepEqual(exports, { [binding.class_name]: { type: "durable-object", storage: "sqlite" } });
  assert.equal(migrations, undefined, "wrangler takes only one of the two");
  assert.deepEqual(Object.keys(main).sort(), [binding.class_name, "default"].sort());
  assert.equal(typeof main.default.fetch, "function");
});

// --- One visitor ------------------------------------------------------------------------------

test("a long request counts as several, and one connection as one visitor", async () => {
  const asked = [];
  const vars = {
    RATE_LIMITER: {
      limit: async (what) => {
        asked.push(what);
        return { success: true };
      },
    },
  };
  const { env } = makeEnv(hi, { vars });
  const from = async (address, body) => {
    await call(env, body, { headers: { "cf-connecting-ip": address } });
    return asked.at(-1);
  };
  for (const [bytes, delta] of [
    [300, 1],
    [6085, 1],
    [8192, 1],
    [8193, 2],
    [65_536, 8],
  ]) {
    assert.equal((await from("203.0.113.9", long(bytes))).delta, delta, `${bytes} bytes`);
  }
  const { key } = await from("2001:db8:1:2::1");
  for (const same of ["2001:db8:1:2:3:4:5:6", "2001:db8:1:2::", "2001:db8:1:2:ffff::9"])
    assert.equal((await from(same)).key, key, same);
  for (const other of ["2001:db8:1:3::1", "2001:db8::1", "2001:db8:1::2:0:0:1", "::1", "203.0.113.9"])
    assert.notEqual((await from(other)).key, key, other);
  assert.equal((await from("2001:db8::1")).key, (await from("2001:db8:0:0:5::1")).key);
  assert.notEqual((await from("::ffff:203.0.113.9")).key, (await from("::ffff:203.0.113.10")).key);
  assert.match(key, /^[0-9a-f]{32}$/);
});

// --- On this computer -------------------------------------------------------------------------

test("the relay on this computer shows what a visitor sees when the day is used up", async () => {
  const server = await serveRelay({ port: 0, origin: ORIGIN, modelUrl: "http://localhost:9", dailyNeurons: "0" });
  try {
    const response = await fetch(`http://localhost:${server.address().port}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify(ask()),
    });
    assert.deepEqual([response.status, statusOf(response)], [200, "used-up"]);
    assert.match(await response.text(), /used up/);
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
