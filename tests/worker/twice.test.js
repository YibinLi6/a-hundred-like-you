// A call that gets stuck: the relay asks a second time, and the visitor gets whichever answers first.

import assert from "node:assert/strict";
import { test } from "node:test";
import { neurons } from "../../worker/src/models.js";
import { GEMMA, ask, makeEnv, post, readSettings, settled, sse } from "./fake.js";

const { SECOND_TRY_MS, SECOND_TRY_FOR_ONE_WORD_MS } = readSettings().vars;
const PER_CALL = 9.27282; // neurons for a call of USAGE, 900 tokens in and 40 out, with gemma
const guessed = (body, tokensOut = 200) => neurons(GEMMA, JSON.stringify(body).length / 4, tokensOut);
const near = (one, other) => assert.ok(Math.abs(one - other) < 0.001, `${one}, not ${other}`);
const usedToday = (kept) => kept.get("day")?.used ?? 0;
const triesOf = (response) => response.headers.get("X-Relay-Tries");
const statusOf = (response) => response.headers.get("X-Relay-Status");
const used = (percent) => ({ day: new Date().toISOString().slice(0, 10), used: 100 * percent }); // of 10,000

/** All that can happen before the clock goes on. */
const quiet = async () => {
  for (let i = 0; i < 20; i += 1) await new Promise(setImmediate);
};

/** The relay with a clock and a model that the test moves by hand. Each call waits until the test says what becomes of it. */
function byHand(t, vars = {}) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const calls = [];
  const made = makeEnv(
    (model, input, n, signal) =>
      new Promise((resolve, reject) => {
        calls.push({ input, signal, answers: resolve, fails: (words) => reject(new Error(words)) });
        signal.addEventListener("abort", () => reject(signal.reason)); // as the fetch behind Workers AI does
      }),
    { vars: { SECOND_TRY_MS, SECOND_TRY_FOR_ONE_WORD_MS, ...vars } },
  );
  const pass = async (ms) => {
    await quiet();
    t.mock.timers.tick(ms);
    await quiet();
  };
  // A timer that is stopped only after the reset would stop one of the next clock.
  const over = async () => {
    await quiet();
    t.mock.timers.reset();
  };
  return { ...made, calls, pass, over };
}

/** An answer that comes piece by piece, whenever the test says so. */
function pieceByPiece() {
  let to;
  const made = { cancelled: false };
  made.raw = new ReadableStream({
    start: (controller) => {
      to = controller;
    },
    cancel: () => {
      made.cancelled = true;
    },
  });
  made.says = (delta) => to.enqueue(new TextEncoder().encode(`data: ${JSON.stringify({ choices: [{ delta }] })}\n\n`));
  return made;
}

/** What the page reads in a streamed answer. It also has to be whole: one beginning, one end. */
async function read(response) {
  const lines = (await response.text())
    .split("\n\n")
    .filter(Boolean)
    .map((line) => line.replace("data: ", ""));
  assert.equal(lines.pop(), "[DONE]");
  const events = lines.map((line) => JSON.parse(line));
  assert.equal(new Set(events.map(({ id }) => id)).size, 1);
  assert.equal(events.filter(({ choices: [{ delta }] }) => delta.role).length, 1);
  assert.equal(events.filter(({ choices: [choice] }) => choice.finish_reason).length, 1);
  return events.map(({ choices: [{ delta }] }) => delta.content ?? "").join("");
}

test("the relay that goes online asks a second time after 2.5 seconds", () => {
  assert.equal(SECOND_TRY_MS, 2500);
});

