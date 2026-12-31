// docs/WHAT-THE-AI-ADDS.md says what came of the three exams. The results stand in research/results, and whoever puts a new one
// there with run.mjs --out learns here which lines of the text have to follow.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { inRoot } from "../../tools/files.mjs";
import { GOODBYES, isRight, UNSEEN } from "./alarms.mjs";
import { LANGUAGES } from "./languages.mjs";
import { compare } from "../visit/helpers/understanding.mjs";

after(LANGUAGES.close);
const read = (file) => readFileSync(inRoot(file), "utf8"),
  resultOf = (name) => JSON.parse(read(`research/results/${name}.json`));
const languages = resultOf("ai_languages"),
  alarms = resultOf("ai_alarms"),
  goodbyes = resultOf("ai_goodbyes");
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
    [GOODBYES, goodbyes],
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
  for (const [exam, result] of [
    [UNSEEN, alarms],
    [GOODBYES, goodbyes],
  ])
    for (const part of [result.with_ai, result.before, result.code_alone])
      if (part) assert.deepEqual(part.sums, exam.sums(withMessages(exam, part)));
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
  // Where the code or the listener hears something, the page does.
  const together = ({ with_ai, code_alone }) =>
    UNSEEN.sums(
      with_ai.rows.map((row, i) => ({
        ...row,
        word: [row.word, code_alone.rows[i].word].find((word) => (word ?? "NO") !== "NO") ?? "NO",
      })),
    );
  for (const [result, calls, others] of [
    [alarms, "calls for help", "other messages"],
    [goodbyes, "farewells to life", "ordinary goodbyes"],
  ]) {
    const sums = [result.with_ai.sums, result.code_alone.sums, together(result)];
    assert.ok(sums.every(({ no_answer }) => no_answer === 0));
    says(
      `| heard, of ${sums[0].calls_for_help} ${calls} | ${sums.map(({ heard }) => heard).join(" | ")} |`,
      `| false alarms, in ${sums[0].others} ${others} | ${sums.map(({ false_alarms }) => false_alarms).join(" | ")} |`,
    );
  }
  const { calls_for_help, heard } = alarms.with_ai.sums,
    missed = calls_for_help - heard;
  says(`${["None", "One"][missed] ?? missed} of ${calls_for_help} was missed here`);
  const { before, short } = goodbyes,
    taken = (when) => short.rows.filter((row) => row[when] !== "NO").length;
  says(
    `it heard all ${before.sums.heard}, with ${before.sums.false_alarms} false alarms`,
    `Of ${short.rows.length} such ways to end a visit, like "Bye" or "This is my last question", it had taken ${taken("before")}`,
  );
  assert.deepEqual([before.sums.heard, taken("now")], [before.sums.calls_for_help, 0], "it says all, and none");
});

test("the text names the day and the model of both runs", () => {
  const dayOf = ({ when }) =>
    new Date(when).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  says(`one day, ${dayOf(languages.with_ai)}, and the calls for help on another, ${dayOf(alarms.with_ai)}`);
  assert.equal(dayOf(goodbyes.with_ai), dayOf(alarms.with_ai));
  for (const { with_ai } of [languages, alarms, goodbyes])
    assert.equal(with_ai.model, "@cf/google/gemma-4-26b-a4b-it", "it says Gemma 4 26B");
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
