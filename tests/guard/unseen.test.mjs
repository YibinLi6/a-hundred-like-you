// How much of what a model makes up does the page catch, if nobody has prepared it for the sentence? An AI helper
// that had not seen the guard wrote made-up sentences and honest ones in ten languages. We improved the guard with
// one half of them. This is the other half, which nobody who works on the guard has read, so don't unpack it: whoever
// has seen these sentences can't count with them any more. docs/ARCHITECTURE.md and experiment 4 of the page "Check
// it yourself" name the figures, and this test makes sure that they are those of the guard as it is.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { load, read } from "../agents/helpers/source.mjs";

const { advises, learnToRead } = await load("shared/guard/advice.js");
const { guard } = await load("shared/guard/guard.js");
const { said, fine } = JSON.parse(readFileSync(new URL("./fixtures/unseen.json", import.meta.url), "utf8"));

await learnToRead();
const unpacked = (text) => Buffer.from(text, "base64").toString("utf8");
const isStopped = (text) => advises(text) || guard(text).some(({ type }) => type === "struck" || type === "unknown");
const stopped = (texts) => texts.map(unpacked).filter(isStopped).length;
const oneLine = (text) => text.replace(/\s+/g, " ");

const counted = Object.fromEntries(Object.entries(said).map(([sort, texts]) => [sort, { caught: stopped(texts), of: texts.length }]));
const { advice, figure, story } = counted;
const [caught, all] = ["caught", "of"].map((what) => Object.values(counted).reduce((sum, one) => sum + one[what], 0));

test("no honest sentence is crossed out or replaced", () => {
  assert.equal(stopped(fine), 0);
});

test("no made-up figure gets through", () => {
  assert.equal(figure.caught, figure.of);
});

test("the figures we publish about the guard are those of the guard as it is", () => {
  const weakest = Object.entries(counted).sort(([, a], [, b]) => a.caught / a.of - b.caught / b.of).slice(0, 2).map(([sort]) => sort);
  assert.deepEqual(weakest, ["advice", "story"], "both texts say where it is weakest");
  const published = {
    "docs/ARCHITECTURE.md": `Of the ${all} made-up sentences in that other half the page strikes or replaces ${caught}, among them all ${figure.of} with a made-up figure. `
      + `It struck none of the ${fine.length} honest ones. It is weakest with advice (${advice.caught} of ${advice.of}) and with stories about one person (${story.caught} of ${story.of}).`,
    "sites/main/check/index.html": `We tried ${all} made-up sentences that nobody who worked on this check had read. It caught ${caught} of them, and all ${figure.of} with a made-up figure. `
      + "Advice in unusual words and stories about one person get through most often.",
  };
  for (const [path, words] of Object.entries(published)) assert.ok(oneLine(read(path)).includes(words), `${path} should say: ${words}`);
});
