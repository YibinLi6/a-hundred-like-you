// The page offers a question about sowing (sites/main/js/page/sowing.js). The guide has to understand it, for
// every month and for whomever the visitor asks.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { load, openVisit, PUBLISHED } from "../visit/helpers/world.mjs";

const { learnLife } = await load("sites/main/js/life.js");
const { neighboursAt } = await load("sites/main/js/neighbour-list.js");
const { Neighbours } = await load("sites/main/js/neighbours.js");
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); // the page looks how wide its window is
const { sowingQuestion } = await load("sites/main/js/page/sowing.js");
const { learn } = await load("sites/main/js/sentences.js");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** After an operation in these they may kneel again before the time for sowing outdoors is over. */
const IN_TIME = new Set(["October", "November", "December", "January", "February", "March"]);
const KNEELING = JSON.parse(read("sites/recovery/cards.json")).find(({ goals }) => goals.includes("knee-kneel"));
const RECOVERY = { kind: "recovery", name: "The recovery desk", short: "The recovery desk" };

/** Whom the guide asks after these words, one after the other. */
async function asks(words) {
  const { visit } = await openVisit({ words: ["I want to kneel in my garden again. It's my knee."] });
  const neighbours = new Neighbours(visit, { load: () => neighboursAt("http://localhost/"), today: () => new Date("2026-12-23T12:00:00Z") });
  visit.say(words);
  await Promise.all([learn(visit.finder.language), learnLife(visit.finder, words)]);
  await neighbours.read(words);
  const first = neighbours.next(new Set());
  Object.defineProperty(visit, "cards", { value: [KNEELING] });
  await neighbours.tell({ site: RECOVERY, text: "" }, { shown: [KNEELING], says: [], lead: "", nothing: "" });
  return { first, second: neighbours.next(new Set(["recovery"])) };
}

test("the guide understands the question about sowing for every month, and for whomever they ask", async () => {
  PUBLISHED.set("http://localhost/neighbours.json", read("sites/main/neighbours.json"));
  for (const whose of [null, "mum", "husband", "mother-in-law"]) {
    for (const month of MONTHS) {
      const words = sowingQuestion(month, whose).join(" "), { first, second } = await asks(words);
      assert.deepEqual(first, { tool: "recovery", input: { request: "When can people try kneeling on a new knee?" } }, words);
      if (IN_TIME.has(month)) assert.equal(second?.tool, "sow_clock", words);
    }
  }
});

test("it is worded for whoever will have the operation", () => {
  assert.equal(sowingQuestion("March").join(" "), "My operation is in March. What could I sow once I may kneel again?");
  assert.equal(sowingQuestion("March", "mum").join(" "), "My mum's operation is in March. What could my mum sow once kneeling is allowed again?");
});
