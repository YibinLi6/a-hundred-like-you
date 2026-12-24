// Somebody asks a desk, a region or an AI for something, and goes on before it answers. What comes then
// must fit the visit as it is by now, or stay away.

import assert from "node:assert/strict";
import { test } from "node:test";
import { openVisit } from "./helpers/world.mjs";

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
