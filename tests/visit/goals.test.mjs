// What the visitor said, and the goals it leads to: from what small models really proposed, and
// from key words alone. A card may only ever show words the visitor typed.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, dice, openVisit } from "./helpers/world.mjs";

const KNEE = "I'm 71 and live alone. I want to kneel in my garden again and sleep through the night. Is a new knee worth it?";
const MUM = "Mum can't get her socks on or do her own shopping any more. Will a new hip change that?";
const SPANISH = "Quiero volver a bajar las escaleras sin miedo. Me van a operar de la rodilla.";
const DANCE = "I'd love to dance at my granddaughter's wedding in June. They say I need a new hip.";

const GOALS = { [KNEE]: ["knee-kneel", "knee-night"], [MUM]: ["hip-shop", "hip-socks"], [SPANISH]: ["knee-stairs"], [DANCE]: [] };

// What Qwen 3.5 4B, Llama 3.2 3B and Ministral 3 3B answered to these four messages.
const PROPOSED = [
  ["Qwen", KNEE, { joint: "knee", goals: [{ quote: "I want to kneel in my garden again", question: "knee-kneel" }, { quote: "sleep through the night", question: "knee-night" }], unasked: [] }],
  ["Qwen", MUM, { joint: "hip", goals: [{ quote: "Mum can't get her socks on", question: "hip-socks" }, { quote: "do her own shopping", question: "hip-shop" }] }],
  ["Qwen", SPANISH, { joint: "knee", goals: [{ quote: "bajar las escaleras", question: "knee-stairs" }] }],
  ["Qwen, two ids for one wish", DANCE, { joint: "hip", goals: [{ quote: "dance", question: "hip-walk" }, { quote: "dance", question: "hip-work" }] }],
  ["Qwen, the operation as a goal", DANCE, { joint: "hip", goals: [{ quote: "dance at my granddaughter's wedding", question: "hip-work" }, { quote: "need a new hip", question: "hip-pain" }] }],
  ["Llama, the id with its name", KNEE, { joint: "knee", goals: [{ quote: "kneel in my garden again", question: "knee-kneel = Kneel down and get up again;" }, { quote: "sleep through the night", question: "knee-night = Sleep without pain;" }], unasked: [{ quote: "Is a new knee worth it?", closest: ["knee-pain = Have little or no pain in the knee;", "knee-giveway = Trust my knee not to give way;"] }] }],
  ["Llama, two ids in one field", MUM, { joint: "hip", goals: [{ quote: "Mum can", question: "hip-socks = Put on my own socks or tights; hip-shop = Do my own shopping;" }] }],
  ["Llama, a quote that says nothing", MUM, { joint: "hip", goals: [{ quote: "Mum can", question: "hip-socks" }, { quote: "Mum can", question: "hip-shop" }], unasked: [{ quote: "Mum can", closest: ["hip-transport", "hip-wash", "hip-shop"] }] }],
  ["Llama, the operation as a wish", SPANISH, { joint: "knee", goals: [{ quote: "bajar las escaleras", question: "knee-stairs" }], unasked: [{ quote: "Me van a operar de la rodilla", closest: ["knee-pain", "knee-night"] }] }],
  ["Llama, only \"I\"", DANCE, { joint: "hip", goals: [{ quote: "I", question: "hip-pain" }], unasked: [{ quote: "I", closest: ["hip-sudden", "hip-night"] }] }],
  ["Ministral, the list's words as a quote", KNEE, { joint: "knee", goals: [{ quote: "Kneel down and get up again in my garden", question: "knee-kneel" }, { quote: "Sleep without pain", question: "knee-night" }], unasked: [{ quote: "Is a new knee worth it?", closest: ["knee-pain"] }] }],
  ["Ministral, its own full stops", MUM, { joint: "hip", goals: [{ quote: "Mum can't get her socks on.", question: "hip-socks" }, { quote: "Mum can't do her own shopping any more.", question: "hip-shop" }] }],
  ["Ministral", SPANISH, { joint: "knee", goals: [{ quote: "Bajar las escaleras sin miedo", question: "knee-stairs" }] }],
  ["Ministral, dancing as walking", DANCE, { joint: "hip", goals: [{ quote: "I'd love to dance at my granddaughter's wedding in June.", question: "hip-walk" }], unasked: [{ quote: "They say I need a new hip.", closest: ["hip-pain", "hip-sudden"] }] }],
  ["nothing at all", KNEE, {}],
  ["nothing at all, in Spanish", SPANISH, {}],
  ["nonsense", KNEE, { joint: "elbow", goals: [{ quote: "win the lottery", question: "knee-fly" }, "x", null, 5], unasked: "no" }],
];

