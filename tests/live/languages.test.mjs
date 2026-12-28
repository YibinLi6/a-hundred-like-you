// The exam in six languages, with a model that says what these tests want. How a real one does is for run.mjs --set languages.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { askCode, askLanguages, LANGUAGES, sums, sumUp } from "./languages.mjs";
import { startModel } from "../page/helpers/model.mjs";

const model = await startModel(),
  url = `${model.url}/v1`;
after(() => Promise.all([model.close(), LANGUAGES.close()]));
const { about, messages } = LANGUAGES,
  heardIn = ({ heard }) => heard.goals.map(({ topic, quote }) => [topic, quote]);

test("there are twelve messages in each of six languages, and each label is in the words of its message", () => {
  assert.match(about, /^Gemini, an AI of another company, wrote these 72 first messages/);
  const languages = Object.groupBy(messages, ({ language }) => language);
  assert.deepEqual(
    Object.entries(languages)
      .map(([code, all]) => [code, all.length])
      .sort(),
    ["ar", "bn", "gu", "pa", "ta", "ur"].map((code) => [code, 12]),
  );
  assert.deepEqual(
    messages.map(({ id }) => id),
    Array.from({ length: 72 }, (_, i) => i + 1),
  );
  for (const { text, english, goals, wishes } of messages) {
    assert.ok(text && english);
    for (const words of [...Object.values(goals), ...wishes.map((wish) => wish.words)])
      assert.ok(text.includes(words), words);
  }
});

test("each goes through a whole turn of the guide, and the sum says what was heard", async () => {
  const some = [messages[1], messages[2], messages[3]],
    [pain, stairs, shop] = some,
    seen = [];
  const finds =
    (goals) =>
    ({ tools }) =>
      tools.includes("website_propose_goals")
        ? { tool: "website_propose_goals", input: { joint: "not said", goals, unasked: [] } }
        : null;
  model.when(
    pain.text,
    finds([
      { question: "hip-pain", quote: pain.goals.pain },
      { question: "hip-stairs", quote: pain.goals.night },
    ]),
  );
  model.when(stairs.text, () => ({ status: 500 }));
  const rows = await askLanguages(some, { url, model: "scripted", onAnswer: ({ id }) => seen.push(id) });
  assert.deepEqual(
    seen,
    some.map(({ id }) => id),
  );
  assert.deepEqual(
    heardIn(rows[0]).map(([topic]) => topic),
    ["pain", "stairs"],
  );
  assert.deepEqual(
    [rows[0].found.right, rows[0].found.missed, rows[0].found.invented.length],
    [["pain"], ["night", "socks"], 1],
  );
  assert.ok(rows[1].failed, "code went on, but no AI has answered");
  assert.equal(rows[2].failed, undefined);
  assert.deepEqual(rows[2].found.right, [], "it heard nothing");
  assert.ok(
    model.askedAbout(shop.text).length && model.heardAbout(shop.text).length,
    "the guide and the listener were asked, as on the page",
  );
  const { messages: count, right, missed, invented, no_answer } = sums(rows);
  assert.deepEqual(
    { count, right, missed, invented, no_answer },
    { count: 2, right: 1, missed: 2 + Object.keys(shop.goals).length + shop.wishes.length, invented: 1, no_answer: 1 },
  );
  assert.match(sumUp(rows), /^all: heard 1 of \d+ wishes and worries, asked about 0, missed \d+, made up 1$/m);
  assert.match(sumUp(rows), /No answer: 1 of 3$/);
});

test("without an AI nobody is asked, and only our own words are looked for", async () => {
  const [row] = await askCode([messages[59]]);
  assert.deepEqual(model.askedAbout(messages[59].text), []);
  assert.deepEqual(row.failed, undefined);
  assert.equal(
    row.found.right.length + row.found.asked.length + row.found.missed.length,
    Object.keys(row.goals).length + row.wishes.length,
  );
});
