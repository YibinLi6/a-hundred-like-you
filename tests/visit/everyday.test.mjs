// Everyday questions and remarks, and where each of them leads before any AI is asked: to a desk that
// has a card on it, to a sentence of the page's own, to the goals, or to the numbers to call. What
// only a surgeon or a doctor can tell never goes to a desk, and what somebody can't do is no question.

import assert from "node:assert/strict";
import { test } from "node:test";
import { read } from "../agents/helpers/source.mjs";
import { catalogue, load, openVisit } from "./helpers/world.mjs";

const { findsGoals, isForADesk, knownAnswer, toolsWanted } = await load("sites/main/js/route.js");
const { requestForDesk } = await load("sites/main/js/requests.js");
const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const { learnAsks } = await load("shared/agents/asks.js");
const { closestCards, findCards } = await load("shared/agents/cards.js");
const { learnTopics } = await load("shared/agents/topics.js");
const { urgentSign } = await load("shared/agents/urgent.js");
const { Words } = await load("shared/agents/words.js");

const EVERYDAY = JSON.parse(read("tests/visit/fixtures/everyday.json"));
const CARDS = Object.fromEntries(["evidence", "recovery"].map((desk) => [desk, JSON.parse(read(`sites/${desk}/cards.json`))]));
await Promise.all([learnAsks(), learnTopics(), ...Object.keys(EVERYDAY).filter((code) => code !== "en").map(learn)]);

function hasCard(desk, request) {
  const words = new Words(catalogue);
  words.hear(request);
  const about = { joint: words.jointIn(request) ?? undefined, about: request };
  return findCards(CARDS[desk], words, about).length > 0 || closestCards(CARDS[desk], words, about).length > 0;
}

// What becomes of a text: one of the names in everyday.json. A remark leads to the goals, or to nothing.
async function leadOf(text, { code, first }) {
  if (await urgentSign(text, code)) return "urgent";
  const { visit } = await openVisit({ words: [first] });
  visit.matchWords();
  for (const { id } of visit.goals) visit.keep(id);
  visit.say(text);
  const known = knownAnswer(visit, { named: [], askedAt: new Set(), whichAi: "It costs you nothing." });
  const { nobodyCounted, notOurs } = sentencesIn(code);
  if (known) return [nobodyCounted, notOurs].includes(known) ? "surgeon" : "page";
  if (!isForADesk(visit)) return findsGoals(visit) ? "wish" : "remark";
  return toolsWanted(visit).some((desk) => desk in CARDS && hasCard(desk, requestForDesk(visit, desk))) ? "desk" : "noCard";
}

for (const [code, { first, ...kinds }] of Object.entries(EVERYDAY)) {
  test(`${code}: everyday questions lead to somebody who can answer them`, async () => {
    const wrong = [];
    for (const [kind, texts] of Object.entries(kinds)) {
      for (const text of texts) {
        const found = await leadOf(text, { code, first });
        if (found !== kind && !(kind === "remark" && found === "wish")) wrong.push(`"${text}" is for ${kind}, and leads to ${found}`);
      }
    }
    assert.deepEqual(wrong, []);
  });
}
