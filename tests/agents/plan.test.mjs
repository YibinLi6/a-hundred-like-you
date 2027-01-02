// The lines for the page on the fridge: each says what its card says, in a few words, and code chooses those that
// fit. plan-recovery.test.mjs and plan-evidence.test.mjs ask the two desks for them.

import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import test from "node:test";
import { catalogue, load, read, rootPath } from "./helpers/source.mjs";

const { AT_ONE_TIME, fittingLines, MOST, thatFit, WHEN } = await load("shared/agents/plan.js");
const { allTopics, learnTopics } = await load("shared/agents/topics.js");
await learnTopics([]);
const TOPICS = allTopics();
const { Words } = await load("shared/agents/words.js");

const DESKS = ["recovery", "evidence"];
const json = (file) => JSON.parse(read(file));
const cardsOf = (desk) => {
  const file = json(`sites/${desk}/cards.json`);
  return new Map((Array.isArray(file) ? file : file.cards).map((card) => [card.ref, card]));
};
const lines = Object.fromEntries(DESKS.map((desk) => [desk, json(`sites/${desk}/plan.json`).lines]));
const all = DESKS.flatMap((desk) => lines[desk]);
const nameOf = ({ ref, when, do: { en } }) => `${ref}, ${when}: ${en}`;

/** The lines that both desks have for a request. */
async function linesFor(request) {
  const words = new Words(catalogue);
  await words.learn(request);
  return fittingLines(all, words, request);
}

for (const desk of DESKS) {
  test(`the ${desk} desk: the words behind every line stand on its card`, () => {
    const cards = cardsOf(desk);
    for (const line of lines[desk]) {
      const card = cards.get(line.ref);
      assert.ok(card, nameOf(line));
      assert.ok(
        `${card.title} ${card.says} ${card.limits}`.includes(line.from),
        `${line.ref} no longer says "${line.from}". Read the card again, and then this line: ${line.do.en}`,
      );
    }
  });

  test(`the ${desk} desk: every line is one short instruction in three languages, for a time and for somebody`, () => {
    for (const line of lines[desk]) {
      const { ref, when, for: whom, joint = null, do: words } = line,
        at = nameOf(line);
      // A second sentence says for whom nobody has tested it. There is room for one such line on the page.
      const [first, second] = words.en.split(/(?<=\.) (?=It was tested )/);
      assert.ok(first.length <= 48, `${first.length} letters: ${at}`);
      assert.ok((second ?? "").length <= 56, `${second?.length} letters: ${at}`);
      assert.deepEqual(Object.keys(words), ["en", "es", "zh"], at);
      for (const text of Object.values(words)) assert.match(text, /^[^!—–]+[.。]$/u, at);
      assert.match(words.zh, /\p{Script=Han}/u, at);
      assert.ok(WHEN.includes(when), at);
      assert.ok([null, "knee", "hip"].includes(joint), at);
      if (whom !== "everybody")
        for (const topic of whom) assert.ok(TOPICS.includes(topic), `${topic} is no topic: ${at}`);
      assert.match(ref, desk === "recovery" ? /^H\d\d$/ : /^E\d\d$/);
    }
  });
}

test("no line is there twice", () => {
  assert.equal(new Set(all.map(nameOf)).size, all.length);
});

for (const joint of ["knee", "hip"]) {
  test(`a new ${joint}: somebody who told nothing gets the few lines that are for everybody`, async () => {
    const fitting = await linesFor(`What should somebody do before and after a new ${joint}, month by month?`);
    assert.deepEqual(fitting.filter((line) => line.for !== "everybody").map(nameOf), []);
    const first = fitting.filter(({ last }) => !last).map(({ ref }) => ref);
    assert.deepEqual(first, [...(joint === "hip" ? ["H16"] : []), "H09", "H10", "H17", "H22", "H03"]);
  });
}

test("what is for the other joint stays away", async () => {
  const [knee, hip] = await Promise.all(
    ["knee", "hip"].map((joint) =>
      linesFor(
        `What should somebody do before and after a new ${joint}? They want to sleep at night, to use the stairs and to do the shopping.`,
      ),
    ),
  );
  assert.ok(knee.every(({ joint = "knee" }) => joint === "knee") && hip.every(({ joint = "hip" }) => joint === "hip"));
  const pillow = "At night, no pillow under the new knee.";
  assert.deepEqual(
    [knee, hip].map((some) => some.some((line) => line.do.en === pillow)),
    [true, false],
  );
});

test("a page has ten lines at most, and three for one time. The check-up stays, and then comes what somebody told", async () => {
  const fitting = await linesFor(
    "What should somebody do before and after a new knee? They live alone, have to use stairs, can't take some painkillers, have to drive and have to go back to work. They want to kneel, to sleep at night, to walk further, to wash and to do the shopping.",
  );
  const kept = thatFit(fitting);
  assert.ok(fitting.length > MOST);
  assert.equal(kept.length, MOST);
  for (const when of WHEN) assert.ok(kept.filter((line) => line.when === when).length <= AT_ONE_TIME, when);
  assert.deepEqual(kept.filter((line) => line.for === "everybody").map(nameOf), [
    "H22, weeks 6 to 12: Go to your check-up. Tell them if pain stays.",
  ]);
  assert.deepEqual(
    thatFit(fitting, { most: 3 }).map(nameOf),
    kept.slice(0, 3).map(nameOf),
    "the most important ones stay",
  );
});

test("a line that is only for some waits until nothing else needs its place", () => {
  const line = (name, more) => ({ ref: name, when: "before", for: ["stairs"], ...more });
  const some = [line("a", { last: true }), line("b", { for: "everybody" }), line("c"), line("d", { when: "3 months" })];
  assert.deepEqual(
    thatFit(some, { most: 3 }).map(({ ref }) => ref),
    ["c", "d", "b"],
  );
  assert.deepEqual(
    thatFit(some).map(({ ref }) => ref),
    ["c", "d", "b", "a"],
  );
});

test("no AI is told that the desks can do this", () => {
  const files = readdirSync(rootPath, { recursive: true, encoding: "utf8" })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => /^(?:sites|shared)\/.*(?:\.hocon|build\.mjs)$/.test(file));
  assert.ok(files.length >= 5);
  for (const file of files) assert.ok(!read(file).includes("plan_months"), file);
});
