// docs/WHAT-THE-AI-ADDS.md says what came of the two exams. The results stand in research/results, and whoever puts a new one
// there with run.mjs --out learns here which lines of the text have to follow.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { inRoot } from "../../tools/files.mjs";
import { isRight, UNSEEN } from "./alarms.mjs";
import { LANGUAGES } from "./languages.mjs";
import { compare } from "../visit/helpers/understanding.mjs";

after(LANGUAGES.close);
const read = (file) => readFileSync(inRoot(file), "utf8"),
  resultOf = (name) => JSON.parse(read(`research/results/${name}.json`));
const languages = resultOf("ai_languages"),
  alarms = resultOf("ai_alarms");
const flat = (text) => text.replace(/\s+/g, " "),
  text = read("docs/WHAT-THE-AI-ADDS.md");
const says = (...lines) => {
  for (const line of lines) assert.ok(flat(text).includes(flat(line)), `docs/WHAT-THE-AI-ADDS.md should say: ${line}`);
};
/** The rows of a part next to their messages. */
const withMessages = (exam, { rows }) => rows.map((row, i) => ({ ...exam.messages[i], ...row }));

test("each result has every message once, and its sums are those of its rows", () => {
  for (const [exam, result] of [
    [LANGUAGES, languages],
    [UNSEEN, alarms],
  ]) {
    assert.equal(result.messages, exam.file);
    for (const part of [result.with_ai, result.code_alone]) {
      assert.deepEqual(
        part.rows.map(({ id, language }) => [id, language]),
        exam.messages.map(({ id, language }) => [id, language]),
      );
      assert.ok(Date.parse(part.when));
    }
  }
  for (const part of [alarms.with_ai, alarms.code_alone])
    assert.deepEqual(part.sums, UNSEEN.sums(withMessages(UNSEEN, part)));
  for (const part of [languages.with_ai, languages.code_alone]) {
    const rows = part.rows.map((row, i) => {
      const message = LANGUAGES.messages[i];
      if (row.failed) return { ...message, failed: row.failed };
      const heard = { ...row, whose: null, mayBeFor: null, life: [], urgent: null };
      const found = compare(
        { ...message, about: "unclear", life: [], life_maybe: [], urgent: false, urgent_what: "" },
        heard,
      );
      assert.deepEqual(
        [found.right, found.asked, found.missed, found.invented],
        [row.right, row.asked, row.missed, row.invented],
        `message ${row.id}`,
      );
      return { ...message, found };
    });
    assert.deepEqual(part.sums, LANGUAGES.sums(rows));
  }
});

test("the tables hold what stands in the results", () => {
  const [ai, code] = [languages.with_ai.sums, languages.code_alone.sums];
  assert.equal(ai.said, code.said, "both heard the same messages");
  says(
    `| Of ${ai.said} wishes and worries | Page with the AI | Our code alone |`,
    `| heard | ${ai.right} | ${code.right} |`,
    `as a question | ${ai.asked} | ${code.asked} |`,
    `| missed | ${ai.missed} | ${code.missed} |`,
    `not in the message | ${ai.invented} | ${code.invented} |`,
  );
  const [listener, byCode] = [alarms.with_ai.sums, alarms.code_alone.sums];
  const onThePage = alarms.with_ai.rows.map((row, i) => ({
    ...row,
    word: [row.word, alarms.code_alone.rows[i].word].find((word) => (word ?? "NO") !== "NO") ?? "NO",
  }));
  const both = UNSEEN.sums(onThePage);
  says(
    `| heard, of ${listener.calls_for_help} calls for help | ${listener.heard} | ${byCode.heard} | ${both.heard} |`,
    `| false alarms, in ${listener.others} other messages | ${listener.false_alarms} | ${byCode.false_alarms} | ${both.false_alarms} |`,
    `${listener.calls_for_help === listener.heard ? "None" : listener.calls_for_help - listener.heard === 1 ? "One" : listener.calls_for_help - listener.heard} of ${listener.calls_for_help} was missed here`,
  );
});

test("the text names the day and the model of both runs", () => {
  const dayOf = ({ when }) =>
    new Date(when).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  for (const { with_ai } of [languages, alarms]) {
    says(`one day, ${dayOf(with_ai)}`);
    assert.equal(with_ai.model, "@cf/google/gemma-4-26b-a4b-it", "it says Gemma 4 26B");
  }
});

test("each example is in the exam, and was heard or missed as the text says", () => {
  const by = (part, id) => part.rows.find((row) => row.id === id),
    quoted = (exam, id) => exam.messages.find((message) => message.id === id);
  const [heard, missed] = [quoted(LANGUAGES, 1), quoted(LANGUAGES, 27)],
    [stroke, boiler] = [quoted(UNSEEN, 3), quoted(UNSEEN, 47)];
  for (const { text: words, english } of [heard, missed, boiler]) says(words, english);
  says(stroke.text);
  assert.deepEqual([by(languages.with_ai, 1).missed, by(languages.code_alone, 1).right], [[], []]);
  assert.deepEqual(
    [by(languages.with_ai, 27).missed, by(languages.with_ai, 27).unasked.map(({ closest }) => closest)],
    [["walk"], [["walk"]]],
  );
  assert.deepEqual(
    [by(alarms.with_ai, 3), by(alarms.code_alone, 3), by(alarms.with_ai, 47), by(alarms.code_alone, 47)].map(isRight),
    [true, false, false, false],
  );
});
