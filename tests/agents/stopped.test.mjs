// Whoever stops a message, or switches the AI off while it reads, has stopped it at that moment: nobody else is asked, and
// nothing more of it is said. The page may have said something of its own meanwhile, such as "The AI is off.", and that stays.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { gate } from "../page/helpers/model.mjs";
import { close, openPage } from "./helpers/web.mjs";

after(close);

const EVENTS = ["step", "ask-partner", "sent", "answered", "partner-reply", "said"];

/**
 * Sends these words in a new visit. The visitor stops them right after the event with this number.
 *
 * :return: { turn, all, later }: what happened, one line for each event, and which of it came after the stop
 */
async function send(words, stopAt) {
  const { agents } = await openPage(),
    all = [];
  let later = null;
  const note = (what) => {
    later?.push(what);
    // A tap comes in a task of its own.
    if (all.push(what) === stopAt)
      setImmediate(() => {
        if (agents.busy) later = [];
        agents.stop();
      });
  };
  for (const name of EVENTS)
    agents.on(name, ({ agent, action, state, who }) =>
      note([name, action ?? agent ?? who, state].filter(Boolean).join(" ")),
    );
  const turn = await agents.send(words, { onCaption: () => note("caption") });
  return { turn, all, later };
}

test("a message ends wherever the visitor stops it", async () => {
  const words = "What do I need in the first weeks at home, and is there research on kneeling?",
    { all } = await send(words);
  assert.equal(
    all.filter((one) => one === "ask-partner").length,
    2,
    `it goes to one desk after the other: ${all.join(", ")}`,
  );
  let stops = 0;
  for (let at = 1; at <= all.length; at += 1) {
    const { turn, later } = await send(words, at);
    if (!later) continue; // it was over
    stops += 1;
    // A desk that was asked before may still answer, and that goes into the list of who was asked.
    assert.deepEqual(
      [turn.stopped, later.filter((one) => !/^partner-reply$|done$|failed$/.test(one))],
      [true, []],
      `stopped after "${all[at - 1]}", number ${at}`,
    );
  }
  assert.ok(stops > 15, `${stops} stops`);
});

// --- The next message ------------------------------------------------------------------------------------

const [FIRST, NEXT, LAST] = ["I want to kneel in my garden again.", "I want to sleep again.", "And put my socks on."];

/** A page without an AI, on which the first message is stopped, and doesn't end before slow.open(). */
async function stopSlowly() {
  const { agents, visit, partners } = await openPage({ none: true }),
    slow = gate(),
    busy = [],
    quick = agents.withoutAi;
  let isReached;
  const reached = new Promise((go) => {
    isReached = go;
  });
  agents.withoutAi = async (...given) => {
    agents.withoutAi = quick;
    isReached();
    await slow.step();
    return agents.withoutAi(...given);
  };
  agents.on("change", ({ busy: now }) => now !== undefined && busy.push(now));
  const first = agents.send(FIRST);
  await reached;
  return { agents, visit, partners, slow, busy, first };
}
const spoken = ({ transcript }) => transcript.filter(({ who }) => who === "visitor").map(({ text }) => text);

test("what somebody sends after a stop waits for the end of the stopped message, and then is answered", async () => {
  const { agents, visit, slow, busy, first } = await stopSlowly();
  assert.equal((await agents.send(NEXT)).error.code, "busy", "nobody has stopped it yet");
  agents.stop();
  assert.equal(agents.busy, false, "to whoever has stopped it, it is over");
  const next = agents.send(NEXT);
  assert.equal(agents.busy, true);
  assert.equal((await agents.send(LAST)).error.code, "busy", "one waits, and no more");
  assert.deepEqual([spoken(agents), visit.words], [[FIRST], [FIRST]], "nothing of it is mixed with the one before");
  slow.open();
  assert.deepEqual([(await first).stopped, (await first).text], [true, ""]);
  const { stopped, byWords, error, text } = await next;
  assert.deepEqual([stopped, byWords, error.code, text.length > 10], [undefined, true, "no-ai", true]);
  assert.deepEqual([spoken(agents), visit.words, agents.busy], [[FIRST, NEXT], [FIRST, NEXT], false]);
  assert.deepEqual(busy, [true, false, true, false, true, false], "the button always says what it does");
});

test("a message that waits can be stopped, too, and leaves nothing behind", async () => {
  const { agents, slow, first } = await stopSlowly();
  agents.stop();
  const next = agents.send(NEXT);
  agents.stop();
  assert.equal(agents.busy, false);
  const last = agents.send(LAST);
  slow.open();
  assert.deepEqual([(await first).stopped, (await next).stopped, (await last).byWords], [true, true, true]);
  assert.deepEqual(spoken(agents), [FIRST, LAST]);
});

test("a question to another site waits in the same way", async () => {
  const { agents, partners, slow } = await stopSlowly(),
    request = "What helps people to kneel?",
    ask = () => agents.askSites([{ tool: "evidence", host: partners.desk("evidence").host, request }]);
  const refused = await ask();
  assert.deepEqual([refused.error.code, refused.unanswered.length], ["busy", 1]);
  agents.stop();
  const asked = ask();
  slow.open();
  const { ok, unanswered } = await asked;
  assert.deepEqual([ok, unanswered], [true, []]);
});
