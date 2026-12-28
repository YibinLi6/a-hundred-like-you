// What our recovery desk asks back, on its way to the visitor. The desk's agent, our guide and the page each have a say in
// it. Everything here is real but the AI and what a browser adds.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { close, model, openPage, overBridges, takeOffline } from "./helpers/web.mjs";

after(close);

const ASKS = "Do you have stairs at home?",
  ANSWER = "There are stairs at home.";

/**
 * Somebody lives alone, says it with `alone`, writes `more`, and says yes to what the guide offers to ask the recovery desk.
 * What they write has a goal in it. Without one the page itself would send it to a desk.
 *
 * :param guide: what the guide's AI writes when it is asked whether the visitor has told this already
 * :param states: every state of the question, in order
 */
async function ask(more, { guide = "ASK", hasRoom, alone = "I live alone.", ...options } = {}) {
  const page = await openPage(options),
    { agents, visit } = page,
    states = [],
    words = `${alone} ${more}`;
  model.when(more, ({ tools, words: read }) =>
    tools.length === 0 && read.includes(ASKS) ? (guide instanceof Function ? guide(read) : { text: guide }) : null,
  );
  agents.on("asks-back", ({ entry }) => states.push(entry.asks.state));
  await agents.send(words);
  const offer = agents.offers.find(({ site }) => site.kind === "recovery");
  const settled = new Promise((resolve) => {
    agents.on("asks-back", ({ entry }) => entry.asks.state !== "open" && resolve());
  });
  await agents.ask([offer.id], hasRoom === undefined ? {} : { hasRoom });
  await settled;
  const cards = () => visit.cards.map(({ ref }) => ref),
    had = cards();
  assert.deepEqual([had.includes("H04"), had.includes("H08")], [true, false], `${words} ${had}`);
  return { ...page, states, asks: agents.log.find(({ asks }) => asks)?.asks, cards, had, offer };
}

for (const [whose, own] of [
  ["our free AI", false],
  ["an AI of the visitor's own", true],
])
  test(`with ${whose} the desk asks, the guide passes it on, and a yes sends only the words that stood there`, async () => {
    const { agents, asks, states, cards, had, offer } = await ask(
      `I want to kneel and paint ${own ? "ships" : "boats"}. It's my knee.`,
      { own },
    );
    assert.equal(agents.mode, own ? "own" : "free");
    assert.deepEqual([asks.question, asks.state, asks.by, states], ["stairs", "asked", "guide", ["open", "asked"]]);
    const before = overBridges.length;
    await agents.askedBack.answer("yes");
    assert.deepEqual(
      overBridges.slice(before).map(({ site, args }) => [site, args]),
      [["recovery.localhost", { about: ANSWER }]],
    );
    assert.deepEqual(
      [states, cards()],
      [
        ["open", "asked", "sent", "yes"],
        [...had, "H08"],
      ],
    );
    const partner = agents.log.filter(({ kind }) => kind === "partner");
    assert.deepEqual(
      partner.map(({ what, byCode, reply }) => [what, byCode, reply.shown]),
      [
        [offer.request, undefined, had],
        [ANSWER, "alone", ["H08"]],
      ],
    );
    assert.equal(partner[0].asks.card, "H08");
    // Neither side has what the other knows: no request to the desk's agent has a word of the visitor's own in it.
    const read = model.askedAbout(offer.request).filter(({ tools }) => tools.includes("website_first_weeks"));
    assert.ok(
      read.length > 0 && read.every(({ messages }) => !JSON.stringify(messages).includes("paint")),
      "the desk has read the request alone",
    );
  });

test("a yes or a no in words counts like the tap while the question stands there, and no AI has to read it", async () => {
  for (const [more, words, options, state, says] of [
    ["I want to kneel and paint foxes. It's my knee.", "Yes, I do.", {}, "yes", "Then take this card, too."],
    ["I want to kneel and paint hares. It's my knee.", "No.", {}, "no", "Then you don't need that card."],
    ["I want to kneel and paint moles. It's my knee.", "yes", { none: true }, "yes", "Then take this card, too."],
    [
      "Me duele la rodilla y me gusta pintar gatos.",
      "Sí",
      { alone: "Vivo solo." },
      "yes",
      "Entonces llévese también esta ficha.",
    ],
  ]) {
    const { agents, asks, cards, had } = await ask(more, options),
      before = overBridges.length;
    assert.equal(asks.state, "asked", more);
    agents.askedBack.isInSight = () => true;
    const turn = await agents.send(words);
    assert.deepEqual(
      [turn.ok, turn.text, agents.askedBack.entry.asks.state, cards()],
      [true, says, state, state === "yes" ? [...had, "H08"] : had],
      more,
    );
    assert.deepEqual(
      overBridges.slice(before).map(({ args }) => args.about),
      state === "yes" ? [ANSWER] : [],
      more,
    );
    assert.equal(model.askedAbout(words).length, 0, more);
  }
});

