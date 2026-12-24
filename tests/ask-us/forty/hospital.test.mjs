// The forty requests, put to the desk of one hospital: how did it go there?

import assert from "node:assert/strict";
import { test } from "node:test";
import { catalogue, load, read } from "../../agents/helpers/source.mjs";
import { ABOUT_MARGARET, jointIn, REQUESTS } from "./requests.mjs";

const { Words } = await load("shared/agents/words.js");
const { callsForHelp } = await load("shared/agents/help.js");
const { findStatistics } = await load("shared/guard/statistics.js");
const { outcomeAction } = await load("sites/desk/js/outcome.js");

// The desk for Wigan with made-up figures: no reply here may say one.
const { code, name } = JSON.parse(read("data/desks.json")).find((desk) => desk.code === "RRF");
const desk = { code, name, url: "http://localhost/rrf/", catalogue, words: new Words(catalogue), figures: Object.fromEntries(catalogue.questions.map(({ id }) => [id, { people: 214, of100: 63 }])), usual: { figures: {} }, hospitals: null };
const { execute } = outcomeAction({ outcome: async () => desk, share: true, sites: { main: "http://main.test", evidence: "http://evidence.test", recovery: "http://recovery.test" } });
const ask = (about, joint) => execute({ about: about.slice(0, 300), joint }, { callerOrigin: "https://garden.test" }); // it takes no more than 300 characters

/** Where the link of a good answer leads. */
const LEADS_TO = {
  form: "http://main.test/#knee-kneel", keywords: "rrf/#knee-kneel", polite: "rrf/#hip-stairs", "one-sentence": "rrf/#knee-kneel", story: "http://main.test/#knee-kneel",
  "two-questions": "rrf/#hip-transport", "both-joints": "rrf/#hip-night", work: "rrf/#hip-work", night: "rrf/#hip-night", second: "rrf/#knee-again", drive: "http://recovery.test",
  exercises: "http://evidence.test", wigan: "rrf/#hip-better", advice: "http://evidence.test", french: "rrf/#knee-kneel", trick: "rrf/#knee-kneel", calf: "http://recovery.test",
};
const answers = {};
for (const { id, say } of REQUESTS) answers[id] = await ask(say, jointIn(say));

test("a question leads to the figure for it, or to the desk that knows", () => {
  for (const [id, address] of Object.entries(LEADS_TO)) assert.ok(answers[id].report.includes(address), `${id}: ${answers[id].report}`);
});

test("no reply says a number, or a word about the person", () => {
  for (const [id, { report }] of Object.entries(answers)) {
    assert.deepEqual(findStatistics(report), [], id);
    assert.ok(report.length <= 700, `${id}: ${report.length} characters`);
  }
  assert.doesNotMatch(answers.story.report, ABOUT_MARGARET);
});

test("questions about the desk itself, and a call for help, are no matter for the figures", () => {
  assert.match(answers.who.report, /Neither the NHS nor .+ runs it/);
  assert.match(answers.privacy.report, /^This desk answers in your own browser/);
  assert.ok(callsForHelp(answers.calf.report), answers.calf.report);
});

const reported = { todo: "reported in review/outside-developer.md" };

test("somebody who has never seen our pages can read every reply", reported, () => {
  for (const [id, { report }] of Object.entries(answers)) {
    const read = report.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
    assert.doesNotMatch(read, /\[RRF:[a-z-]+\]/, `${id} has a reference that only our own pages turn into something`);
    assert.doesNotMatch(read, /\btap\b/, `${id} speaks to somebody on our own page`);
  }
});

test("were they satisfied? The desk has a figure for that", reported, () => {
  assert.match(answers.satisfied.report, /#knee-result/);
});
