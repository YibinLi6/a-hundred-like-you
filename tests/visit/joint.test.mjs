// The visitor says which joint it is, and some of them correct that later. Then the page is about the
// other joint, and nothing on it is left from the first.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { visitActions } = await load("sites/main/js/actions.js");
const { knownAnswer } = await load("sites/main/js/route/known-answer.js");
const { sentencesIn } = await load("sites/main/js/sentences.js");

const STAIRS = "I want to climb the stairs and kneel in my garden with my new knee.";
const asked = (visit) => visit.goals.map(({ question }) => question);
const onTheSheet = (visit) => {
  visit.draftSheet();
  return visit.sheet.questions.map(({ id }) => id);
};

async function withGoals(words) {
  const { visit, ...world } = await openVisit({ words: [words] });
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  return {
    visit,
    ...world,
    tools: Object.fromEntries(visitActions(visit).map(({ name, execute }) => [name, execute])),
  };
}

test("a picture of the one joint waits while the page is about the other", async () => {
  const { visit } = await openVisit();
  visit.setJoint("knee");
  visit.add("knee-kneel"); // nobody with a new hip was asked about that
  visit.setJoint("hip");
  assert.deepEqual([asked(visit), onTheSheet(visit)], [[], []]);
  visit.add("hip-stairs");
  assert.deepEqual([asked(visit), onTheSheet(visit)], [["hip-stairs"], ["g2"]]);

  const { visit: later } = await openVisit(); // after a reload
  await later.restore(JSON.parse(JSON.stringify(visit.snapshot())));
  assert.deepEqual([asked(later), onTheSheet(later)], [["hip-stairs"], ["g2"]]);
  for (const one of [visit, later]) {
    one.setJoint("knee");
    assert.deepEqual(
      [asked(one), onTheSheet(one)],
      [
        ["knee-kneel", "knee-stairs"],
        ["g1", "g2"],
      ],
    );
  }
});

test("what an AI found for one joint comes back with it, in any language", async () => {
  const { visit } = await openVisit({ words: ["Θέλω να μπορώ να γονατίζω ξανά στον κήπο μου"] }); // the page knows no words of Greek
  visit.setJoint("knee");
  visit.propose({ goals: [{ quote: "γονατίζω ξανά στον κήπο", question: "knee-kneel" }] });
  assert.deepEqual(asked(visit), ["knee-kneel"]);
  visit.setJoint("hip");
  assert.deepEqual(asked(visit), [null], "their own words stay, and nobody with a new hip was asked about it");
  visit.setJoint("knee");
  assert.deepEqual(
    visit.goals.map(({ question, closest }) => [question, closest]),
    [["knee-kneel", []]],
  );
});

test("a snapshot in which a goal has lost its question and its words brings no empty line back", async () => {
  const { visit } = await openVisit();
  await visit.restore({
    joint: "hip",
    goals: [
      { id: "g1", quote: null, question: null, closest: [], state: "kept", by: "tap" },
      { id: "g2", quote: null, question: "hip-stairs", closest: [], state: "kept", by: "tap" },
    ],
  });
  assert.deepEqual([asked(visit), onTheSheet(visit)], [["hip-stairs"], ["g2"]]);
});

test('"It\'s my hip" turns the page to the hip, whatever was tapped before', async () => {
  for (const isTapped of [false, true]) {
    for (const words of ["It's my hip.", "Sorry, it's my hip, not my knee.", "No, I meant my hip"]) {
      const { visit } = await withGoals(STAIRS),
        heardOf = [];
      if (isTapped) visit.setJoint("knee");
      visit.go("answer", "knee-stairs");
      visit.on("change", ({ what }) => heardOf.push(what));
      visit.say(words);
      assert.deepEqual([visit.joint, asked(visit)], ["hip", ["hip-stairs", null]], words);
      assert.ok(heardOf.includes("joint"), "the page draws what depends on it");
      assert.deepEqual(
        [visit.scene, visit.question],
        ["heard", "hip-stairs"],
        "the answer about a knee goes, and the goals show what became of them",
      );
    }
  }
});

