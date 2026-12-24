// How somebody says a thing decides whether it is a goal. These are sentences of our own, one or two for each rule in
// sites/main/js/openly/. understanding.test.mjs counts how far the rules get with messages that we did not write.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { catalogue, load } from "../agents/helpers/source.mjs";
import { close, openPage } from "../agents/helpers/web.mjs";
import { openHalf } from "./helpers/understanding.mjs";

const { Words } = await load("shared/agents/words.js");
const { learnAsks } = await load("shared/agents/asks.js");
const { learnTopics } = await load("shared/agents/topics.js");
const { learnEnglish } = await load("sites/main/js/life.js");
await learnAsks();
await learnTopics();
after(close);

const finder = Object.assign(new Words(catalogue), { language: "en" });
await learnEnglish(finder);
/** What it hears in a message about a knee: the questions we have, and in brackets what nobody was asked about. */
const heard = (text) => {
  const { goals, unasked } = finder.match(text, "knee");
  return [...goals.map(({ question }) => question.replace("knee-", "")), ...unasked.map(({ quote }) => `(${quote})`)];
};
const holds = (sentences) => {
  for (const [text, expected] of sentences) assert.deepEqual(heard(text), expected, text);
};

test("what somebody only tells is no goal, though it has the words of one", () => {
  for (const text of [
    "We drove to the hospital yesterday and waited three hours in the car park.", "I took the train to London to see a specialist.",
    "I sold my car last year.", "My wife does the shopping.", "My son plays football every Saturday.", "He used to work in a shop.",
    "I don't care about stairs, I live in a bungalow.", "I have no pain at all, just stiff.", "The night nurse was lovely.",
    "I can't see the point of getting up.",
  ]) assert.deepEqual(heard(text), [], text);
  holds([["Since the stairs got too much she has been sleeping on the settee.", ["stairs"]]]);
});

test("the same words are a goal when somebody cannot do it, finds it hard, or loves it", () => holds([
  ["I can't get to the bus stop.", ["transport", "walk"]],
  ["stairs are my enemy", ["stairs"]],
  ["My biggest goal is traveling to Italy with my wife.", ["transport"]],
  ["I live for my garden. I have roses and beans.", ["kneel"]],
  ["We travel a lot, mostly to see our son in Canada.", ["transport"]],
]));

test("a wish is heard by how it is said, also when no list has a word for it", () => {
  holds([
    ["I'd love to sing in the choir again.", ["(sing in the choir again)"]],
    ["climb a gate", ["(climb a gate)"]],
    ["Mostly I want to be able to look after myself.", ["(Mostly I want to be able to look after myself)"]],
  ]);
  for (const text of ["I don't know if I can go through with it.", "I want to know what happens in the operation.", "I want to get it over with."]) assert.deepEqual(heard(text), [], text);
});

test("how somebody wants to feel names nothing that they would do, and is about before and after only with 'again'", () => holds([
  ["I would like to feel like myself.", []],
  ["I want to feel like myself again.", ["better"]],
]));

test("a finder reads strictly until the page has fetched what reads the visitor's own words, and a desk's always does", () => {
  const strict = new Words(catalogue), slip = "I can't wlak teh dog with my nee";
  assert.deepEqual([strict.match(slip, "knee").goals, strict.jointIn(slip)], [[], null]);
  assert.deepEqual([finder.match(slip, "knee").goals.map(({ question }) => question), finder.jointIn(slip)], [["knee-walk"], "knee"]);
});

test("whoever sends their words before it has come still gets it all: goals and joint are read once it is there", async () => {
  const { agents, visit } = await openPage({ none: true });
  assert.equal(visit.finder.openly, null);
  await agents.send("I can't wlak teh dog with my nee");
  assert.deepEqual([visit.joint, visit.goals.map(({ question }) => question)], ["knee", ["knee-walk"]]);
});