test("whoever wants one word waits 1.2 seconds, and whoever wants more doesn't", async (t) => {
  assert.equal(SECOND_TRY_FOR_ONE_WORD_MS, 1200);
  for (const [most, after] of [
    [12, SECOND_TRY_FOR_ONE_WORD_MS],
    [16, SECOND_TRY_FOR_ONE_WORD_MS],
    [17, SECOND_TRY_MS],
    [undefined, SECOND_TRY_MS],
  ]) {
    const { env, calls, pass, over } = byHand(t),
      asked = post(env, ask("Is anybody in danger?", { max_tokens: most }));
    await pass(after - 1);
    assert.equal(calls.length, 1, `${most} tokens, a moment before`);
    await pass(1);
    assert.equal(calls.length, 2, `${most} tokens`);
    calls[1].answers({ text: "NO" });
    const response = await asked;
    assert.deepEqual([await read(response), triesOf(response), calls[0].signal.aborted], ["NO", "2", true]);
    await over();
  }
});

test("a call that answers in time stays the only one", async (t) => {
  const { env, calls, pass, kept } = byHand(t),
    asked = post(env, ask());
  await pass(SECOND_TRY_MS - 1);
  calls[0].answers({ text: "One." });
  const response = await asked;
  await pass(60_000);
  assert.equal(await read(response), "One.");
  await settled(env);
  assert.deepEqual([calls.length, triesOf(response)], [1, null]);
  near(usedToday(kept), PER_CALL);
});

test("the first is late and the second quick: the second is the answer, the first is let go, and both count", async (t) => {
  const { env, calls, pass, kept } = byHand(t),
    asked = post(env, ask());
  await pass(SECOND_TRY_MS - 1);
  assert.equal(calls.length, 1);
  await pass(1);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1].input, calls[0].input, "the same is asked");
  calls[1].answers({ text: "Two." });
  const response = await asked;
  assert.equal(calls[0].signal.aborted, true);
  assert.deepEqual([await read(response), statusOf(response), triesOf(response)], ["Two.", "ok", "2"]);
  await settled(env);
  near(usedToday(kept), PER_CALL + guessed(ask()));
});

test("the first comes when the second has just begun: the first is the answer, and both count", async (t) => {
  const { env, calls, pass, kept } = byHand(t),
    asked = post(env, ask());
  await pass(SECOND_TRY_MS);
  await pass(100);
  calls[0].answers({ text: "One." });
  const response = await asked;
  assert.equal(calls[1].signal.aborted, true);
  assert.deepEqual([await read(response), triesOf(response)], ["One.", "2"]);
  await settled(env);
  near(usedToday(kept), PER_CALL + guessed(ask()));
});

test("both are late: there is never a third", async (t) => {
  const { env, calls, pass } = byHand(t),
    asked = post(env, ask());
  for (let i = 0; i < 5; i += 1) await pass(SECOND_TRY_MS);
  assert.equal(calls.length, 2);
  calls[1].answers({ text: "Two." });
  assert.equal(await read(await asked), "Two.");
  await pass(60_000);
  assert.equal(calls.length, 2);
});

test("neither ever answers: the visitor hears that our free AI is busy, as late as with one call", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: Date.parse("2027-01-05T12:00:00Z") });
  const { env, seen } = makeEnv(() => new Promise(() => {}), { vars: { SECOND_TRY_MS } });
  let response = null;
  post(env, ask()).then((it) => {
    response = it;
  });
  for (const ms of [SECOND_TRY_MS, 44_999 - SECOND_TRY_MS]) {
    await quiet();
    t.mock.timers.tick(ms);
  }
  await quiet();
  assert.equal(response, null);
  t.mock.timers.tick(1);
  await quiet();
  assert.deepEqual([statusOf(response), seen.length], ["busy", 2]);
  assert.ok(seen.every(({ signal }) => signal.aborted));
});

test("one of the two fails or says nothing: the other one is the answer", async (t) => {
  for (const [broken, whole] of [
    [0, 1],
    [1, 0],
  ]) {
    for (const breaks of [
      (call) => call.fails("3040: Capacity temporarily exceeded"),
      (call) => call.answers({ text: "" }),
      (call) => call.answers({ raw: sse([], { fail: new Error("lost") }) }),
    ]) {
      const { env, calls, pass, over } = byHand(t),
        asked = post(env, ask());
      await pass(SECOND_TRY_MS);
      breaks(calls[broken]);
      await pass(5000);
      assert.equal(calls[whole].signal.aborted, false, "it is still waited for");
      calls[whole].answers({ text: "Here." });
      const response = await asked;
      assert.deepEqual([await read(response), statusOf(response), calls.length], ["Here.", "ok", 2]);
      await over();
    }
  }
});