test("a yes to something else, and an answer with more in it, are for the guide to read", async () => {
  const { agents } = await ask("I want to kneel and paint crows. It's my knee."),
    { askedBack } = agents;
  const isRead = async (words) => {
    model.when(words, ({ tools }) =>
      tools.length ? { text: "Shall I write the questions for your appointment?" } : null,
    );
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
  const { agents, asks, states, cards, had } = await ask("I want to kneel and paint trains. It's my hip.");
  assert.equal(asks.state, "asked");
  const before = overBridges.length;
  await agents.askedBack.answer("no");
  assert.deepEqual([overBridges.length - before, states.at(-1), cards()], [0, "no", had]);
});

for (const [more, because, guide = because] of [
  ["My bed is in the front room, and I want to kneel again. It's my knee.", "My bed is in the front room"],
  ["I want to kneel again, it's my knee. It's a houseboat, and I love it.", "It's a houseboat", "“It’s a houseboat”"],
]) {
  test(`the guide keeps the question back when the visitor has written: ${because}`, async () => {
    const { asks, agents } = await ask(more, { guide });
    assert.deepEqual([asks.question, asks.state, asks.by, asks.because], ["stairs", "kept", "guide", because]);
    assert.equal(agents.log.filter(({ kind }) => kind === "partner").length, 1, "nothing more goes out");
  });
}

for (const guide of [
  "I sleep upstairs",
  "They live alone, so stairs may matter.",
  "",
  "Do you have any illness?",
  "I live alone",
  "kneel and paint my old boat again",
  "Yes",
]) {
  test(`when the guide only says "${guide}", the page asks`, async () => {
    const { asks } = await ask(
      `I want to kneel and paint my old boat again. It's my knee. ${guide.length} times I tried.`,
      { guide },
    );
    assert.deepEqual([asks.state, asks.by, asks.because], ["asked", "page", undefined]);
  });
}

test("an AI that fails holds nobody up, and one that is slow only for a moment", async () => {
  const failing = await ask("I want to kneel and paint mills. It's my knee.", { guide: () => ({ status: 500 }) });
  assert.deepEqual([failing.asks.state, failing.asks.by], ["asked", "page"]);
  assert.deepEqual(
    failing.heard.filter(([name]) => name === "error"),
    [],
    "it is no trouble of the visitor's",
  );
  const started = performance.now(),
    slow = await ask("I want to kneel and paint barns. It's my knee.", {
      guide: () =>
        new Promise((resolve) => {
          setTimeout(resolve, 9_000, { text: "ASK" });
        }),
    });
  assert.deepEqual([slow.asks.state, slow.asks.by], ["asked", "page"]);
  assert.ok(performance.now() - started < 8_000);
});

test("without an AI the page asks", async () => {
  const { asks, agents, states } = await ask("I want to kneel and paint geese. It's my knee.", { none: true });
  assert.deepEqual([asks.question, asks.state, asks.by, states], ["stairs", "asked", "page", ["open", "asked"]]);
  assert.equal(
    agents.log.some(({ kind }) => kind === "model"),
    false,
  );
});

test("whoever stops the message while the guide is reading has stopped the question, too", async () => {
  const { agents, visit } = await openPage();
  model.when("paint rabbits", ({ tools, words }) => {
    if (tools.length || !words.includes(ASKS)) return null;
    agents.stop(); // the evidence desk is still at it
    return { text: "ASK" };
  });
  model.when(
    "What helps people kneel after a new knee?",
    () =>
      new Promise((resolve) => {
        setTimeout(resolve, 500, null);
      }),
  );
  await agents.send("I live alone and paint rabbits. I want to kneel again, it's my knee.");
  visit.keep(visit.goals[0].id);
  assert.equal(agents.offers.length, 2);
  assert.equal((await agents.ask(agents.offers.map(({ id }) => id))).stopped, true);
  const { asks } = agents.log.find((entry) => entry.asks);
  assert.deepEqual([asks.state, asks.why, agents.askedBack.entry], ["dropped", "stopped", null]);
});

test("where the question has no place, it isn't passed on, and neither is another one", async () => {
  const { asks, agents } = await ask("I want to kneel and paint goats. It's my knee.", { hasRoom: false });
  assert.deepEqual([asks.state, asks.why, agents.askedBack.entry], ["dropped", "no place", null]);
});

test("when the desk can't be reached with the answer, the visitor can tap again", async (t) => {
  const { agents, asks, cards, had } = await ask("I want to kneel and paint ducks. It's my knee.");
  assert.equal(asks.state, "asked");
  await t.test("nobody answers", async (off) => {
    takeOffline(off, "recovery");
    agents.askedBack.isInSight = () => true;
    assert.match(
      (await agents.send("Yes")).text,
      /^The recovery desk did not answer, so I don't know what it would say/,
    );
    const { state, isSilent } = agents.askedBack.entry.asks;
    assert.deepEqual([state, isSilent, cards()], ["asked", true, had]);
    assert.ok(agents.log.findLast(({ kind }) => kind === "partner").failed);
  });
  await agents.askedBack.answer("yes");
  assert.deepEqual([agents.askedBack.entry.asks.state, cards()], ["yes", [...had, "H08"]]);
});

test("after a reload a question that was on its way stands there to be answered", async () => {
  const { agents } = await ask("I want to kneel and paint swans. It's my knee."),
    kept = JSON.parse(JSON.stringify(agents.snapshot()));
  for (const state of ["open", "sent"]) {
    const log = kept.log.map((entry) => (entry.asks ? { ...entry, asks: { question: "stairs", state } } : entry));
    const { agents: again } = await openPage({ kept: { ...kept, log } });
    assert.deepEqual([again.askedBack.entry.asks.state, again.askedBack.entry.asks.by], ["asked", "page"], state);
  }
});