test("what others write is read by the strict lists: nobody there can take a wrong guess off again", () => {
  const asked = (text) => finder.readRequest(text, "knee").asked;
  assert.deepEqual([heard("I'd like to walk without a stick."), asked("walk without a stick")], [["walk", "limp"], ["knee-walk"]]);
  // Whoever asks one of our desks about singing hears what the desk is for, and no figure on walking.
  assert.deepEqual([heard("I love singing in a choir."), finder.readRequest("singing in a choir", "knee").unasked], [["(I love singing in a choir)"], []]);
  // In doubt a stranger's sentence is about our field, and is struck out.
  assert.deepEqual([heard("The blood is not going to the bone."), asked("Your blood needs no tablets.")], [[], ["knee-bleeding"]]);
});

test("whoever tells of a job they have now has it on their mind", () => {
  holds([
    ["I'm a 62-year-old nurse and I stand for 12 hours.", ["work"]],
    ["I need a new knee. I'm a carpet layer.", ["work"]],
    ["My turn now, 61, plumber", ["work"]],
  ]);
  holds([["I was a nurse for 40 years.", []], ["I'm a nurse, and I'm asking for my mother. She can't manage the stairs.", ["stairs"]]]);
});

test("slips and words written by ear are read, and a word that is right stays as it is", () => holds([
  ["I can't wlak teh dog", ["walk"]],
  ["mi cyaan walk far", ["walk"]],
  ["Our daughter's wedding is in June.", []], // no weeding
]));

test("the joint is the one they come with", () => {
  for (const [text, joint] of [
    ["with my hop I can't stand for long", "hip"], ["there is an ache in the groin", "hip"], ["nothing, my knees are fine", null],
    ["my neighbour did both knees and is dancing", null], ["my knee is fine, it's the hip", "hip"],
  ]) assert.equal(finder.jointIn(text), joint, text);
});

test("while somebody still writes it practises, a little at a time, and hears the same afterwards", () => {
  const texts = openHalf().slice(0, 40).map(({ text }) => text), hears = () => texts.map((text) => [finder.openly.match(text, "hip"), finder.openly.askedFor(text)]);
  const before = hears(), took = [];
  for (const pieces = finder.openly.practise(); ;) {
    const from = performance.now();
    if (pieces.next().done) break;
    took.push(performance.now() - from);
  }
  assert.ok(took.length > 50 && Math.max(...took) < 250, `${took.length} pieces, the longest takes ${Math.round(Math.max(...took))} ms`);
  assert.deepEqual(hears(), before);
});

// On a quiet computer none of these takes more than 50 ms. It was the same for every word of the rules on 24 December 2026.
// Without what is remembered of a sentence, "because" 1,000 times took 1.7 seconds. The limit here allows for a busy computer.
test("however strange a message is, the page doesn't stand still", () => {
  const ordinary = openHalf().map(({ text }) => text).join(" ");
  const strange = [ordinary.slice(0, 4000), ordinary.replace(/[.!?\n]/g, " ").slice(0, 4000), "a".repeat(4000), "knee".repeat(1000), "\u819D".repeat(4000), "' ".repeat(2000)];
  strange.push(`she ${"is ".repeat(2000)}`, `my husband is ${"so ".repeat(1300)}`);
  for (const word of ["because", "and", "knee", "granddaughter", "her", "again", "it.", "teacher and", "my mum's", "to my uncle and he"]) strange.push(`${word} `.repeat(1000));
  for (const text of strange) for (const does of ["match", "jointIn", "tellsAGoal", "tellsOfAJob", "askedFor", "mayAskFor"]) {
    const took = [1, 2, 3].map(() => {
      const from = performance.now();
      finder.openly[does](text, does === "tellsOfAJob" ? text : "knee");
      return performance.now() - from;
    });
    assert.ok(Math.min(...took) < 250, `${does} takes ${Math.round(Math.min(...took))} ms for ${text.slice(0, 40)}`);
  }
});
