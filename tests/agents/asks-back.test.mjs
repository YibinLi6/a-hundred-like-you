// What our recovery desk may ask back: a few questions of ours, only when the answer brings one more card, and never
// a second one.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load, read } from "./helpers/source.mjs";

const { cardFor, questionFor, questionIn, QUESTIONS } = await load("shared/agents/asks-back.js");
const { findCards } = await load("shared/agents/cards.js");
const { searchAction } = await load("shared/agents/card-desk.js");
const { allTopics, topicsIn } = await load("shared/agents/topics.js");
const { Words } = await load("shared/agents/words.js");
const { search } = await load("sites/recovery/js/search.js");
const cards = JSON.parse(read("sites/recovery/cards.json")),
  byRef = new Map(cards.map((card) => [card.ref, card]));
const words = new Words(catalogue);

const ALONE = "What should somebody who lives alone get ready before a new knee?";
const all = Object.entries(QUESTIONS).flatMap(([id, { yes, no }]) =>
  [yes, no].filter(Boolean).map((answer) => ({ id, ...answer })),
);
/** What the desk asks back about a request, as its search works it out. */
const askedAbout = (request, wish) =>
  questionFor(request, findCards(cards, words, { joint: "knee", about: request }), wish);

test("every answer that goes back to the desk brings a card that is for both joints and not urgent", () => {
  assert.equal(all.length, 5);
  for (const { says, card } of all) {
    const { joints, when } = byRef.get(card);
    assert.deepEqual([[...joints].sort(), when === "urgent"], [["hip", "knee"], false], says);
    assert.equal(cardFor(says), card);
  }
  const topics = allTopics();
  for (const { told, no, without } of Object.values(QUESTIONS)) {
    for (const topic of told) assert.ok(topics.includes(topic), topic);
    assert.equal(Boolean(no), !without, "after every answer there is something to say");
  }
});

test("a question and what goes out for it say nothing about anybody's health, and are short", () => {
  for (const text of [...Object.values(QUESTIONS).map(({ asks }) => asks), ...all.map(({ says }) => says)]) {
    assert.ok(text.length <= 60, text);
    assert.doesNotMatch(
      text,
      /\b(?:pain|hurts?|weight|heart|diabet\w*|medic\w*|tablets?|drink|smoke|ill|sick|age|old)\b/i,
    );
  }
  for (const { asks } of Object.values(QUESTIONS))
    assert.match(asks, /^(?:Do|Will) [^?]+\?$/, "it can be answered with yes or no");
});

test("without its agent the desk asks what it doesn't know yet, and only when the answer would bring another card", () => {
  assert.equal(askedAbout(ALONE), "stairs");
  assert.equal(
    askedAbout("What should somebody who lives alone and has stairs at home know before a new knee?"),
    "driving",
  );
  assert.equal(askedAbout("What can a helper at home do after a new knee?"), "stairs", "somebody will be there");
  const told = "I live alone and have stairs at home. When can I drive and go back to work after a new knee?";
  assert.equal(questionFor(told, [byRef.get("H04")]), null, "there is nothing left to ask");
  assert.equal(
    questionFor(ALONE, [byRef.get("H04"), byRef.get("H08")]),
    "driving",
    "the card on stairs is there already",
  );
  assert.equal(
    questionFor("When should I call for help?", [byRef.get("H01")]),
    null,
    "nobody is asked anything beside signs that can't wait",
  );
});

test("a question belongs to what they asked, or none is asked", () => {
  for (const [request, question] of [
    ["What should people get ready at home before a new knee?", "stairs"], // the card on living alone comes with it already
    ["How do people manage stairs in the first days after a new knee?", "home"],
    ["How do people wash and dress in the first weeks after a new knee?", "home"],
    ["How do people sleep best in the first weeks after a new knee?", "stairs"],
    ["When can people drive again after a new knee?", "job"],
    ["When can people go back to work after a new knee?", "driving"],
    ["How long does it take to get over a new knee?", "job"],
    ["When can people try kneeling on a new knee?", null],
    ["What should people know about pain relief after a new knee?", null],
    ["How do people look after the wound after a new knee?", null],
  ]) {
    assert.equal(askedAbout(request), question, request);
    for (const wish of ["home", "stairs", "job", "driving"])
      if (!question) assert.equal(askedAbout(request, wish), null, `${request} ${wish}`);
  }
});

