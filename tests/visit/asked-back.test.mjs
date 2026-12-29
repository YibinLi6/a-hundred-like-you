// Whether a question that our recovery desk asks back reaches the visitor. Our guide reads what they wrote and copies the
// words that answer it. Here a test says what the guide copies, and the page checks it with its own words.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, openVisit } from "./helpers/world.mjs";

const { QUESTIONS } = await load("shared/agents/asks-back.js");
const { AskedBack } = await load("sites/main/js/asked-back.js");
const { learnLife } = await load("sites/main/js/life.js");
const { Offers } = await load("sites/main/js/offers.js");
const { yesOrNo } = await load("sites/main/js/yes-or-no.js");

/** Somebody wrote this, a desk asks a question back, and `guide` is what our guide says to it. Without a guide there is no AI. */
async function askedBack(question, wrote, guide = null, { keep = [], restored = null, whose = "recovery" } = {}) {
  const { visit } = await openVisit(),
    offers = new Offers(visit),
    read = [];
  await Promise.all([visit.finder.learn(wrote), learnLife(visit.finder, wrote)]);
  if (wrote) visit.say(wrote);
  visit.matchWords();
  for (const goal of visit.goals.filter(({ question: id }) => keep.includes(id))) visit.keep(goal.id);
  offers.notice(wrote);
  const agents = {
    log: [],
    emit() {},
    aside: async (call) => {
      read.push(call);
      return guide;
    },
  };
  const entry = {
    whose,
    what: "What should people get ready?",
    reply: { text: `Plan early [H03]. ${QUESTIONS[question].asks}` },
  };
  agents.log.push(...(restored ? [restored] : []), entry);
  await new AskedBack({ visit, offers, agents }).notice(entry, { hasRoom: true });
  return { ...entry.asks, read };
}

test("what the page knows already is not asked, and no AI has to read anything", async () => {
  for (const [question, wrote, because, keep] of [
    ["stairs", "My bedroom is upstairs. My knee hurts.", "My bedroom is upstairs"],
    ["stairs", "I want to get up the stairs again. It's my knee.", "get up the stairs again", ["knee-stairs"]],
    ["home", "My daughter will stay with me for a week. My hip hurts.", "My daughter will stay with me for a week"],
    ["home", "Vivo solo. Me duele la rodilla.", "Vivo solo"],
    ["driving", "I want to drive again. It's my knee.", "I want to drive again"],
    ["job", "I work in a shop, and my knee hurts.", "I work in a shop"],
    // Or there is no such thing in their life.
    ["stairs", "I live alone in a bungalow. I want to kneel again, it's my knee.", "I live alone in a bungalow"],
    ["stairs", "我一个人住平房。我的膝盖疼。", "我一个人住平房"],
    ["job", "I'm retired and I love my garden. My knee hurts.", "I'm retired"],
    ["driving", "I never learned to drive. My knee hurts.", "I never learned to drive"],
  ]) {
    const { state, by, because: words, read } = await askedBack(question, wrote, "ASK", { keep });
    assert.deepEqual([state, by, words, read.length], ["kept", "page", because, 0], wrote);
  }
});

test("our guide keeps back what they have answered in words that the page doesn't know", async () => {
  for (const [question, wrote, because, said = because] of [
    ["stairs", "I live alone on a houseboat. I want to kneel again, it's my knee.", "I live alone on a houseboat"],
    [
      "stairs",
      "I live alone on a houseboat. I want to kneel again, it's my knee.",
      "on a houseboat",
      "“on a houseboat”",
    ],
    [
      "stairs",
      "My bed is in the front room until it's better. It's my knee.",
      "My bed is in the front room",
      "My bed is in the front room.",
    ],
    ["stairs", "My front door is at street level. My hip hurts.", "My front door is at street level"],
    ["stairs", "我一个人住，家里都在同一层。我的膝盖疼。", "家里都在同一层"],
    ["stairs", "Vivo solo y todo está al mismo nivel. Me duele la rodilla.", "todo está al mismo nivel"],
    ["home", "My husband and I love our garden. My hip hurts.", "My husband and I"],
    ["job", "I'm a lady of leisure now, and I love my garden. My knee hurts.", "I'm a lady of leisure now"],
    ["driving", "My son drives me everywhere. My knee hurts.", "My son drives me everywhere"],
    ["driving", "I've always taken the bus. My knee hurts.", "I've always taken the bus"],
  ]) {
    const { state, by, because: words } = await askedBack(question, wrote, said);
    assert.deepEqual([state, by, words], ["kept", "guide", because], wrote);
  }
});

