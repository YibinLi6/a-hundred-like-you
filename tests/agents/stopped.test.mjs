// Whoever stops a message, or switches the AI off while it reads, has stopped it at that moment: nobody else is asked, and
// nothing more of it is said. The page may have said something of its own meanwhile, such as "The AI is off.", and that stays.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { gate } from "../page/helpers/model.mjs";
import { close, openPage, takeOffline } from "./helpers/web.mjs";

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
  assert.deepEqual([spoken(agents), visit.words, agents.busy], [[FIRST, NEXT], [NEXT], false]);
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

// --- What it still waited for -----------------------------------------------------------------------------

/** From now on `name` of `thing` waits for open(). The promise `asked` settles when somebody has asked for it. */
function hold(thing, name) {
  const slow = gate(),
    quick = thing[name].bind(thing);
  let isAsked;
  const asked = new Promise((go) => {
    isAsked = go;
  });
  thing[name] = async (...given) => {
    isAsked();
    await slow.step();
    return quick(...given);
  };
  return { asked, open: slow.open };
}

const KNEEL = "I want to kneel again, and I live alone. It's my knee.";

test("a figure that is there only after the stop moves the page nowhere", async () => {
  const { visit, agents, said } = await openPage();
  await said(KNEEL);
  visit.agree();
  visit.go("sheet");
  const count = hold(visit.count, "table"),
    turn = said("How many people could kneel?");
  await count.asked;
  agents.stop();
  count.open();
  assert.equal((await turn).stopped, true);
  assert.equal(visit.scene, "sheet");
});

for (const [who, how] of Object.entries({ "with an AI": {}, "without an AI": { none: true } }))
  test(`a comparison that is there only after the stop moves the page nowhere, ${who}`, async () => {
    const { visit, agents, said } = await openPage(how);
    await said(KNEEL);
    visit.agree();
    await visit.answer("knee-kneel", { group: "everyone" });
    visit.go("answer", "knee-kneel");
    visit.go("sheet");
    const comparison = await visit.compared(),
      others = hold(comparison, "tell"),
      turn = said("Do men kneel better?");
    await others.asked;
    agents.stop();
    others.open();
    assert.equal((await turn).stopped, true);
    assert.deepEqual([visit.scene, comparison.open], ["sheet", null]);
  });

test("without an AI, words that the page was still learning to read put no goal on it", async () => {
  const { visit, agents, said } = await openPage({ none: true });
  const words = hold(visit.finder, "learn"),
    turn = said(KNEEL);
  await words.asked;
  agents.stop();
  words.open();
  assert.equal((await turn).stopped, true);
  assert.deepEqual([visit.goals, visit.words, visit.joint], [[], [], null]);
});

test("a desk's reply that was being read at the stop says so, and goes into the list of who was asked", async () => {
  const { visit, agents, said } = await openPage();
  await said(KNEEL);
  visit.agree();
  const cards = hold(visit, "showCards"),
    came = [];
  agents.on("partner-reply", ({ stopped }) => came.push(stopped));
  const turn = agents.ask([agents.offers[0].id]);
  await cards.asked;
  agents.stop();
  cards.open();
  assert.equal((await turn).stopped, true);
  assert.deepEqual(came, [true]);
  assert.ok(agents.log.findLast(({ kind }) => kind === "partner").reply.text);
});

test("of two sites that are asked at once, the reply that is read when the message is over counts as stopped, too", async (t) => {
  const { visit, agents, said } = await openPage({ none: true });
  await said(KNEEL);
  visit.agree();
  const cards = hold(visit, "showCards"),
    came = [];
  agents.on("partner-reply", ({ site, stopped }) => came.push([site.kind, stopped]));
  takeOffline(t, "recovery"); // it never answers, so its question ends at the stop, and with it the message
  const turn = agents.ask(agents.offers.map(({ id }) => id));
  await cards.asked;
  agents.stop();
  assert.equal((await turn).stopped, true);
  cards.open();
  while (!came.length) await new Promise(setImmediate);
  assert.deepEqual(came, [["evidence", true]]);
});

test("a question to the visitor that goes away at the stop is no refusal", async () => {
  const { agents, visit } = await openPage(),
    told = [];
  agents.on("partner-reply", ({ declined }) => told.push(declined));
  agents.askVisitor = ({ signal }) =>
    new Promise((decide) => {
      signal.addEventListener("abort", () => decide("decline")); // as shared/ui/request.js closes
      setImmediate(agents.stop.bind(agents));
    });
  const turn = await agents.send("What helps people kneel after a new knee?");
  assert.deepEqual([turn.stopped, told], [true, []]);
  assert.ok(!visit.snapshot().log?.some(({ declined }) => declined));
});

test("a second yes while a site is still asked is refused, and whoever is asked hears nothing of it", async () => {
  const { visit, agents, said } = await openPage();
  await said(KNEEL);
  visit.agree();
  const [one, other] = agents.offers,
    decided = [];
  agents.on("decided", ({ sites }) => decided.push(...sites.map(({ kind }) => kind)));
  const first = agents.ask([one.id], { hasRoom: false }),
    second = await agents.ask([other.id]);
  assert.equal(second.error.code, "busy");
  assert.equal((await first).ok, true);
  assert.deepEqual(decided, [one.site.kind]);
  assert.deepEqual(
    agents.offers.map(({ id }) => id),
    [other.id],
  );
  const { asks } = agents.log.find((entry) => entry.asks) ?? {};
  assert.equal(asks?.why, "no place", "where the first one asked there is no room for a question");
});

test("a yes to what a desk asks back can be stopped, and then the question stands there again", async (t) => {
  const { agents, said } = await openPage();
  await said("I live alone. I want to kneel and paint owls. It's my knee.");
  await agents.ask([agents.offers.find(({ site }) => site.kind === "recovery").id]);
  while (agents.askedBack.entry?.asks.state !== "asked") await new Promise((go) => setTimeout(go, 10));
  agents.askedBack.isInSight = () => true;
  takeOffline(t, "recovery");
  const turn = said("Yes");
  while (agents.askedBack.entry.asks.state !== "sent") await new Promise((go) => setTimeout(go, 10));
  const started = performance.now();
  agents.stop();
  assert.equal((await turn).stopped, true);
  assert.ok(performance.now() - started < 2000, "nobody waits for the desk any more");
  const { state, isSilent } = agents.askedBack.entry.asks;
  assert.deepEqual([state, isSilent], ["asked", false]);
});
