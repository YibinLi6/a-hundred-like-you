// What our recovery desk asks back, on its way to the visitor. The desk's agent, our guide and the page each have a say in
// it. Everything here is real but the AI and what a browser adds.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { close, model, openPage, overBridges, takeOffline } from "./helpers/web.mjs";

after(close);

const ASKS = "Do you have stairs at home?", ANSWER = "There are stairs at home.";

/**
 * Somebody lives alone, says it with `alone`, writes `more`, and says yes to what the guide offers to ask the recovery desk.
 *
 * :param guide: what the guide's AI writes when it is asked whether the visitor has told this already
 * :param states: every state of the question, in order
 */
async function ask(more, { guide = "ASK", hasRoom, alone = "I live alone.", ...options } = {}) {
  const page = await openPage(options), { agents, visit } = page, states = [], words = `${alone} ${more}`;
  model.when(more, ({ tools, words: read }) => (tools.length === 0 && read.includes(ASKS) ? guide instanceof Function ? guide(read) : { text: guide } : null));
  agents.on("asks-back", ({ entry }) => states.push(entry.asks.state));
  await agents.send(words);
  const offer = agents.offers.find(({ site }) => site.kind === "recovery");
  const settled = new Promise((resolve) => { agents.on("asks-back", ({ entry }) => entry.asks.state !== "open" && resolve()); });
  await agents.ask([offer.id], hasRoom === undefined ? {} : { hasRoom });
  await settled;
  return { ...page, states, asks: agents.log.find(({ asks }) => asks)?.asks, cards: () => visit.cards.map(({ ref }) => ref), offer };
}

for (const [whose, own] of [["our free AI", false], ["an AI of the visitor's own", true]]) test(`with ${whose} the desk asks, the guide passes it on, and a yes sends only the words that stood there`, async () => {
  const { agents, asks, states, cards, offer } = await ask(`My knee is worn out, and I like to paint ${own ? "ships" : "boats"}.`, { own });
  assert.equal(agents.mode, own ? "own" : "free");
  assert.deepEqual([asks.question, asks.state, asks.by, states], ["stairs", "asked", "guide", ["open", "asked"]]);
  assert.deepEqual(cards(), ["H04"]);
  const before = overBridges.length;
  await agents.askedBack.answer("yes");
  assert.deepEqual(overBridges.slice(before).map(({ site, args }) => [site, args]), [["recovery.localhost", { about: ANSWER }]]);
  assert.deepEqual([states, cards()], [["open", "asked", "sent", "yes"], ["H04", "H08"]]);
  const partner = agents.log.filter(({ kind }) => kind === "partner");
  assert.deepEqual(partner.map(({ what, byCode, reply }) => [what, byCode, reply.shown]), [[offer.request, undefined, ["H04"]], [ANSWER, "alone", ["H08"]]]);
  assert.equal(partner[0].asks.card, "H08");
  // Neither side has what the other knows: no request to the desk's agent has a word of the visitor's own in it.
  const read = model.askedAbout(offer.request).filter(({ tools }) => tools.includes("website_first_weeks"));
  assert.ok(read.length > 0 && read.every(({ messages }) => !JSON.stringify(messages).includes("paint")), "the desk has read the request alone");
});

test("a yes or a no in words counts like the tap while the question stands there, and no AI has to read it", async () => {
  for (const [more, words, options, state, refs, says] of [
    ["My knee is worn out, and I like to paint foxes.", "Yes, I do.", {}, "yes", ["H04", "H08"], "Then take this card, too."],
    ["My knee is worn out, and I like to paint hares.", "No.", {}, "no", ["H04"], "Then you don't need that card."],
    ["My knee is worn out, and I like to paint moles.", "yes", { none: true }, "yes", ["H04", "H08"], "Then take this card, too."],
    ["Me duele la rodilla y me gusta pintar gatos.", "Sí", { alone: "Vivo solo." }, "yes", ["H04", "H08"], "Entonces llévese también esta ficha."],
  ]) {
    const { agents, asks, cards } = await ask(more, options), before = overBridges.length;
    assert.equal(asks.state, "asked", more);
    agents.askedBack.isInSight = () => true;
    const turn = await agents.send(words);
    assert.deepEqual([turn.ok, turn.text, agents.askedBack.entry.asks.state, cards()], [true, says, state, refs], more);
    assert.deepEqual(overBridges.slice(before).map(({ args }) => args.about), state === "yes" ? [ANSWER] : [], more);
    assert.equal(model.askedAbout(words).length, 0, more);
  }
});

test("a yes to something else, and an answer with more in it, are for the guide to read", async () => {
  const { agents } = await ask("My knee is worn out, and I like to paint crows."), { askedBack } = agents;
  const isRead = async (words) => {
    model.when(words, ({ tools }) => (tools.length ? { text: "Shall I write the questions for your appointment?" } : null));
    await agents.send(words);
    return [model.askedAbout(words).length > 0, askedBack.entry.asks.state];
  };
  assert.deepEqual(await isRead("Yes please"), [true, "asked"], "they have gone on to another part of the page");
  askedBack.isInSight = () => true;
  assert.deepEqual(await isRead("Yes"), [true, "asked"], "the guide has asked something since");
  agents.note("The sheet is ready.");
  assert.deepEqual(await isRead("Yes, but only three steps"), [true, "asked"]);
});