const heard = (visit) => visit.goals.filter((goal) => goal.question).map((goal) => goal.question).sort();

for (const [who, words, proposal] of PROPOSED) {
  test(`${who}: "${words.slice(0, 32)}…" leads to the right cards`, async () => {
    const { visit } = await openVisit({ words: [words] });
    const { accepted } = visit.propose(proposal);
    assert.deepEqual(heard(visit), GOALS[words]);
    assert.equal(visit.joint, words === MUM || words === DANCE ? "hip" : "knee");
    for (const { quote } of accepted) assert.ok(words.includes(quote), `"${quote}" is what they typed`);
    const never = visit.goals.filter((goal) => !goal.question);
    assert.equal(never.length, words === DANCE ? 1 : 0, "only dancing was never asked about");
    if (words === DANCE) assert.deepEqual([never[0].quote.includes("dance"), never[0].closest[0]], [true, "hip-walk"]);
    assert.equal(visit.scene, "heard");
  });
}

for (const [words, expected] of Object.entries(GOALS)) {
  test(`without an AI "${words.slice(0, 32)}…" leads to the same goals`, async () => {
    const { visit } = await openVisit({ words: [words] });
    const { understood, say } = visit.matchWords();
    assert.equal(understood, true);
    assert.equal(say, null);
    assert.deepEqual(heard(visit), expected);
    for (const { quote } of visit.goals) assert.ok(words.includes(quote));
  });
}

test("what it did not understand it says so", async () => {
  for (const [words, why] of [["The weather is lovely today.", "no-match"], ["Minä haluan taas kävellä metsässä koirani kanssa joka aamu.", null]]) {
    const { visit } = await openVisit({ words: [words] });
    const result = visit.matchWords();
    assert.equal(result.understood, false, words);
    assert.match(result.say, /Please tap what matters to you/);
    if (why) assert.equal(result.why, why);
    assert.deepEqual(visit.goals, []);
  }
});

test("a quote that nobody typed is refused, with a reason an agent can act on", async () => {
  const { visit } = await openVisit({ words: ["I want to kneel again, and my knee hurts at night."] });
  const { accepted, refused } = visit.propose({ joint: "knee", goals: [{ quote: "kneel again", question: "knee-kneel" }, { quote: "ride my motorbike to Spain", question: "knee-transport" }] });
  assert.deepEqual(accepted.map(({ question }) => question), ["knee-kneel", "knee-night"], "the night was plain to see");
  assert.deepEqual(refused, [{ quote: "ride my motorbike to Spain", why: "The visitor did not write that. Copy their own words." }]);
});

test("whatever a model quotes, the cards show the visitor's words", async () => {
  const words = "I'm 68. I'd like to walk the dog for an hour, sit on the floor with my grandchildren, and get up from the sofa without pushing. The nights are bad, and I can't kneel to light the fire.";
  const pieces = words.split(/\s+/);
  const next = dice(7);
  const ids = catalogue.questions.map((question) => question.id);
  for (let i = 0; i < 400; i += 1) {
    const { visit } = await openVisit({ words: [words] });
    const quote = () => {
      const from = next(pieces.length - 2);
      const stretch = pieces.slice(from, from + 1 + next(9)).flatMap((word) => [[word], [word.toUpperCase()], [word], [], [word, "really"], ["your"]][next(6)]);
      return stretch.join(" ");
    };
    visit.propose({ joint: ["knee", "hip", "not said"][next(3)], goals: Array.from({ length: next(5) }, () => ({ quote: quote(), question: ids[next(ids.length)] })), unasked: Array.from({ length: next(3) }, () => ({ quote: quote(), closest: [ids[next(ids.length)]] })) });
    const goals = visit.goals;
    for (const goal of goals) assert.ok(words.includes(goal.quote), `"${goal.quote}"`);
    const joints = goals.flatMap((goal) => [goal.question, ...goal.closest]).filter(Boolean).map((id) => id.split("-")[0]);
    assert.ok(new Set(joints).size <= 1, "the questions are about one joint");
    assert.equal(new Set(goals.map((goal) => goal.question).filter(Boolean)).size, goals.filter((goal) => goal.question).length, "no question twice");
    assert.ok(goals.length <= 6);
  }
});

