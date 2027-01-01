// What the guide says when no AI answers, because our free one is out or the visitor wants none. Key words still
// find goals, and code still says what it knows. But a question for an AI is not a goal that was not found.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load } from "./helpers/source.mjs";
import { close, openPage } from "./helpers/web.mjs";

const { joined } = await load("shared/agents/caption.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");

after(close);

const WHAT_IS_IT = {
  en: "What does replacement mean here?",
  es: "¿Qué significa prótesis?",
  fr: "Que veut dire prothèse ?",
  de: "Was bedeutet Endoprothese?",
  it: "Che cosa vuol dire protesi?",
  pt: "O que quer dizer prótese?",
  pl: "Co to znaczy endoproteza?",
  ro: "Ce înseamnă proteză?",
  tr: "Protez ne demek?",
  zh: "假体是什么意思？",
};

/** A visit on a page whose free AI can't be reached. */
async function openWithout(t) {
  const online = globalThis.fetch;
  globalThis.fetch = (address, options) =>
    /\/v1\/chat/.test(address) ? Promise.reject(new TypeError("Failed to fetch")) : online(address, options);
  t.after(() => {
    globalThis.fetch = online;
  });
  return openPage();
}

test("a question that nobody here can answer hears that the AI is out, that it can come again, and that tapping works", async (t) => {
  const { said, visit } = await openWithout(t);
  const turn = await said(WHAT_IS_IT.en);
  assert.equal(
    turn.text,
    "Our free AI can't be reached just now. You can go on by tapping, or add your own key. Without an AI I can't answer that. Please ask me again later.",
  );
  assert.deepEqual([turn.ok, turn.byWords, turn.error.code], [false, true, "relay-unreachable"]);
  assert.deepEqual(visit.goals, []);
});

for (const [language, question] of Object.entries(WHAT_IS_IT)) {
  test(`${language}: it hears so in its own language, with an AI that failed and without one`, async () => {
    const { agents, visit } = await openPage();
    await learn(language);
    const { needsAi, askLater, setOneUp } = sentencesIn(language);
    visit.say(question);
    assert.equal(await agents.withoutAi(question, "relay-unreachable"), joined([needsAi, askLater]));
    assert.equal(await agents.withoutAi(question, "no-ai"), joined([needsAi, setOneUp]));
  });
}

test("whoever asks about this page then hears where that can be read, and a garden in the question is no wish", async () => {
  const { agents, visit } = await openPage(),
    { needsAi, codeIsOpen, askLater } = sentencesIn("en"),
    question = "Was the garden club a real exchange or a recording?";
  visit.say(question);
  assert.equal(await agents.withoutAi(question, "relay-unreachable"), joined([needsAi, codeIsOpen, askLater]));
  assert.deepEqual(visit.goals, []);
});

/** What the page says to these messages one after the other, once an AI has failed. */
async function inTurn(...messages) {
  const { agents, visit } = await openPage(),
    heard = [];
  for (const words of messages) {
    visit.say(words);
    heard.push(await agents.withoutAi(words, "relay-unreachable"));
  }
  return { visit, heard };
}

const forTheRecoveryDesk = (request) => [{ host: "recovery.localhost", request }];

test("a question for one of the desks is not taken for the wish that is on the page already: it goes there", async () => {
  const {
    heard: [first, second, third],
  } = await inTurn(
    "I want to kneel in my garden again after a new knee.",
    "When can I kneel again?",
    "I want to kneel again.",
  );
  assert.equal(first, "I looked for key words in what you wrote. Please check.");
  assert.deepEqual(second, forTheRecoveryDesk("New knee: When can I kneel again?"));
  assert.equal(third, "I looked for key words in what you wrote and found nothing new.");
});

test("such a question goes to the desk also when it holds a goal, as it does with an AI", async () => {
  const { visit, heard } = await inTurn("When can I climb the stairs after a new hip?");
  assert.deepEqual(visit.goals, []);
  assert.deepEqual(heard[0], forTheRecoveryDesk("When can I climb the stairs after a new hip?"));
});

test("while the desks are not known, its words still say what the goal is", async () => {
  const { agents, visit } = await openPage(),
    words = "When can I climb the stairs after a new hip?";
  visit.partners = null;
  visit.say(words);
  assert.equal(
    await agents.withoutAi(words, "relay-unreachable"),
    "Without an AI I can't answer that. Leave out what doesn't fit, then go on.",
  );
  assert.deepEqual(
    visit.goals.map(({ question }) => question),
    ["hip-stairs"],
  );
});

test("nobody is asked to leave anything out before the page knows the joint, because it shows no goals until then", async () => {
  const { visit, heard } = await inTurn("I want to garden again.");
  assert.deepEqual([visit.goals.length, visit.joint], [1, null]);
  assert.equal(heard[0], "I looked for key words in what you wrote.");
});

test("a wish brings its goal, and the question that follows it goes to its desk", async () => {
  const { visit, heard } = await inTurn("I want to climb the stairs again with a new hip. When can I drive?");
  assert.deepEqual(
    visit.goals.map(({ question }) => question),
    ["hip-stairs"],
  );
  assert.deepEqual(
    heard[0].map(({ request }) => request),
    ["New hip: When can I drive?"],
  );
});

test("code still answers what it knows, and somebody who asks nothing is asked for a goal", async () => {
  const { heard } = await inTurn("Is this the NHS?", "Should I have it done?", "I want my life back");
  assert.match(heard[0], /^This is not the NHS/);
  assert.match(heard[1], /^That is for you and your surgeon to decide/);
  assert.match(heard[2], /^I found no goal in that\./);
});

test("whoever goes on about somebody else after their own answer hears that this takes a visit of its own", async () => {
  const { agents, visit } = await openPage();
  const say = async (words) => {
    visit.say(words);
    return agents.withoutAi(words, "relay-unreachable");
  };
  await say("I want to kneel in my garden again after a new knee.");
  for (const { id } of visit.goals) visit.keep(id);
  assert.equal(
    await say("Now for my husband: his knee hurts at night"),
    "I can only look at one person at a time. For somebody else, start again and write only about them.",
  );
  assert.equal(visit.goals.length, 1);
  assert.deepEqual(
    await say("When can my mum drive again?"),
    forTheRecoveryDesk("New knee: When can my mum drive again?"),
    "that is no wish for this visit, and the desk has a card on it",
  );
});