test("a no goes nowhere when no card belongs to it, and nobody is asked a second thing", async () => {
  const { agents, asks, states, cards } = await ask("My hip is worn out, and I like to paint trains.");
  assert.equal(asks.state, "asked");
  const before = overBridges.length;
  await agents.askedBack.answer("no");
  assert.deepEqual([overBridges.length - before, states.at(-1), cards()], [0, "no", ["H04"]]);
});

for (const [more, because, guide = because] of [
  ["I sleep on the sofa downstairs until my knee is better.", "I sleep on the sofa downstairs"],
  ["My knee is worn out. It's a bungalow, and I love it.", "It's a bungalow", "“It’s a bungalow”"],
]) {
  test(`the guide keeps the question back when the visitor has written: ${because}`, async () => {
    const { asks, agents, cards } = await ask(more, { guide });
    assert.deepEqual([asks.question, asks.state, asks.by, asks.because, cards()], ["stairs", "kept", "guide", because, ["H04"]]);
    assert.equal(agents.log.filter(({ kind }) => kind === "partner").length, 1, "nothing more goes out");
  });
}

for (const guide of ["I sleep upstairs", "They live alone, so stairs may matter.", "", "Do you have any illness?", "I live alone", "kneel and paint my old boat again", "Yes"]) {
  test(`when the guide only says "${guide}", the page asks`, async () => {
    const { asks } = await ask(`I want to kneel and paint my old boat again. It's my knee. ${guide.length} times I tried.`, { guide });
    assert.deepEqual([asks.state, asks.by, asks.because], ["asked", "page", undefined]);
  });
}

test("an AI that fails holds nobody up, and one that is slow only for a moment", async () => {
  const failing = await ask("My knee is worn out, and I like to paint mills.", { guide: () => ({ status: 500 }) });
  assert.deepEqual([failing.asks.state, failing.asks.by], ["asked", "page"]);
  assert.deepEqual(failing.heard.filter(([name]) => name === "error"), [], "it is no trouble of the visitor's");
  const started = performance.now(), slow = await ask("My knee is worn out, and I like to paint barns.", { guide: () => new Promise((resolve) => { setTimeout(resolve, 9_000, { text: "ASK" }); }) });
  assert.deepEqual([slow.asks.state, slow.asks.by], ["asked", "page"]);
  assert.ok(performance.now() - started < 8_000);
});

test("without an AI the page asks", async () => {
  const { asks, agents, states } = await ask("My knee is worn out, and I like to paint geese.", { none: true });
  assert.deepEqual([asks.question, asks.state, asks.by, states], ["stairs", "asked", "page", ["open", "asked"]]);
  assert.equal(agents.log.some(({ kind }) => kind === "model"), false);
});

test("whoever stops the message while the guide is reading has stopped the question, too", async () => {
  const { agents, visit } = await openPage();
  model.when("paint rabbits", ({ tools, words }) => {
    if (tools.length || !words.includes(ASKS)) return null;
    agents.stop(); // the evidence desk is still at it
    return { text: "ASK" };
  });
  model.when("What helps people kneel after a new knee?", () => new Promise((resolve) => { setTimeout(resolve, 500, null); }));
  await agents.send("I live alone and paint rabbits. I want to kneel again, it's my knee.");
  visit.keep(visit.goals[0].id);
  assert.equal(agents.offers.length, 2);
  assert.equal((await agents.ask(agents.offers.map(({ id }) => id))).stopped, true);
  const { asks } = agents.log.find((entry) => entry.asks);
  assert.deepEqual([asks.state, asks.why, agents.askedBack.entry], ["dropped", "stopped", null]);
});

test("where the question has no place, it isn't passed on, and neither is another one", async () => {
  const { asks, agents } = await ask("My knee is worn out, and I like to paint goats.", { hasRoom: false });
  assert.deepEqual([asks.state, asks.why, agents.askedBack.entry], ["dropped", "no place", null]);
});

test("when the desk can't be reached with the answer, the visitor can tap again", async (t) => {
  const { agents, asks, cards } = await ask("My knee is worn out, and I like to paint ducks.");
  assert.equal(asks.state, "asked");
  await t.test("nobody answers", async (off) => {
    takeOffline(off, "recovery");
    agents.askedBack.isInSight = () => true;
    assert.match((await agents.send("Yes")).text, /^The recovery desk did not answer, so I don't know what it would say/);
    const { state, isSilent } = agents.askedBack.entry.asks;
    assert.deepEqual([state, isSilent, cards()], ["asked", true, ["H04"]]);
    assert.ok(agents.log.at(-1).failed);
  });
  await agents.askedBack.answer("yes");
  assert.deepEqual([agents.askedBack.entry.asks.state, cards()], ["yes", ["H04", "H08"]]);
});

test("after a reload a question that was on its way stands there to be answered", async () => {
  const { agents } = await ask("My knee is worn out, and I like to paint swans."), kept = JSON.parse(JSON.stringify(agents.snapshot()));
  for (const state of ["open", "sent"]) {
    const log = kept.log.map((entry) => (entry.asks ? { ...entry, asks: { question: "stairs", state } } : entry));
    const { agents: again } = await openPage({ kept: { ...kept, log } });
    assert.deepEqual([again.askedBack.entry.asks.state, again.askedBack.entry.asks.by], ["asked", "page"], state);
  }
});