test("whatever else an AI says, the visitor is asked, and nobody claims that the guide wanted it", async () => {
  const wrote = "I'm 71 and live alone. I want to kneel in my garden again. My knee hurts.";
  for (const said of [
    "I'm 71 and live alone",
    "live alone",
    "I'm 71", // that says nothing about stairs
    "kneel in my garden again",
    `${wrote}`, // nor does what they want to do again
    "I live in a bungalow",
    "They want to kneel, so stairs may matter.",
    "Yes",
    "",
    "71", // they never wrote that
  ]) {
    const { state, by, because } = await askedBack("stairs", wrote, said);
    assert.deepEqual([state, by, because], ["asked", "page", undefined], said);
  }
  for (const wroteAlone of ["Vivo solo. Me duele la rodilla.", "我一个人住。我的膝盖疼。"])
    assert.equal((await askedBack("stairs", wroteAlone, wroteAlone.split(/[.。]/)[0])).state, "asked", wroteAlone);
  assert.deepEqual((({ state, by }) => [state, by])(await askedBack("stairs", wrote, "ASK.")), ["asked", "guide"]);
});

test("the guide reads the request, the question and what the visitor wrote, and knows whose page this is", async () => {
  const {
    read: [{ agent, task, words, within }],
  } = await askedBack("stairs", "I live alone, and my knee hurts.", "ASK");
  assert.equal(agent, "guide");
  assert.ok(task.includes("A Hundred Like You"), "our relay takes no other request");
  assert.ok(task.length < 700 && within <= 5_000);
  assert.equal(
    words,
    'The request: "What should people get ready?"\nThe question: "Do you have stairs at home?"\n\nThe visitor wrote:\n"""\nI live alone, and my knee hurts.\n"""',
  );
  assert.ok(
    (await askedBack("stairs", `${"My knee hurts a lot. ".repeat(400)}`, "ASK")).read[0].words.length < 1_700,
    "a long story is cut",
  );
});

test("without an AI, or without any words, the page asks", async () => {
  for (const wrote of ["I like to paint boats. My knee hurts.", ""]) {
    const { state, by, read } = await askedBack("stairs", wrote);
    assert.deepEqual([state, by, read.length], ["asked", "page", wrote ? 1 : 0]);
  }
});

test("no other website can put a question of our desk before the visitor", async () => {
  const asks = await askedBack("home", "My hip hurts.", "ASK", { whose: "neighbour" });
  assert.deepEqual([asks.state, asks.read], [undefined, []]);
});

test("a second question of a visit is never passed on", async () => {
  const earlier = { what: "…", asks: { question: "home", state: "no", by: "guide" } };
  const { state, why, read } = await askedBack("stairs", "I like to paint boats. My knee hurts.", "ASK", {
    restored: earlier,
  });
  assert.deepEqual([state, why, read.length], ["dropped", "enough", 0]);
});

test("a yes and a no are known in the languages of our guide, and whatever is longer is neither", () => {
  for (const [answer, all] of [
    [
      "yes",
      [
        "Yes",
        "yes, I do.",
        "Yes please",
        "Yeah",
        "Yes, there are.",
        "Yes, somebody will.",
        "Sí, tengo",
        "Oui.",
        "Ja",
        "Sim",
        "Tak",
        "Da",
        "Evet, var",
        "是的。",
        "有",
        "会",
      ],
    ],
    [
      "no",
      [
        "No.",
        "No, I don’t",
        "Nope",
        "No, there aren't.",
        "No one will",
        "No tengo",
        "Non",
        "Nein",
        "Não tenho",
        "Nie",
        "Nu am",
        "Hayır",
        "Yok",
        "没有",
        "不会。",
      ],
    ],
    [
      null,
      [
        "Yes?",
        "No thanks",
        "No, only three steps",
        "Yes, but how do I get up them?",
        "No, I live alone",
        "No, my daughter will",
        "Ja, aber nur drei Stufen",
        "没有楼梯",
        "It is",
        "Know",
        "",
      ],
    ],
  ])
    for (const words of all) assert.equal(yesOrNo(words), answer, words);
});
