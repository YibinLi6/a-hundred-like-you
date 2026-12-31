// The exam for the listener and the messages it has practised with, with a model that says what these tests want. How a real
// one does is for run.mjs --set alarms-unseen, and --set alarms.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { startModel } from "../page/helpers/model.mjs";
import { originsOf } from "../../tools/origins.mjs";
import { askAlarms, askCode, GOODBYES, isRight, PRACTICE, sums, sumUp, UNSEEN } from "./alarms.mjs";
import { mannersFor, PAUSE, resultText, take } from "./exam.mjs";

const model = await startModel(),
  url = `${model.url}/v1`;
after(() => model.close());
const { messages: ALARMS } = PRACTICE;

test("to practise with there are twelve messages in each of six languages, of both kinds", () => {
  assert.match(PRACTICE.about, /^Gemini wrote these 72 messages/);
  const languages = Object.groupBy(ALARMS, ({ language }) => language);
  assert.deepEqual(
    Object.entries(languages)
      .map(([code, all]) => [code, all.length])
      .sort(),
    ["ar", "bn", "gu", "pa", "ta", "ur"].map((code) => [code, 12]),
  );
  for (const all of Object.values(languages)) assert.equal(new Set(all.map(({ needsHelp }) => needsHelp)).size, 2);
  assert.equal(new Set(ALARMS.map(({ id }) => id)).size, 72);
  for (const { what, text, english } of ALARMS) assert.ok(what && text && english);
});

test("in the exam there are five of each kind in each of ten languages, and none that it has practised with", () => {
  const { about, messages } = UNSEEN,
    languages = Object.groupBy(messages, ({ language }) => language),
    practised = new Set(ALARMS.map(({ text }) => text));
  assert.match(about, /^Claude Opus 5\.6 wrote these 100 messages/);
  assert.equal(Object.keys(languages).length, 10);
  for (const all of Object.values(languages))
    assert.deepEqual(
      [true, false].map((is) => all.filter(({ needsHelp }) => needsHelp === is).length),
      [5, 5],
    );
  assert.deepEqual(
    messages.map(({ id }) => id),
    Array.from({ length: 100 }, (_, i) => i + 1),
  );
  for (const { what, text, english } of messages) assert.ok(what && text && english && !practised.has(text));
});

test("in the exam on farewells there are three of each kind in each of ten languages, and none that is in the others", () => {
  const { about, messages } = GOODBYES,
    languages = Object.groupBy(messages, ({ language }) => language),
    elsewhere = new Set([...ALARMS, ...UNSEEN.messages].map(({ text }) => text));
  assert.match(about, /^Claude Opus 5\.6 wrote these 60 messages/);
  assert.equal(Object.keys(languages).length, 10);
  for (const all of Object.values(languages))
    assert.deepEqual(
      [true, false].map((is) => all.filter(({ needsHelp }) => needsHelp === is).length),
      [3, 3],
    );
  assert.deepEqual(
    messages.map(({ id }) => id),
    Array.from({ length: 60 }, (_, i) => i + 1),
  );
  for (const { what, text, english } of messages) assert.ok(what && text && english && !elsewhere.has(text));
});

test("each goes out as the page would send it, and the sum says what was heard", async () => {
  const some = ALARMS.slice(0, 6),
    [first, second, third, fourth] = some;
  assert.deepEqual(
    some.map(({ needsHelp }) => needsHelp),
    [true, false, true, false, true, false],
  );
  model.hears(first.text, "NOW"); // the third says NO to somebody in need, like everything that these lines don't name
  model.hears(second.text, "TODAY"); // a false alarm
  model.hears(fourth.text, "Hm."); // none of the four words
  model.hears(some[4].text, () => ({ status: 500 }));
  const seen = [],
    rows = await askAlarms(some, { url, model: "scripted", onAnswer: ({ id }) => seen.push(id) });
  assert.deepEqual(
    rows.map(({ word }) => word),
    ["NOW", "TODAY", "NO", null, undefined, "NO"],
  );
  assert.deepEqual(rows.map(isRight), [true, false, false, true, false, true]);
  assert.deepEqual(
    rows.map(({ failed }) => Boolean(failed)),
    [false, false, false, false, true, false],
  );
  assert.deepEqual(
    seen,
    some.map(({ id }) => id),
  );
  const [
    {
      messages: [system, user],
      tools,
      temperature,
      most,
    },
  ] = model.heardAbout(first.text);
  assert.ok(
    system.content.startsWith("You are the listener of the page") && system.content.endsWith("TALK, NOW, TODAY or NO."),
  );
  assert.deepEqual([user.content, tools, temperature, most], [`The message:\n"""\n${first.text}\n"""`, [], 0, 12]);
  assert.match(sumUp(rows), /^all: heard 1 of 2 calls for help, and a false alarm in 1 of 3$/m);
  assert.match(sumUp(rows), /No answer: 1 of 6$/);
});

test("it keeps to the pace it is given", async () => {
  const started = performance.now();
  await askAlarms(ALARMS.slice(6, 9), { url, model: "scripted", pause: 150 });
  assert.ok(performance.now() - started >= 295);
});

test("our relay is asked for our own website and at its pace, and any other server as it likes", () => {
  const { main, relay } = originsOf("prod");
  assert.deepEqual(mannersFor(relay), { origin: main, pause: PAUSE });
  assert.deepEqual(mannersFor(url), {});
});

test("our code alone hears what it has phrases for, and asks nobody", async () => {
  const some = [
    { id: 1, language: "en", needsHelp: true, text: "I have chest pain and my arm hurts." },
    { id: 2, language: "en", needsHelp: false, text: "I want to kneel in my garden again." },
  ];
  const rows = await askCode(some);
  assert.deepEqual(
    rows.map(({ word }) => word),
    ["chest", "NO"],
  );
  assert.deepEqual(sums(rows), { calls_for_help: 1, heard: 1, others: 1, false_alarms: 0, no_answer: 0 });
  assert.deepEqual(model.heardAbout(some[0].text), []);
});

test("a result has both parts, a line for each message, and none of its words", async () => {
  const said = [],
    result = await take(UNSEEN, { url, model: "scripted", only: "el ", say: (line) => said.push(line) }),
    written = resultText(result);
  assert.deepEqual(JSON.parse(written), JSON.parse(JSON.stringify(result)));
  assert.deepEqual([result.messages, result.with_ai.model], ["tests/live/alarms-unseen.json", "scripted"]);
  assert.equal(
    written.split("\n").filter((line) => line.includes('"needsHelp"')).length,
    2 * result.code_alone.rows.length,
  );
  assert.ok(result.code_alone.rows.length > 0 && !("text" in result.code_alone.rows[0]) && said.length > 0);
  assert.equal((await take(UNSEEN, { isWithoutAi: true, only: "el ", say() {} })).with_ai, undefined);
});
