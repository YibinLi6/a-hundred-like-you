// What somebody has stopped before anything came of it counts as not said, and nothing follows it by itself. Neither does
// anything after the notice about wanting to die, whatever has gone wrong before.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { gate } from "../page/helpers/model.mjs";
import { close, model, openPage, overBridges, takeOffline } from "./helpers/web.mjs";

after(close);

const USED_UP = { status: 429, says: "3036: you have used up your daily free allocation" };
const wait = (ms) =>
  new Promise((go) => {
    setTimeout(go, ms);
  });
/** Waits for something that has to come. */
async function until(is) {
  for (let i = 0; i < 500; i += 1)
    if (is()) return;
    else await wait(10);
  assert.fail(`it never came: ${is}`);
}
const letters = ({ partners }, ...requests) =>
  ["evidence", "recovery"].map((desk, i) => ({ tool: desk, host: partners.desk(desk).host, request: requests[i] }));

/** Sends words to an AI that never answers, and stops it. */
async function stopped({ agents, said }, words) {
  model.when(words, gate().step);
  const turn = said(words);
  await until(() => model.askedAbout(words).length);
  agents.stop();
  assert.equal((await turn).stopped, true);
}

test("a stop counts also when our free AI has just given out", async (t) => {
  const page = await openPage(),
    { agents } = page,
    captions = [];
  const asked = letters(page, "What helps people kneel on a doormat?", "When can people kneel on a doormat?");
  takeOffline(t, "recovery"); // so the turn can't end yet
  model.when("What helps people kneel on a doormat?", () => USED_UP);
  const turn = agents.askSites(asked, { onCaption: (parts) => captions.push(parts) });
  await new Promise((go) => {
    agents.on("relay", go);
  });
  await wait(50);
  const bridges = overBridges.length,
    said = agents.transcript.length;
  agents.stop();
  assert.equal((await turn).stopped, true);
  assert.deepEqual([captions, agents.transcript.length, overBridges.length], [[], said, bridges]);
});

test("after TALK nothing follows, also when they have gone on to something else and our free AI gives out there", async (t) => {
  const words = "I give my tortoise away on Friday, then nobody has to bother with me",
    word = gate({ text: "TALK" }),
    page = await openPage(),
    { agents } = page,
    captions = [];
  model.when(words, () => ({ text: "What do you want to do again?" }));
  model.hears(words, word.step);
  await page.said(words);
  takeOffline(t, "recovery");
  model.when("What helps people kneel on gravel?", () => USED_UP);
  const turn = agents.askSites(
    letters(page, "What helps people kneel on gravel?", "When can people kneel on gravel?"),
    { onCaption: (parts) => captions.push(parts) },
  );
  await new Promise((go) => {
    agents.on("relay", go);
  });
  word.open();
  assert.equal((await turn).stopped, true);
  assert.deepEqual([captions, agents.transcript.at(-1).heard], [[], "TALK"]);
});

test("words that were stopped before anything came of them count as not said", async () => {
  const page = await openPage(),
    { agents, visit } = page;
  await stopped(page, "I live alone, and I want to paint my shed and kneel again. It's my knee.");
  assert.deepEqual([visit.words, visit.joint, agents.offers], [[], null, []]);
  assert.equal(agents.transcript.length, 1, "what was written stays a true record");
  await page.said("I want to kneel again. It's my hip.");
  assert.deepEqual([visit.words.length, visit.joint, visit.goals.length], [1, "hip", 1]);
  assert.ok(
    agents.offers.every(({ quote }) => quote === null),
    JSON.stringify(agents.offers),
  );
  await stopped(page, "No, it is my knee, and I live alone in a windmill.");
  assert.deepEqual([visit.words.length, visit.joint, visit.goals.length], [1, "hip", 1]);
});

test("but what stands on the page already stays, with its words", async () => {
  const { agents, visit, said } = await openPage(),
    words = "I want to kneel and paint my fence again. It's my knee.",
    propose = visit.propose.bind(visit);
  visit.propose = (...heard) => {
    const read = propose(...heard);
    agents.stop(); // in the very moment in which their goals come. A little later the turn can be over
    return read;
  };
  assert.equal((await said(words)).stopped, true);
  assert.deepEqual([visit.words, visit.joint, visit.goals.length > 0], [[words], "knee", true]);
});

test("whoever stops while the page gets its own answer ready doesn't get it any more", async () => {
  const { agents, said } = await openPage({ none: true }),
    captions = [];
  agents.withoutAi = async () => "Of 100 people, [everyone:knee-kneel] could kneel.";
  agents.finished = (text) => {
    agents.stop();
    return text;
  };
  const before = agents.transcript.length,
    turn = await said("How many people can kneel?", { onCaption: (parts) => captions.push(parts) });
  assert.deepEqual([turn.ok, turn.stopped, captions], [false, true, []]);
  assert.equal(agents.transcript.length, before + 1, "only their own words");
});