test("whose first days at home are over is not asked who will be there then", () => {
  assert.equal(askedAbout("New knee: when can I climb the stairs normally?"), "home");
  for (const request of [
    "New left knee, operated three weeks ago. When will I climb my stairs normally again?",
    "New knee: how many stairs should I be doing by now?",
  ])
    assert.equal(askedAbout(request, "home"), null, request);
});

test("nobody who says they are retired, or 70 or more, is asked about a job", () => {
  const over = "How long does it take to get over a new knee?";
  assert.equal(askedAbout(over), "job");
  assert.equal(askedAbout(`I'm 64. ${over}`), "job");
  for (const told of ["I'm 71.", "I am retired.", "My mum is 83 years old.", "She's 75."])
    assert.equal(askedAbout(`${told} ${over}`), null, told);
});

test("what its agent wants to know counts, but it can only choose among our questions", () => {
  assert.equal(askedAbout(ALONE, "driving"), "driving");
  assert.equal(askedAbout(ALONE, "driving (a car)"), "driving");
  assert.equal(askedAbout(ALONE, "Job (to go back to)"), null, "beside living alone a job comes out of the blue");
  assert.equal(askedAbout("When can people drive again after a new knee?", "Job (to go back to)"), "job");
  assert.equal(askedAbout(ALONE, "Do you have stairs at home?"), "stairs");
  assert.equal(askedAbout(ALONE, "home"), "stairs", "that somebody lives alone was in the request");
  for (const wish of ["nothing", "Nothing.", "none", "What is your blood pressure?", "jobs", "how much do you weigh"])
    assert.equal(askedAbout(ALONE, wish), null, wish);
});

test("the desk's answer ends with the question, and an answer to it brings exactly one card and no other question", async () => {
  globalThis.fetch = async (address) =>
    new Response(read(/cards\.json$/.test(address) ? "sites/recovery/cards.json" : "shared/catalogue/catalogue.json"));
  const { execute, inputSchema } = searchAction({ ...search, share: true });
  assert.deepEqual(
    [inputSchema.required, inputSchema.properties.ask_back.type, inputSchema.properties.ask_back.enum],
    [["about"], "string", undefined],
    "a stranger's model may leave it out or write what it likes",
  );
  const { report } = await execute({ joint: "knee", about: ALONE });
  assert.match(report, /\[H04\].* Do you have stairs at home\?$/);
  assert.equal(questionIn(report), "stairs");
  const without = await execute({ joint: "knee", about: ALONE, ask_back: "nothing" });
  assert.deepEqual(
    [without.report, questionIn(without.report)],
    [report.replace(" Do you have stairs at home?", ""), null],
  );
  for (const { says, card } of all) {
    const answer = await execute({ joint: "not said", about: says });
    assert.deepEqual(
      [answer.cards.map(({ reference }) => reference), questionIn(answer.report)],
      [[`[${card}]`], null],
      says,
    );
  }
  const nothing = async (about, why) =>
    assert.equal(questionIn((await execute({ joint: "knee", about })).report), null, why);
  await nothing("zebra?", "where no card fits, nothing is asked");
  await nothing("Living alone with a new knee", "what is no question gets none back");
  await nothing(
    "There are stairs at home. What should somebody who lives alone get ready before a new knee?",
    "there is no second round",
  );
});

test("the questions stand in the desk's answer in our words, whatever else is in it", () => {
  assert.equal(questionIn("Plan early [H04]. Do you have stairs at home?"), "stairs");
  for (const text of ["Plan early [H04]. What is your blood pressure?", "", "Do you have any illness at home?"])
    assert.equal(questionIn(text), null, text);
  assert.deepEqual(
    topicsIn("There are stairs at home."),
    ["stairs"],
    "so the page knows afterwards what the desk has told about",
  );
});