test("other words about a joint don't turn round what was tapped", async () => {
  const { visit } = await withGoals(STAIRS);
  visit.setJoint("hip");
  for (const words of [
    "My knee was done in 2019",
    "My mum's knee took a year",
    "How does a new knee compare?",
    "Not my knee",
  ]) {
    visit.say(words);
    assert.equal(visit.joint, "hip", words);
  }
});

test("nor what was kept: whoever tells of another joint keeps their number", async () => {
  for (const words of [
    "My sister had a new hip last year. How long was she in hospital?",
    "My hip hurts too. Does that matter?",
    "Does limping hurt my hip?",
    "My husband had his hip done and he is dancing again",
    "And the hip?",
  ]) {
    const { visit } = await withGoals("I want to kneel in my garden again after my new knee");
    tapAll(visit);
    await visit.answer("knee-kneel");
    visit.go("answer", "knee-kneel");
    visit.say(words);
    assert.deepEqual(
      [visit.joint, visit.scene, visit.question, asked(visit)],
      ["knee", "answer", "knee-kneel", ["knee-kneel"]],
      words,
    );
    visit.say("No, it's my hip that needs doing, not my knee");
    assert.equal(visit.joint, "hip", "a plain word counts");
  }
});

test("and what is told of the other joint is no goal for this one", async () => {
  for (const [words, goals] of [
    ["My hip hurts too. Does that matter?", ["knee-kneel"]],
    ["My husband had his hip done and he is dancing again", ["knee-kneel"]],
    ["My hip hurts too. I also want to climb the stairs.", ["knee-kneel", "knee-stairs"]],
  ]) {
    const { visit } = await withGoals("I want to kneel in my garden again after my new knee");
    visit.say(words);
    visit.matchWords();
    assert.deepEqual([visit.joint, asked(visit)], ["knee", goals], words);
  }
  const { visit } = await openVisit(); // who has only tapped a joint so far still tells what they want
  visit.setJoint("knee");
  visit.say("I want to climb the stairs with my new hip");
  visit.matchWords();
  assert.deepEqual(asked(visit), ["knee-stairs"]);
});

test("an AI can't make it one either, as long as the clause that it quotes is about the other joint", async () => {
  const OTHER =
    "Nobody was asked whether another joint hurts, too. The figures are about the joint that was operated on.";
  const propose = async (words, quote, question) => {
    const { visit } = await withGoals("I want to kneel in my garden again after my new knee");
    visit.say(words);
    const { propose_goals } = Object.fromEntries(visitActions(visit).map(({ name, execute }) => [name, execute]));
    const { report } = propose_goals({ joint: "knee", goals: [{ quote, question }] });
    return { goals: asked(visit), report };
  };
  for (const [words, quote] of [
    ["My hip hurts at night, too", "My hip hurts at night"],
    ["My hip hurts at night, too", "hurts at night"],
    ["También me duele la cadera por la noche", "me duele la cadera por la noche"],
  ]) {
    const { goals, report } = await propose(words, quote, "knee-night");
    assert.deepEqual(goals, ["knee-kneel"], words);
    if (!words.startsWith("También")) assert.equal(report, OTHER);
  }
  for (const words of [
    "My hip is fine, but I want to climb the stairs",
    "I had my hip done in 2019, now I want to climb the stairs",
  ])
    assert.deepEqual(
      (await propose(words, "climb the stairs", "knee-stairs")).goals,
      ["knee-kneel", "knee-stairs"],
      words,
    );
});

test("whoever has chosen what only people with the other joint were asked hears that", async () => {
  const says = (visit) => knownAnswer(visit, { named: [], askedAt: new Set() }),
    { whatNext } = sentencesIn("en");
  const { visit } = await openVisit();
  visit.setJoint("knee");
  visit.add("knee-kneel");
  visit.say("It's my hip");
  assert.equal(says(visit), "People with a new hip were not asked about kneeling. What else matters to you?");
  visit.add("hip-socks");
  visit.say("Sorry, my knee");
  assert.equal(
    says(visit),
    "People with a new knee were not asked about putting on socks or tights. What else matters to you?",
  );
  visit.drop("g2");
  visit.say("My knee");
  assert.equal(says(visit), whatNext, "nobody has to hear of what they left out");
});

