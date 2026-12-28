// Whoever stops a message, or switches the AI off while it reads, has stopped it at that moment: nobody else is asked, and
// nothing more of it is said. The page may have said something of its own meanwhile, such as "The AI is off.", and that stays.

import assert from "node:assert/strict";
import { after, test } from "node:test";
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
