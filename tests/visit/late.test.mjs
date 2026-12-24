// Somebody asks a desk, a region or an AI for something, and goes on before it answers. What comes then
// must fit the visit as it is by now, or stay away.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load, openVisit, tapAll } from "./helpers/world.mjs";

const { visitActions } = await load("sites/main/js/actions.js");
const { knownAnswer } = await load("sites/main/js/route.js");
const { sentencesIn, worriesOf } = await load("sites/main/js/sentences.js");

/** Holds back what a method of `site` answers. Returns a function that lets it go. */
function late(site, method) {
  const real = site[method].bind(site);
  let release;
  const wait = new Promise((resolve) => { release = resolve; });
  site[method] = async (...request) => {
    await wait;
    return real(...request);
  };
  return release;
}

async function withKneeling() {
  const world = await openVisit();
  world.visit.add("knee-kneel");
  return world;
}

test("a hospital that they turn down while its desk still answers leaves nothing behind", async () => {
  for (const next of [null, "RVR"]) {
    const { visit, partners } = await withKneeling(), answer = late(partners, "figure");
    visit.setHospital("RRF");
    const asked = visit.showHospital("RRF:knee-kneel");
    visit.setHospital(next); // "Not this one"
    answer();
    assert.equal(await asked, null);
    visit.draftSheet();
    assert.deepEqual([visit.figures, visit.references(), visit.sheet.questions.map(({ kind }) => kind)], [[], [], ["goal"]]);
  }
});

test("a card that is asked for twice before its desk answers is there once", async () => {
  const { visit, partners } = await withKneeling(), answer = late(partners, "card");
  const asked = [visit.showCards(["E07"]), visit.showCards(["E07", "H03"])];
  answer();
  assert.deepEqual((await Promise.all(asked)).map(({ shown }) => shown), [["E07"], ["E07", "H03"]]);
  assert.deepEqual(visit.cards.map(({ ref }) => ref), ["E07", "H03"]);
});

test("cards of two desks don't wait for each other", async () => {
  const { visit, partners } = await withKneeling(), { card } = partners;
  partners.card = (ref) => (ref === "E07" ? new Promise(() => {}) : card.call(partners, ref)); // this desk never answers
  visit.showCards(["E07", "H03"]);
  for (let turns = 0; turns < 200 && !visit.cards.length; turns += 1) await new Promise((resolve) => setTimeout(resolve, 5));
  assert.deepEqual(visit.cards.map(({ ref }) => ref), ["H03"]);
});

/** Somebody has asked the guide how it went with the stairs, and the desks still count. */
async function whileCounting() {
  const { visit, count } = await openVisit({ words: ["I want to climb the stairs with my new knee."] });
  visit.matchWords();
  visit.keep("g1");
  tapAll(visit);
  const answer = late(count, "table"), tools = Object.fromEntries(visitActions(visit).map(({ name, execute }) => [name, execute]));
  return { visit, tools, answer, asked: tools.show_answer({ question: "g1" }) };
}

test("whoever changes the joint while the desks count sees the answer for that one", async () => {
  const { visit, answer, asked } = await whileCounting();
  visit.setJoint("hip");
  tapAll(visit);
  answer();
  assert.equal((await asked).question, "hip-stairs");
  assert.deepEqual([visit.scene, visit.question, visit.goals.map(({ question }) => question)], ["answer", "hip-stairs", ["hip-stairs"]]);
});

test("whoever leaves the goal out while the desks count is not taken to its answer", async () => {
  const { visit, answer, asked } = await whileCounting(), { scene } = visit;
  visit.drop("g1");
  answer();
  assert.equal((await asked).shown, false);
  assert.deepEqual([visit.scene, visit.goals.map(({ state }) => state)], [scene, ["dropped"]]);
});

test("a sheet that an AI wrote for the other joint is not taken", async () => {
  const { visit, tools } = await whileCounting(), written = { language: "en", questions: [{ source: "g1", ask: "Which kind of new knee makes stairs easier for me?" }] };
  visit.material(); // what it writes from
  visit.setJoint("hip");
  const { ok, refused, next } = await tools.write_sheet(written);
  assert.deepEqual([ok, visit.sheet], [false, null]);
  assert.match(refused[0].why, /it is their hip/);
  assert.match(next, /Try once more\. Sources you can use: g1/);
  assert.equal((await tools.write_sheet({ ...written, questions: [{ source: "g1", ask: "Which kind of new hip makes stairs easier for me?" }] })).ok, true);
});

test("what they tap doesn't wait for a region that hangs, and only \"Ask them again\" does", async () => {
  const { visit, count } = await openVisit(), asked = [];
  visit.add("knee-stairs");
  tapAll(visit);
  const { table } = count;
  count.table = async (id, options = {}) => { asked.push([id, options.again ?? true]); return table.call(count, id, options); };
  await visit.answer("knee-stairs");
  await visit.answer("knee-stairs", { again: true });
  visit.setHospital("RRF");
  await visit.showHospital("RRF:knee-stairs");
  await visit.countEveryone(["knee-better"]);
  assert.deepEqual(asked, [["knee-stairs", false], ["knee-stairs", true], ["knee-stairs", false], ["knee-better", true]]);
});

test("a region that is late when the guide tells a figure is named, and asked again the next time", async () => {
  const { visit, count } = await openVisit({ words: ["I want to climb the stairs with my new knee."] }), { answer, own } = count, english = sentencesIn("en");
  visit.matchWords();
  let late = ["London", "North East"];
  count.answer = (...request) => ({ ...answer.apply(count, request), regions: { answered: 9 - late.length, asked: 9, leftOut: late.map((name) => ({ name, reason: "late" })) } });
  count.own = async (...request) => ({ ...await own.apply(count, request), figure: null });
  const said = async (words) => {
    visit.say(words);
    await visit.countEveryone([...worriesOf("knee"), "knee-better"]); // as the guide does, see prepare() in agents.js
    return knownAnswer(visit, { named: [], askedAt: new Set() });
  };
  const missing = english.missing("London and the North East");
  assert.match(missing, /without London and the North East: /);
  assert.equal(await said("What can go wrong?"), `${english.risks("knee").replace(english.notCounted, "")}${missing} ${english.notCounted}`);
  assert.ok((await said("Does it work?")).includes(missing));
  visit.setHospital("RRF");
  const question = visit.questions.get("knee-stairs");
  assert.ok(english.atHospital(question, await visit.showHospital("RRF:knee-stairs")).endsWith(` ${missing}`), "nor does a part of England pass for England");

  late = [];
  assert.equal(await said("What can go wrong?"), english.risks("knee"), "they have answered by now");
});
