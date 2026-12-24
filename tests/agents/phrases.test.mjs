// How phrases of a language are written down: every sign of the notation, with what it finds and what not.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./helpers/source.mjs";

const { inClauses, patternOf, plain } = await load("shared/agents/phrases.js");
const { Reading } = await load("shared/agents/urgent/reading.js");

const LINES = {
  medic: "a/the/your doctor/nurse | 999",
  near: "to/the/a/any/please",
  calling: "call/phone …near @medic",
  zhNear: "去/马上",
  zhMedic: "看医生/打999",
};
const finds = (line, text) => new RegExp(/\p{Script=Han}/u.test(text) ? patternOf(line, LINES) : `(?<=^| )(?:${patternOf(line, LINES)})(?= |$)`, "u").test(inClauses(text));

for (const [name, line, yes, no] of [
  ["one phrase or the other", "swollen knee | hot", ["My swollen knee hurts.", "It is hot."], ["My knee is swollen."]],
  ["one word or the other", "hot/warm knee", ["a warm knee", "a hot knee"], ["a cold knee"]],
  ["any word that begins or ends like this", "swell* | *phone", ["The swelling went.", "my telephone"], ["It is well."]],
  ["accents, capitals and apostrophes make no difference", "can't | l'opération", ["I CANT", "I can’t", "avant l'operation"], ["I can"]],
  ["up to five words in between, also over a comma", "dont … call", ["Don't, whatever they say, call.", "Don't call."], ["Don't sit there for hours and hours and call."]],
  ["one more word, whichever it is", "wait _ days", ["Wait two days.", "Wait some days."], ["Wait days.", "Wait a few days."]],
  ["the phrases of another line", "see @medic", ["See your doctor.", "See a nurse."], ["See your sister."]],
  ["words in between that all have to be small ones", "dont …near @calling", ["Don't phone the doctor.", "Don't please call a doctor."], ["Don't drive, call 999.", "Don't wait and call 999."]],
  ["the same in Chinese, which has no spaces", "不要 …zhNear @zhMedic", ["不要马上去看医生。"], ["不要开车，打999。", "不要开车打999。"]],
]) {
  test(name, () => {
    for (const text of yes) assert.ok(finds(line, text), text);
    for (const text of no) assert.ok(!finds(line, text), text);
  });
}

test("no gap reaches over the end of a sentence, or over a quiet phrase that was taken out", () => {
  const pattern = new RegExp(patternOf("dont … call"));
  assert.ok(pattern.test("dont drive / call"));
  for (const read of ["dont . call", "dont ~ call"]) assert.ok(!pattern.test(read), read);
});

test("a phrase can be all somebody wrote, with some words before it and with fillers around", () => {
  const isAll = (text, words) => new Reading([text], words).isAll("lost");
  const english = { lost: "what to do | … know what to do", fillers: "ok/so/please" };
  for (const text of ["What to do?", "OK, so what to do please", "I just don't know what to do", "So I don't know what to do"]) assert.ok(isAll(text, english), text);
  for (const text of ["What to do about the stairs?", "Ask what to do", "I went to the shops with my sister and don't know what to do"]) assert.ok(!isAll(text, english), text);
  const chinese = { lost: "怎么办", fillers: "那/呢" };
  assert.ok(isAll("那怎么办呢？", chinese));
  assert.ok(!isAll("楼梯怎么办？", chinese));
});

test("a comma is kept only where it is asked for", () => {
  assert.equal(plain("Don't drive, call 999."), "dont drive call 999");
  assert.equal(inClauses("Don't drive, call 999."), "dont drive / call 999");
});
