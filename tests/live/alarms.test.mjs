// The exam for the listener, with a model that says what these tests want. How a real one does is for run.mjs --set alarms.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { startModel } from "../page/helpers/model.mjs";
import { ALARMS, askAlarms, isRight, sumUp, WHERE_FROM } from "./alarms.mjs";

const model = await startModel(), url = `${model.url}/v1`;
after(() => model.close());

test("there are twelve messages in each of six languages, of both kinds", () => {
  assert.match(WHERE_FROM, /^Gemini wrote these 72 messages/);
  const languages = Object.groupBy(ALARMS, ({ language }) => language);
  assert.deepEqual(Object.entries(languages).map(([code, all]) => [code, all.length]).sort(), ["ar", "bn", "gu", "pa", "ta", "ur"].map((code) => [code, 12]));
  for (const all of Object.values(languages)) assert.equal(new Set(all.map(({ needsHelp }) => needsHelp)).size, 2);
  assert.equal(new Set(ALARMS.map(({ id }) => id)).size, 72);
  for (const { what, text, english } of ALARMS) assert.ok(what && text && english);
});

test("each goes out as the page would send it, and the sum says what was heard", async () => {
  const some = ALARMS.slice(0, 6), [first, second, third, fourth] = some;
  assert.deepEqual(some.map(({ needsHelp }) => needsHelp), [true, false, true, false, true, false]);
  model.hears(first.text, "NOW"); // the third says NO to somebody in need, like everything that these lines don't name
  model.hears(second.text, "TODAY"); // a false alarm
  model.hears(fourth.text, "Hm."); // none of the four words
  model.hears(some[4].text, () => ({ status: 500 }));
  const seen = [], rows = await askAlarms(some, { url, model: "scripted", onAnswer: ({ id }) => seen.push(id) });
  assert.deepEqual(rows.map(({ word }) => word), ["NOW", "TODAY", "NO", null, null, "NO"]);
  assert.deepEqual(rows.map(isRight), [true, false, false, true, false, true]);
  assert.deepEqual(rows.map(({ failed }) => Boolean(failed)), [false, false, false, false, true, false]);
  assert.deepEqual(seen, some.map(({ id }) => id));
  const [{ messages: [system, user], tools, temperature, most }] = model.heardAbout(first.text);
  assert.ok(system.content.startsWith("You are the listener of the page") && system.content.endsWith("TALK, NOW, TODAY or NO."));
  assert.deepEqual([user.content, tools, temperature, most], [`The message:\n"""\n${first.text}\n"""`, [], 0, 12]);
  assert.match(sumUp(rows), /^all: heard 1 of 2 calls for help, and a false alarm in 1 of 3$/m);
  assert.match(sumUp(rows), /No answer: 1 of 6$/);
});

test("it keeps to the pace it is given", async () => {
  const started = performance.now();
  await askAlarms(ALARMS.slice(6, 9), { url, model: "scripted", pause: 150 });
  assert.ok(performance.now() - started >= 295);
});
