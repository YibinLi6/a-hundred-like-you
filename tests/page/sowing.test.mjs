// The page offers a question about sowing (sites/main/js/page/sowing.js), and the guide has to understand it, for
// whomever the visitor asks. It is offered for the months in which another website can answer it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { load, openVisit, PUBLISHED } from "../visit/helpers/world.mjs";

const { learnLife } = await load("sites/main/js/life.js");
const { neighboursAt } = await load("sites/main/js/neighbour-list.js");
const { Neighbours } = await load("sites/main/js/neighbours.js");
const { isInTime, sowingQuestion } = await load("sites/main/js/page/sowing-words.js");
const { learn } = await load("sites/main/js/sentences.js");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const KNEELING = JSON.parse(read("sites/recovery/cards.json")).find(({ goals }) => goals.includes("knee-kneel"));
const RECOVERY = { kind: "recovery", name: "The recovery desk", short: "The recovery desk" };

PUBLISHED.set("http://localhost/neighbours.json", read("sites/main/neighbours.json"));
const [CLOCK] = await neighboursAt("http://localhost/");

/** Whom the guide asks after these words, one after the other, and why it goes on to the second. */
async function asks(words) {
  const { visit } = await openVisit({ words: ["I want to kneel in my garden again. It's my knee."] });
  const neighbours = new Neighbours(visit, { load: () => neighboursAt("http://localhost/"), today: () => new Date("2026-12-23T12:00:00Z") });
  visit.say(words);
  await Promise.all([learn(visit.finder.language), learnLife(visit.finder, words)]);
  await neighbours.read(words);
  const first = neighbours.next(new Set());
  Object.defineProperty(visit, "cards", { value: [KNEELING] });
  const { why } = await neighbours.tell({ site: RECOVERY, text: "" }, { shown: [KNEELING], says: [], lead: "", nothing: "" });
  return { first, second: neighbours.next(new Set(["recovery"])), why };
}

test("it is offered for the months that lead to the time around the last spring frost", () => {
  assert.equal(CLOCK.name, "Sow Clock");
  assert.deepEqual(MONTHS.filter((_, i) => isInTime(CLOCK, KNEELING, i + 1)), ["February", "March"]);
});

test("the guide understands it, and asks about the month in which they may kneel again", async () => {
  for (const [planned, then] of [["February", "May"], ["March", "June"]]) {
    for (const whose of [null, "mum", "husband", "mother-in-law"]) {
      const words = sowingQuestion(planned, whose).join(" "), { first, second, why } = await asks(words);
      assert.deepEqual(first, { tool: "recovery", input: { request: "When can people try kneeling on a new knee?" } }, words);
      assert.equal(second?.tool, "sow_clock", words);
      assert.match(second.input.request, new RegExp(` in ${then} in England`));
      assert.equal(why, `After an operation in ${planned}, people can try kneeling in ${then} at the earliest.`);
    }
  }
});

test("it is worded for whoever will have the operation", () => {
  assert.equal(sowingQuestion("March").join(" "), "My operation is in March. What could I sow once I may kneel again?");
  assert.equal(sowingQuestion("March", "mum").join(" "), "My mum's operation is in March. What could my mum sow once kneeling is allowed again?");
});