test("a second call that Workers AI does not take counts nothing", async (t) => {
  const { env, calls, pass, kept } = byHand(t),
    asked = post(env, ask());
  await pass(SECOND_TRY_MS);
  calls[1].fails("3040: Capacity temporarily exceeded");
  await quiet();
  calls[0].answers({ text: "One." });
  await read(await asked);
  await settled(env);
  near(usedToday(kept), PER_CALL);
});

test("both fail: the visitor reads why the first one did", async (t) => {
  for (const order of [
    [0, 1],
    [1, 0],
  ]) {
    const { env, calls, pass, over } = byHand(t),
      asked = post(env, ask()),
      words = ["3040: Capacity temporarily exceeded", "5028: this model was deprecated"];
    await pass(SECOND_TRY_MS);
    for (const n of order) {
      calls[n].fails(words[n]);
      await quiet();
    }
    assert.equal(statusOf(await asked), "busy");
    await over();
  }
});

test("a call that has failed is not asked again", async (t) => {
  for (const [words, status] of [
    ["3036: you have used up your daily free allocation", "used-up"],
    ["3040: Capacity temporarily exceeded", "busy"],
    ["5007: the request is too long", "unavailable"],
  ]) {
    const { env, calls, pass, over } = byHand(t),
      asked = post(env, ask());
    await quiet();
    calls[0].fails(words);
    const response = await asked;
    await pass(60_000);
    assert.deepEqual([statusOf(response), calls.length, triesOf(response)], [status, 1, null]);
    await over();
  }
});

test("a stream that has opened and brings nothing for the page is stuck, too, and none of it is passed on", async (t) => {
  const { env, calls, pass } = byHand(t),
    asked = post(env, ask()),
    stuck = pieceByPiece();
  await quiet();
  calls[0].answers(stuck);
  stuck.says({ role: "assistant", content: "" });
  stuck.says({ tool_calls: [{ index: 0, id: "a", function: { name: "website_look", arguments: "{" } }] });
  await pass(SECOND_TRY_MS);
  calls[1].answers({ text: "Two." });
  const response = await asked;
  assert.equal(await read(response), "Two.");
  assert.equal(stuck.cancelled, true);
});

test("once the page has a word of it, an answer is never begun again, however long it pauses", async (t) => {
  const { env, calls, pass } = byHand(t),
    asked = post(env, ask()),
    slow = pieceByPiece();
  await quiet();
  calls[0].answers(slow);
  slow.says({ content: "Some " });
  const reader = (await asked).body.getReader();
  assert.match(new TextDecoder().decode((await reader.read()).value), /"Some "/);
  await pass(5 * SECOND_TRY_MS);
  assert.equal(calls.length, 1);
  await reader.cancel();
  assert.equal(slow.cancelled, true, "and it ends when the page has read enough, also while it pauses");
});

test("an answer that is not streamed is asked for a second time in the same way", async (t) => {
  const body = ask("Hello", { stream: false });
  for (const winner of [0, 1]) {
    const { env, calls, pass, kept, over } = byHand(t),
      asked = post(env, body);
    await pass(SECOND_TRY_MS);
    calls[winner].answers({ text: `Call ${winner}.` });
    const response = await asked,
      { choices, usage } = await response.json();
    assert.deepEqual([choices.length, choices[0].message.content, usage.completion_tokens], [1, `Call ${winner}.`, 40]);
    assert.deepEqual([calls.length, triesOf(response), calls[1 - winner].signal.aborted], [2, "2", true]);
    await settled(env);
    // Nobody knows how much of it was written, so it counts as the longest there can be.
    near(usedToday(kept), PER_CALL + guessed(body, 1200));
    await over();
  }
});

