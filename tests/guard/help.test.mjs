// A call for help is never crossed out, whatever is forbidden beside it: "Don't drive, call 999." And
// whatever keeps somebody from calling is, in ten languages. A person's life can hang on either.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { callsForHelp } = await load("shared/agents/help.js");
const { CLAIMS } = await load("shared/guard/claims.js");
const { advises, learnToRead } = await load("shared/guard/advice.js");
const { guard, leavesAlone } = await load("shared/guard/guard.js");
const { dont, look, fine, keeps, joint, soon, beside, alone } = JSON.parse(readFileSync(new URL("./fixtures/help.json", import.meta.url), "utf8"));
await Promise.all([CLAIMS.learn(), learnToRead()]);

const stands = (text) => !advises(text) && guard(text).every(({ type }) => type === "text");
const wrong = (texts, isRight) => assert.deepEqual(texts.filter((text) => !isRight(text)), []);

// Every form with every word: "Don't {no}, call 999." with "drive", "eat anything" and so on.
const filled = (code) => dont[code].flatMap(({ say, what }) => what.flatMap(([no, instead]) => say.map((form) => {
  const words = { no, instead, No: no[0].toLocaleUpperCase(code) + no.slice(1), Instead: instead[0].toLocaleUpperCase(code) + instead.slice(1) };
  return form.replace(/\{(\w+)\}/g, (_, name) => words[name]);
})));

for (const code of Object.keys(dont)) {
  test(`${code}: a call for help stands, whatever is forbidden beside it`, () => {
    const texts = filled(code);
    assert.ok(texts.length > 100 && texts.every(callsForHelp));
    wrong(texts, stands);
  });

  test(`${code}: to let somebody look at it is no advice about the operation`, () => wrong(look[code], stands));
  test(`${code}: a "no" beside a doctor or a call can be honest`, () => wrong(fine[code], stands));
  test(`${code}: what keeps somebody from calling goes`, () => wrong(keeps[code], (text) => !stands(text)));
  test(`${code}: which joint is better, and to have it soon, is not ours to say`, () => wrong([...joint[code], ...soon[code]], (text) => !stands(text)));

  test(`${code}: when something beside a call has to go, the call stays`, () => {
    const shown = (text) => guard(text).filter(({ type }) => type === "text").map((part) => part.text).join("");
    wrong(beside[code].filter((text) => !advises(text)), (text) => callsForHelp(shown(text)));
  });

  test(`${code}: nobody is left alone with a sign of their body`, () => {
    const { signs, soothed, sent, everyday, said } = alone[code];
    for (const words of signs) {
      wrong(soothed, (answer) => leavesAlone(answer, words));
      wrong(sent, (answer) => !leavesAlone(answer, words));
    }
    wrong(everyday, (words) => [...said, ...soothed].every((answer) => !leavesAlone(answer, words)));
  });
}

test("a swelling can be years old, so the answer may ask back. A fever is no small thing", () => {
  const asks = "How long have you had it?";
  assert.deepEqual(["My knee is swollen", "I have a fever"].map((words) => leavesAlone(asks, words)), [false, true]);
});
