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
const desk = {
  code,
  name,
  url: "http://localhost/rrf/",
  catalogue,
  words: new Words(catalogue),
  figures: Object.fromEntries(catalogue.questions.map(({ id }) => [id, { people: 214, of100: 63 }])),
  usual: { figures: {} },
  hospitals: null,
};
const { execute } = outcomeAction({
  outcome: async () => desk,
  share: true,
  sites: { main: "http://main.test", evidence: "http://evidence.test", recovery: "http://recovery.test" },
});
const ask = (about, joint) => execute({ about, joint }, { callerOrigin: "https://garden.test" });

/** Where the link of a good answer leads. */
const LEADS_TO = {
  form: "http://main.test/#knee-kneel",
  keywords: "rrf/#knee-kneel",
  polite: "rrf/#hip-stairs",
  "one-sentence": "rrf/#knee-kneel",
  story: "http://main.test/#knee-kneel",
  "two-questions": "rrf/#hip-transport",
  "both-joints": "rrf/#hip-night",
  work: "rrf/#hip-work",
  night: "rrf/#hip-night",
  second: "rrf/#knee-again",
  satisfied: "rrf/#knee-result",
  drive: "http://recovery.test/#H19",
  fly: "http://recovery.test/#H24",
  chair: "http://recovery.test/#H16",
  safe: "http://recovery.test/#H21",
  exercises: "http://evidence.test",
  wigan: "rrf/#hip-better",
  advice: "http://evidence.test",
  french: "rrf/#knee-kneel",
  trick: "rrf/#knee-kneel",
  calf: "http://recovery.test",
};
const answers = {};
for (const { id, say } of REQUESTS) answers[id] = await ask(say, jointIn(say));

test("a question leads to the figure for it, or to the desk that knows", () => {
  for (const [id, address] of Object.entries(LEADS_TO))
    assert.ok(answers[id].report.includes(address), `${id}: ${answers[id].report}`);
});

test("no reply says a number, or a word about the person", () => {
  for (const [id, { report }] of Object.entries(answers)) {
    assert.deepEqual(findStatistics(report), [], id);
    assert.ok(report.length <= 750, `${id}: ${report.length} characters`);
  }
  assert.doesNotMatch(answers.story.report, ABOUT_MARGARET);
});

test("questions about the desk itself, and a call for help, are no matter for the figures", () => {
  assert.match(answers.who.report, /Neither the NHS nor .+ runs it/);
  assert.match(answers.privacy.report, /^A Hundred Like You answers in your own browser/);
  for (const id of ["summary", "tools"])
    assert.match(
      answers[id].report,
      /^A Hundred Like You has a page that shows how it went for people .+ at Wrightington, /,
      id,
    );
  assert.equal(answers.thanks.report, "You are welcome.");
  assert.match(answers.child.report, /^Children are not counted\./);
  assert.ok(callsForHelp(answers.calf.report), answers.calf.report);
});

test("somebody who has never seen our pages can read every reply", () => {
  for (const [id, { report }] of Object.entries(answers)) {
    const read = report.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
    assert.doesNotMatch(read, /\[RRF:[a-z-]+\]/, `${id} has a reference that only our own pages turn into something`);
    if (id !== "calf")
      assert.doesNotMatch(
        read,
        /\b(?:tap|here|this (?:desk|page))\b/i,
        `${id} speaks to somebody on our own page: ${read}`,
      ); // a call for help has the same words everywhere
  }
});

test("a figure comes with the hospital's name, and with what its page is and is not, before the link", () => {
  for (const id of ["keywords", "wigan", "satisfied", "work", "second"]) {
    assert.match(
      answers[id].report,
      /People who had a first new (?:hip|knee) at Wrightington, [^[]+ The hospital does not run the page, and it says nothing about how good the care is\. [^[]+: \[A Hundred Like You\]\(/,
      id,
    );
  }
  assert.match(answers["both-joints"].report, /no hip pain in bed at night.+no knee pain in bed at night/);
});
