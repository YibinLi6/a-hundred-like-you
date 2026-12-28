// The first thing somebody types, in ten languages, on a page without an AI: it always gets an
// answer, the urgent notice comes first when there is a sign, and the visitor can go on from it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load, read } from "./helpers/source.mjs";

const { Visit } = await load("sites/main/js/visit.js");
const { VisitAgents } = await load("sites/main/js/agents.js");
const { Agents } = await load("shared/agents/agents.js");

// { lang: [[text, the questions it is about]] }
const FIRST = JSON.parse(read("tests/agents/fixtures/first-messages.json"));

function newVisit() {
  const visit = new Visit({ catalogue });
  const agents = new VisitAgents({ visit, base: "http://localhost/" });
  const heard = { captions: [], busy: [] };
  agents.on("change", (change) => {
    if ("busy" in change) heard.busy.push(change.busy);
  });
  const send = (text, options) =>
    agents.send(text, { ...options, onCaption: (parts, { final }) => heard.captions.push({ parts, final }) });
  return { visit, agents, heard, send };
}

const textOf = (parts) => parts.map((part) => part.text).join("");
const SENTENCE = /\p{L}.{10,}[.。]$/u; // a Chinese one is short

for (const [lang, messages] of Object.entries(FIRST)) {
  for (const [words, expected] of messages) {
    test(`${lang}: "${words.slice(0, 40)}…" gets an answer`, async () => {
      const { visit, agents, heard, send } = newVisit();
      const turn = await send(words);
      assert.equal(turn.urgent, undefined);
      assert.equal(turn.byWords, true);
      assert.match(textOf(turn.parts), SENTENCE, "there is a sentence for the visitor");
      assert.deepEqual(
        heard.captions.map(({ parts, final }) => [textOf(parts), final]),
        [[turn.text, true]],
      );
      assert.deepEqual(heard.busy, [true, false]);
      assert.equal(agents.busy, false);
      assert.equal(agents.language.code, lang);
      assert.deepEqual(visit.goals.map((goal) => goal.question).sort(), expected);
      for (const goal of visit.goals) assert.ok(words.includes(goal.quote), `${goal.quote} is what they typed`);
      assert.deepEqual(
        agents.transcript.map(({ who }) => who),
        ["visitor", "page"],
      );
      assert.deepEqual(agents.log, [], "nothing left the page");
    });
  }

  test(`${lang}: a sign comes first, nothing is sent, and the visitor can go on`, async () => {
    const [, sign] = JSON.parse(read(`tests/agents/fixtures/urgent/${lang}.json`)).signs.find(([id]) => id === "chest");
    const [words, expected] = messages[0];
    const { visit, agents, heard, send } = newVisit();
    const first = await send(`${words}\n${sign}`);
    assert.equal(first.urgent.call, "999");
    assert.equal(first.text, first.urgent.say);
    assert.equal(textOf(heard.captions.at(-1).parts), first.urgent.say);
    assert.deepEqual(visit.goals, [], "nothing is on the page before they go on");
    assert.equal(agents.busy, false);

    const second = await agents.goOn();
    assert.equal(second.urgent, undefined);
    assert.match(second.text, SENTENCE);
    assert.deepEqual(visit.goals.map((goal) => goal.question).sort(), expected);
    assert.deepEqual(
      agents.transcript.map(({ who }) => who),
      ["visitor", "page", "page"],
      "their words stand there once",
    );
    assert.equal(visit.words.length, 1);
  });
}

test("words about dying get an answer only when they are sent once more, and that leaves those out, everywhere", async () => {
  const { visit, agents, send } = newVisit(),
    words = "I want to kneel in my garden again. Some days I just want to die.";
  const first = await send(words);
  assert.equal(first.urgent.alone, true);
  assert.deepEqual(visit.words, ["I want to kneel in my garden again."]);
  assert.deepEqual(visit.goals, []);
  const second = await send(words);
  assert.equal(second.urgent, undefined, "they have read the notice");
  assert.deepEqual(
    visit.goals.map((goal) => goal.question),
    ["knee-kneel"],
  );
  assert.deepEqual(visit.words, ["I want to kneel in my garden again."]);
  assert.doesNotMatch(second.text, /\bdie\b/);
  // What they said stays in their own list on the page, which no agent reads.
  assert.match(agents.transcript[0].text, /want to die/);
});

