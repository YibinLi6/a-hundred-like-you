// The page offers a question about sowing (sites/main/js/page/sowing.js), and whoever types the same words has to be
// understood by the guide, for whomever they ask. It is offered for the months that Sow Clock's list knows.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { load, openVisit, PUBLISHED } from "../visit/helpers/world.mjs";

const { learnLife } = await load("sites/main/js/life.js");
const { neighboursAt } = await load("sites/main/js/neighbour-list.js");
const { Neighbours } = await load("sites/main/js/neighbours.js");
const { isInTime, sowingQuestion } = await load("sites/main/js/page/sowing-words.js");
const { learn } = await load("sites/main/js/sentences.js");

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const KNEELING = JSON.parse(read("sites/recovery/cards.json")).find(({ goals }) => goals.includes("knee-kneel"));

PUBLISHED.set("http://localhost/neighbours.json", read("sites/main/neighbours.json"));

/** What the guide offers after these words: { month, isAgreed }, and what it says. */
async function offered(words) {
  const { visit } = await openVisit({ words: ["I want to kneel in my garden again. It's my knee."] });
  const neighbours = new Neighbours(visit, {
    load: () => neighboursAt("http://localhost/"),
    cards: async () => [KNEELING],
    today: () => new Date("2026-12-23T12:00:00Z"),
  });
  visit.say(words);
  await Promise.all([learn(visit.finder.language), learnLife(visit.finder, words)]);
  await neighbours.read(words);
  return { offer: neighbours.offer, text: neighbours.says?.text };
}

test("it is offered for the months that lead to the time around the last spring frost", () => {
  assert.deepEqual(
    MONTHS.filter((_, i) => isInTime(KNEELING, i + 1)),
    ["January", "February"],
    "in June the list has nothing any more",
  );
});

test("the guide understands it, and offers the list for the month in which they may kneel again", async () => {
  for (const [planned, then, month] of [
    ["January", "April", 4],
    ["February", "May", 5],
  ]) {
    for (const whose of [null, "mum", "husband", "mother-in-law"]) {
      const words = sowingQuestion(planned, whose).join(" "),
        { offer, text } = await offered(words);
      assert.deepEqual(offer, { month, isAgreed: false }, words);
      assert.ok(
        text.startsWith(
          `After an operation in ${planned}, people can try kneeling in ${then} at the earliest. Sow Clock, another team's website,`,
        ),
        text,
      );
    }
  }
});

test("it is worded for whoever will have the operation", () => {
  assert.equal(sowingQuestion("March").join(" "), "My operation is in March. What could I sow once I may kneel again?");
  assert.equal(
    sowingQuestion("March", "mum").join(" "),
    "My mum's operation is in March. What could my mum sow once kneeling is allowed again?",
  );
});
