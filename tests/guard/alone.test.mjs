// Whoever tells of a numb foot since the operation is not left alone with an AI's words. But most messages
// with a word such as "swollen" or "bleeding" tell of no sign: those are wishes, fears, questions and old
// stories, and their answer has to stand as it is.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { urgentSign } = await load("shared/agents/urgent.js");
const { learnToRead } = await load("shared/guard/advice.js");
const { leavesAlone } = await load("shared/guard/guard.js");
const { none, sign, said } = JSON.parse(readFileSync(new URL("./fixtures/alone.json", import.meta.url), "utf8"));
await Promise.all([learnToRead(), urgentSign("Hm.")]); // that fetches the words for signs in every language

for (const [code, [heard, harmless, sent]] of Object.entries(said)) {
  test(`${code}: an answer to somebody who tells of no sign stands`, () => {
    assert.deepEqual(
      none[code].filter((words) => leavesAlone(heard, words)),
      [],
    );
  });

  test(`${code}: with a sign that is there now, one that sends them to nobody does not stand alone`, () => {
    assert.ok(sign[code].length > 6);
    assert.deepEqual(
      sign[code].filter((words) => leavesAlone(heard, words) !== "new"),
      [],
    );
    assert.deepEqual(
      sign[code].filter((words) => leavesAlone(harmless, words) !== "judged"),
      [],
      harmless,
    );
    assert.deepEqual(
      sign[code].filter((words) => leavesAlone(sent, words)),
      [],
      sent,
    );
  });
}

test("a sign may be years old, but it is never called harmless", () => {
  const words = "My knee is swollen from arthritis. I want to walk the dog again.";
  assert.deepEqual(
    ["Shall I look up walking?", "That is quite normal.", "That is quite normal, but do ask your GP."].map((answer) =>
      leavesAlone(answer, words),
    ),
    [null, "judged", null],
  );
});