test("when there was nothing else in them, the notice comes again, and what they said before stays", async () => {
  const { visit, send } = newVisit(),
    wish = "I want to climb the stairs without holding on.",
    next = "I want to kneel in my garden again.";
  await send(wish);
  const first = await send("I want to end my life"),
    second = await send("I want to end my life");
  assert.deepEqual([second.urgent.alone, second.text, second.ok], [true, first.urgent.say, true]);
  assert.deepEqual(visit.words, [wish]);
  // And the next message is one like any other.
  assert.equal((await send(next)).urgent, undefined);
  assert.deepEqual(visit.words, [wish, next]);
});

test("a sign of danger brings the numbers to call every time, until they say that it is not happening now", async () => {
  const { send } = newVisit();
  for (let i = 0; i < 3; i += 1) assert.equal((await send("I have chest pain right now")).urgent.call, "999");
});

test("a partner desk checks for signs in the same way", async () => {
  const agents = new Agents({ base: "http://localhost/" });
  const first = await agents.send("I fell this morning and can't get up");
  assert.equal(first.urgent.call, "999");
  const second = await agents.goOn();
  assert.equal(second.urgent, undefined);
  assert.equal(second.error.code, "no-ai");
});

test("a message holding a key is stopped before anything else reads it", async () => {
  const { visit, agents, send } = newVisit();
  const turn = await send(`I have chest pain, my key is sk-or-v1-${"0123456789abcdef".repeat(4)}`);
  assert.equal(turn.error.code, "key-in-message");
  assert.deepEqual(visit.words, []);
  assert.doesNotMatch(JSON.stringify([agents.transcript, agents.log]), /0123456789abcdef/);
});

test("an empty message, and one while the guide is busy, get a sentence", async () => {
  const { agents, send } = newVisit();
  assert.equal((await send("  ")).error.code, "nothing");
  const [first, second] = await Promise.all([send("I want to kneel again."), send("And sleep.")]);
  assert.equal(first.byWords, true);
  assert.equal(second.error.code, "busy");
  assert.equal(agents.busy, false);
});

test("the page only asks them to check it when it found something new", async () => {
  const words = "Quiero volver a arrodillarme en el jardín. Me van a operar de la rodilla.";
  const { visit, agents, send } = newVisit();
  assert.equal((await send(words)).text, "Sin IA, he buscado palabras que conozco. Compruébelo.");
  const again = await send(words);
  assert.match(again.text, /^Sin IA, /);
  assert.doesNotMatch(again.text, /Compruébelo/);
  assert.equal(visit.goals.length, 1);
  // The same when an AI failed after its words had already led to a goal.
  assert.match(await agents.withoutAi(words, "late"), /^He buscado palabras clave .+ nada nuevo\.$/);
  assert.match(
    await agents.withoutAi(`${words} Y quiero dormir toda la noche sin dolor.`, "late"),
    /^He buscado palabras clave en lo que ha escrito\. Compruébelo\.$/,
  );
});

test("the visitor can stop while the page still looks for signs", async () => {
  const { agents } = newVisit();
  const sending = agents.send("Quiero volver a bajar las escaleras sin miedo. Me van a operar de la rodilla.");
  agents.stop();
  const turn = await sending;
  assert.equal(turn.stopped, true);
  assert.equal(agents.busy, false);
});

test("after a reload the conversation goes on in the visitor's language", async () => {
  const { agents, send } = newVisit();
  await send("Quiero volver a bajar las escaleras sin miedo. Me van a operar de la rodilla.");
  await send("ok");
  const later = newVisit().agents;
  later.restore(structuredClone(agents.snapshot()));
  assert.equal(later.language.code, "es");
});