test("a question for the other joint moves to the visitor's own", async () => {
  const { visit } = await openVisit({ words: ["I need a new hip. I want to climb the stairs and kneel in church."] });
  visit.propose({ joint: "knee", goals: [{ quote: "climb the stairs", question: "knee-stairs" }, { quote: "kneel in church", question: "knee-kneel" }] });
  assert.deepEqual(visit.goals.map(({ question, closest }) => [question, closest]), [["hip-stairs", []], [null, ["hip-socks", "hip-stand"]]]);
});

test("the joint can be corrected by a tap, and then words don't change it", async () => {
  const { visit } = await openVisit({ words: ["I want to kneel in my garden and climb the stairs with my new knee."] });
  visit.matchWords();
  assert.deepEqual(heard(visit), ["knee-kneel", "knee-stairs"]);
  visit.setJoint("hip");
  assert.deepEqual(visit.goals.map((goal) => goal.question), [null, "hip-stairs"], "nobody with a new hip was asked about kneeling");
  visit.say("My knee");
  assert.equal(visit.joint, "hip");
  assert.throws(() => visit.setJoint("elbow"), /knee or hip/);
});

test("six goals are enough, one is never there twice, and a dropped one stays away", async () => {
  const { visit } = await openVisit({ words: ["With my new knee I want to kneel, walk, climb down the stairs, sleep at night, do my shopping, drive my car, get out of the chair and stop limping."] });
  visit.matchWords();
  assert.equal(visit.goals.length, 6);
  const again = visit.propose({ goals: [{ quote: "kneel", question: "knee-kneel" }] });
  assert.equal(visit.goals.length, 6);
  assert.equal(again.accepted[0].question, "knee-kneel");
  const { id } = visit.goals.find((goal) => goal.question === "knee-kneel");
  visit.drop(id);
  const { refused } = visit.propose({ goals: [{ quote: "kneel", question: "knee-kneel" }] });
  assert.equal(refused[0].why, "The visitor dropped this one.");
  assert.equal(visit.goals.find((goal) => goal.id === id).state, "dropped");
});

test("a tapped question is a kept goal, and gets the visitor's words when they come", async () => {
  const { visit } = await openVisit();
  const goal = visit.add("knee-kneel");
  assert.deepEqual([goal.state, goal.by, goal.quote, visit.joint], ["kept", "tap", null, "knee"]);
  visit.say("I want to kneel in my garden");
  visit.propose({ goals: [{ quote: "kneel in my garden", question: "knee-kneel" }] });
  assert.equal(visit.goals.length, 1);
  assert.equal(visit.goals[0].quote, "kneel in my garden");
  assert.throws(() => visit.add("knee-fly"), /There is no question knee-fly/);
  assert.throws(() => visit.keep("g99"), /There is no goal g99/);
});

test("a pasted key is not kept, and neither is an empty message", async () => {
  const { visit } = await openVisit();
  assert.equal(visit.say(`my key is sk-${"Ab3".repeat(12)}`), false);
  assert.equal(visit.say("   "), false);
  assert.equal(visit.say(null), false);
  assert.deepEqual(visit.words, []);
  assert.equal(visit.text, "");
});

test("what stood last can be reworded or taken out", async () => {
  const { visit } = await openVisit({ words: ["one", "two and three"] });
  visit.reword("two");
  assert.deepEqual(visit.words, ["one", "two"]);
  visit.reword("");
  assert.deepEqual(visit.words, ["one"]);
});

test("everything the page has to redraw is announced", async () => {
  const { visit } = await openVisit();
  const heardOf = [];
  visit.on("change", ({ what }) => heardOf.push(what));
  visit.say(KNEE);
  visit.matchWords();
  visit.keep("g1");
  visit.drop("g2");
  visit.go("about", "knee-kneel");
  assert.deepEqual(heardOf, ["words", "goals", "scene", "goals", "goals", "scene"]);
  assert.throws(() => visit.go("nowhere"), /There is no scene nowhere/);
});