test("when the visitor goes, every call ends, and none begins", async (t) => {
  for (const [after, begun] of [
    [SECOND_TRY_MS - 1, 1],
    [SECOND_TRY_MS, 2],
  ]) {
    const visitor = new AbortController(),
      { env, calls, pass, kept, over } = byHand(t),
      asked = post(env, ask(), { signal: visitor.signal });
    await pass(after);
    visitor.abort();
    await pass(60_000);
    assert.equal(calls.length, begun);
    assert.ok(calls.every(({ signal }) => signal.aborted));
    await asked;
    await settled(env);
    near(usedToday(kept), begun * guessed(ask()));
    await over();
  }
});

test("when the visitor goes in the middle of an answer, the model may stop between two words", async (t) => {
  const visitor = new AbortController(),
    { env, calls, pass } = byHand(t),
    asked = post(env, ask(), { signal: visitor.signal }),
    slow = pieceByPiece();
  await pass(SECOND_TRY_MS);
  calls[1].answers(slow);
  slow.says({ content: "Some " });
  await (await asked).body.getReader().read();
  visitor.abort();
  await quiet();
  assert.equal(slow.cancelled, true);
});

test("an answer that begins after it was let go is ended, too", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const late = pieceByPiece();
  let begins;
  const { env } = makeEnv(
    (model, input, n) =>
      n === 1
        ? new Promise((resolve) => {
            begins = () => resolve(late);
          })
        : { text: "Two." },
    { vars: { SECOND_TRY_MS } },
  );
  const asked = post(env, ask());
  await quiet();
  t.mock.timers.tick(SECOND_TRY_MS);
  assert.equal(await read(await asked), "Two.");
  begins();
  await quiet();
  assert.equal(late.cancelled, true);
});

test("near the end of the day's share there is no second call", async (t) => {
  for (const [percent, expected] of [
    [89, 2],
    [90, 1],
    [99, 1],
  ]) {
    const { env, calls, pass, kept, over } = byHand(t);
    kept.set("day", used(percent));
    const asked = post(env, ask()); // this copy hears only now what the others have used
    await pass(SECOND_TRY_MS);
    assert.equal(calls.length, expected, `${percent} percent used`);
    calls[0].answers({ text: "One." });
    assert.equal(await read(await asked), "One.");
    await over();
  }
});

test("while the counter is out of order there is no second call", async (t) => {
  const { env, calls, pass } = byHand(t, {
    COUNTER: {
      getByName: () => ({
        fetch: async () => {
          throw new Error("Durable Object is overloaded.");
        },
      }),
    },
  });
  const asked = post(env, ask());
  await pass(SECOND_TRY_MS);
  assert.equal(calls.length, 1);
  calls[0].answers({ text: "One." });
  assert.equal(await read(await asked), "One.");
});

test("the limit for a visitor counts what the page asks, not the second call", async (t) => {
  let counted = 0;
  const { env, calls, pass } = byHand(t, {
    RATE_LIMITER: {
      limit: async ({ delta }) => {
        counted += delta;
        return { success: true };
      },
    },
  });
  const asked = post(env, ask());
  while (calls.length === 0) await quiet(); // the visitor's address is made unreadable first
  await pass(SECOND_TRY_MS);
  assert.deepEqual([calls.length, counted], [2, 1]);
  calls[1].answers({ text: "Two." });
  await asked;
});

test("0 switches it off, and so does a setting that is missing or no number", async (t) => {
  for (const off of [0, "0", undefined, "soon", -1]) {
    const { env, calls, pass, over } = byHand(t, { SECOND_TRY_MS: off }),
      asked = post(env, ask());
    await pass(30_000);
    assert.equal(calls.length, 1, String(off));
    calls[0].answers({ text: "One." });
    assert.equal(await read(await asked), "One.");
    await over();
  }
});
