// What nobody was asked about: when the page goes on with the closest question, when it takes nothing for the
// visitor, and that a figure of the closest question is never told as one of their wish.

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load, openVisit, tapAll } from "./helpers/world.mjs";

const { takenForTheirs } = await load("sites/main/js/instead.js");
const { pageState } = await load("sites/main/js/page-state.js");
const { onlyClosest } = await load("sites/main/js/page/wording.js");
const { learnEnglish } = await load("sites/main/js/life.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const { Visit } = await load("sites/main/js/visit.js");

const HIKE = "Being able to go long hikes again with my dogs",
  SPORT = "Play hockey and run";

/** Somebody who has written this, without an AI. */
async function wrote(words, joint = "knee") {
  const opened = await openVisit({ words: [words] });
  await learnEnglish(opened.visit.finder);
  opened.visit.propose({});
  if (joint) opened.visit.setJoint(joint);
  return opened;
}
async function onStage(visit, question) {
  await visit.answer(question);
  visit.go("answer", question);
}
const asked = (visit) =>
  visit.goals.flatMap(({ question, state }) => (question && state !== "dropped" ? [question] : []));
const closest = (visit) => visit.goals.map(({ id }) => visit.closestFor(id));

test("when nobody was asked about anything they said, a yes goes on with the closest question", async () => {
  const { visit } = await wrote(HIKE);
  assert.deepEqual([closest(visit), asked(visit)], [["knee-walk"], []], "before they say yes it is no goal of theirs");
  visit.agree();
  assert.deepEqual(asked(visit), ["knee-walk"]);
  assert.deepEqual(visit.standsFor("knee-walk"), [HIKE]);
  tapAll(visit);
  await onStage(visit, "knee-walk");
  assert.ok(visit.shown("knee-walk"));
});

test("as soon as one thing they said has a question of its own, nothing is taken for them", async () => {
  const { visit } = await wrote("I want to kneel in my garden and dance again");
  assert.equal(visit.goals.length, 2);
  assert.deepEqual(closest(visit), [null, null]);
  visit.agree();
  assert.deepEqual(asked(visit), ["knee-kneel"]);
});

test("two wishes with the same closest question lead to one number", async () => {
  const { visit } = await wrote(SPORT);
  assert.deepEqual(closest(visit), ["knee-walk", "knee-walk"]);
  visit.agree();
  assert.deepEqual(asked(visit), ["knee-walk"]);
  assert.deepEqual(visit.standsFor("knee-walk"), ["Play hockey", "run"]);
  visit.drop(visit.goals[0].id);
  assert.deepEqual(
    [asked(visit), visit.standsFor("knee-walk")],
    [["knee-walk"], ["run"]],
    "it is still the closest question to the other",
  );
  visit.drop(visit.goals[1].id);
  assert.deepEqual(asked(visit), []);
});

test("where nothing comes close there is nothing to go on with", async () => {
  const { visit } = await openVisit();
  visit.restore({
    joint: "knee",
    goals: [{ id: "g1", quote: "ride my motorbike", question: null, closest: [], state: "heard", by: "words" }],
  });
  assert.equal(visit.closestFor("g1"), null);
  visit.agree();
  assert.deepEqual([visit.goals.length, asked(visit)], [1, []]);
});

test("one tap takes another of the closest questions, before the yes and after it", async () => {
  for (const isAfter of [false, true]) {
    const { visit } = await wrote(HIKE),
      [{ id }] = visit.goals;
    if (isAfter) visit.agree();
    visit.takeInstead("knee-walk", "knee-stand");
    assert.deepEqual([visit.closestFor(id), asked(visit)], ["knee-stand", isAfter ? ["knee-stand"] : []]);
    visit.agree();
    assert.deepEqual(
      [asked(visit), visit.standsFor("knee-stand"), visit.standsFor("knee-walk")],
      [["knee-stand"], [HIKE], []],
    );
  }
});

test("another question that is taken counts for all that had the same closest one, also where it was not close by itself", async () => {
  for (const isAfter of [false, true]) {
    const { visit } = await wrote("I want to ski, play tennis, play hockey and run again");
    assert.deepEqual(closest(visit), Array(4).fill("knee-walk"));
    if (isAfter) visit.agree();
    visit.takeInstead("knee-walk", "knee-limp");
    assert.deepEqual(closest(visit).filter(Boolean), Array(4).fill("knee-limp"));
    visit.agree();
    assert.deepEqual([asked(visit), visit.standsFor("knee-limp").length], [["knee-limp"], 4]);
  }
});

test("next to the number only the first of many wishes are named, and the paper has all of them", () => {
  const plain = (sentence) => String(sentence.with(({ text }) => text)),
    said = (...wishes) => {
      const { whole, brief, paper } = onlyClosest(wishes);
      return [plain(whole), plain(brief), String(paper)];
    };
  assert.deepEqual(said("ski", "play golf", "hike", "ride my bike again"), [
    "Nobody was asked about “ski”, “play golf” or 2 more things you said. This is the closest question.",
    "Closest question to “ski” and 3 more",
    "The closest question to “ski”, “play golf”, “hike” and “ride my bike again”, which nobody was asked about.",
  ]);
  assert.equal(
    said("ski", "play golf", "hike")[0],
    "Nobody was asked about “ski”, “play golf” or “hike”. This is the closest question.",
  );
  assert.equal(said("ski", "to be able to run")[1], "Closest question to “ski” and “run”");
});

test("“Not this” takes the closest question out with the wish, and both come back", async () => {
  const { visit } = await wrote(HIKE),
    [{ id }] = visit.goals;
  visit.agree();
  visit.drop(id);
  assert.deepEqual([asked(visit), visit.closestFor(id)], [[], null]);
  visit.keep(id);
  assert.equal(visit.closestFor(id), "knee-walk");
  visit.agree();
  assert.deepEqual(asked(visit), ["knee-walk"]);
});

test("a second wish with a question of its own leads on, unless they have already said yes", async () => {
  for (const hasAgreed of [false, true]) {
    const { visit } = await wrote(HIKE);
    if (hasAgreed) visit.agree();
    visit.say("I also want to climb the stairs");
    visit.propose({});
    assert.deepEqual(closest(visit).filter(Boolean), []);
    visit.agree();
    assert.deepEqual(asked(visit).sort(), hasAgreed ? ["knee-stairs", "knee-walk"] : ["knee-stairs"]);
    assert.deepEqual(visit.standsFor("knee-stairs"), []);
  }
});

test("who says the closest question in their own words has it as a goal, and no longer in place of a wish", async () => {
  const { visit } = await wrote(HIKE);
  visit.agree();
  visit.say("I want to walk for half an hour");
  visit.propose({});
  assert.deepEqual(asked(visit), ["knee-walk"]);
  assert.deepEqual(visit.standsFor("knee-walk"), []);
});

test("the other joint has the closest question among its own", async () => {
  const { visit } = await wrote(HIKE);
  visit.agree();
  visit.setJoint("hip");
  assert.deepEqual([asked(visit), visit.standsFor("hip-walk")], [["hip-walk"], [HIKE]]);
});

test("after a reload all of it is as it was", async () => {
  const { visit, count, partners } = await wrote(HIKE);
  const again = async () => {
    const other = new Visit({ catalogue, count, partners });
    await other.restore(JSON.parse(JSON.stringify(visit.snapshot())));
    return other;
  };
  visit.takeInstead("knee-walk", "knee-stand");
  assert.deepEqual(closest(await again()), ["knee-stand"]);
  visit.agree();
  const other = await again();
  assert.deepEqual([asked(other), other.standsFor("knee-stand")], [["knee-stand"], [HIKE]]);
});

test("the page and the paper say that it is only the closest question, and the wish is a question for the surgeon", async () => {
  const { visit } = await wrote(HIKE);
  assert.equal(onlyClosest([]), null);
  visit.agree();
  tapAll(visit);
  await onStage(visit, "knee-walk");
  const { whole, brief, paper } = onlyClosest(visit.standsFor("knee-walk"));
  assert.equal(
    String(whole.with(({ text }) => text)),
    `Nobody was asked about “${HIKE}”. This is the closest question.`,
  );
  assert.equal(String(brief.with(({ text }) => text)), "Closest question to “go long hikes again with my dogs”");
  assert.equal(String(paper), `The closest question to “${HIKE}”, which nobody was asked about.`);
  visit.draftSheet();
  assert.ok(
    visit.material().some(({ ask }) => ask.includes(HIKE)),
    JSON.stringify(visit.material()),
  );
});

test("agents read that the figure is of the closest question", async () => {
  const { visit } = await wrote(HIKE);
  visit.agree();
  tapAll(visit);
  await onStage(visit, "knee-walk");
  const state = pageState(visit);
  assert.match(state, /only the closest question to g1, which has no figure/);
  assert.match(state, /That is only the closest question\. .*So never say this figure of that\./);
});

test("the figure of the closest question never becomes one of the wish", async () => {
  const { visit } = await wrote(HIKE);
  visit.agree();
  tapAll(visit);
  await onStage(visit, "knee-walk");
  for (const said of [
    "[count:knee-walk] of 100 people like you could go hiking.",
    "[count:knee-walk] of 100 people like you could do that.",
    "[everyone:knee-walk] of 100 could go on long hikes with their dogs.",
  ]) {
    const instead = takenForTheirs(visit, said);
    assert.match(String(instead), /^Nobody was asked about ".*hikes.*"\. .*\[(?:count|everyone):knee-walk\]/, said);
  }
  assert.equal(
    takenForTheirs(visit, "[count:knee-walk] of 100 people like you could walk for more than a quarter of an hour."),
    null,
  );
  assert.equal(takenForTheirs(visit, "Nobody was asked about that."), null);
});

test("without a wish that nobody was asked about no figure is taken for anything", async () => {
  const { visit } = await wrote("I want to walk for half an hour");
  visit.agree();
  tapAll(visit);
  await onStage(visit, "knee-walk");
  assert.equal(takenForTheirs(visit, "[count:knee-walk] of 100 people like you could do that."), null);
});

test("what the page itself says about that figure stands in every language", async () => {
  for (const code of ["en", "es", "fr", "de", "it", "pt", "pl", "ro", "tr", "zh"]) {
    await learn(code);
    for (const { id, joint } of catalogue.questions.filter(({ kind }) => kind === "goal")) {
      const { visit } = await openVisit();
      visit.finder.language = code;
      visit.restore({
        joint,
        goals: [{ id: "g1", quote: "xylophone", question: null, closest: [id], state: "heard", by: "words" }],
      });
      visit.agree();
      assert.equal(takenForTheirs(visit, sentencesIn(code).figureOf(visit.questions.get(id))), null, `${code}: ${id}`);
    }
  }
});