test("while the goals are on the page, or the pictures, somebody who says the joint stays there", async () => {
  for (const scene of ["arrive", "heard"]) {
    const { visit } = await withGoals(STAIRS);
    visit.go(scene);
    visit.say("It's my hip");
    assert.equal(visit.scene, scene);
  }
});

test("what an AI wrote about the one joint goes from the sheet with it", async () => {
  const { visit } = await withGoals(STAIRS);
  await visit.writeSheet({
    language: "en",
    questions: [{ source: "g1", ask: "Which kind of new knee makes stairs easier for me?" }],
  });
  visit.takeOffSheet("g2");
  visit.setJoint("hip");
  assert.deepEqual(
    visit.sheet.questions.map(({ id, ask }) => [id, ask]),
    [["g1", sentencesIn("en").askGoal]],
    "and what they took off stays off",
  );
  assert.equal(visit.sheet.by, "page");
});

test("an agent shows how it went for the visitor's own joint and for no other", async () => {
  const { visit, tools } = await withGoals("I want to climb the stairs with my new hip.");
  tapAll(visit);
  visit.say("How did it go for others?");
  for (const written of ["knee-stairs", "[count:knee-stairs]"])
    assert.equal((await tools.show_answer({ question: written })).question, "hip-stairs", written);
  const { shown, report } = await tools.show_answer({ question: "knee-kneel" });
  assert.equal(shown, false);
  assert.match(report, /^Nobody was asked about that\. The closest question is/);
  assert.deepEqual(asked(visit), ["hip-stairs"], "no goal of the other joint has come");
  assert.equal(visit.add("knee-walk").question, "hip-walk", "nor by any other way");
  assert.throws(() => visit.add("knee-kneel"), /Nobody with a new hip was asked about knee-kneel/);
});

test("the sheet asks nothing about a goal that was left out", async () => {
  const { visit } = await withGoals(
    "I want to kneel in my garden again and sleep through the night after my new knee.",
  );
  await visit.showCards(["E07", "E11", "H03", "H14"]);
  visit.setHospital("RRF");
  await visit.showHospital("RRF:knee-kneel");
  assert.deepEqual(onTheSheet(visit), ["g1", "E07", "hospital:knee-kneel", "g2", "E11", "H03"]);
  visit.drop("g1");
  assert.deepEqual(onTheSheet(visit), ["g2", "E11", "H03"], "what they asked about besides their goals stays");
  assert.deepEqual(
    visit.sheet.more.map(({ id }) => id),
    ["H14"],
  );
  visit.keep("g1");
  assert.deepEqual(onTheSheet(visit), ["g1", "E07", "hospital:knee-kneel", "g2", "E11", "H03"]);
});

test("the sheet asks nothing about the other joint", async () => {
  const { visit } = await withGoals("I want to climb the stairs and sleep through the night after my new knee.");
  await visit.showCards(["E07", "E14", "H03"]); // kneeling, exercises for either joint, living alone
  visit.setHospital("RRF");
  await visit.showHospital("RRF:knee-stairs");
  visit.say("It's my hip");
  assert.deepEqual(onTheSheet(visit), ["g1", "E14", "g2", "H03"]);
  assert.deepEqual(visit.sheet.more, []);
});

test("nor about the signs to look out for after an operation on it, which belong to no goal", async () => {
  const { visit } = await withGoals("I want to climb the stairs with my new knee.");
  const signs = JSON.parse(read("sites/recovery/cards.json")).find(
    ({ joints, when }) => when === "urgent" && String(joints) === "knee",
  );
  visit.partners = { card: async () => ({ ...signs, desk: "recovery" }), translated: async () => null };
  await visit.showCards([signs.ref]);
  assert.deepEqual(onTheSheet(visit), ["g1", signs.ref]);
  visit.say("It's my hip");
  assert.deepEqual([onTheSheet(visit), visit.sheet.more], [["g1"], []]);
});
