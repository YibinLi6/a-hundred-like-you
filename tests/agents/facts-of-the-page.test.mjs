// What the guide is told about the page and about itself, for questions that none of our own sentences answers.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load, read } from "./helpers/source.mjs";
import { close, model, openPage } from "./helpers/web.mjs";

const { guard } = await load("shared/guard/guard.js");
const { factsOfThePage } = await load("sites/main/js/page-state.js");
const FACTS = factsOfThePage(),
  OF_THEIRS = factsOfThePage({ isOurAi: false });
after(close);

test("they hold no figure, and what they point to is on the page", () => {
  assert.doesNotMatch(FACTS, /\d/);
  assert.ok(FACTS.length <= 5900, `${FACTS.length} characters`);
  const page = read("sites/main/index.html"),
    foot = page.slice(page.indexOf('<section class="plate floor end"'));
  for (const link of ["https://digital.nhs.uk/", 'data-site="source"', 'href="check/"'])
    assert.ok(foot.includes(link), link);
  assert.ok(foot.includes("independent project for the Open Agentic Web Challenge"));
  for (const [button, file] of [
    ["At your age?", "sites/main/js/page/compare.js"],
    ["Please stop", "shared/ui/guide.js"],
    ["Everything said so far", "shared/ui/guide.js"],
  ]) {
    assert.ok(FACTS.includes(`"${button}"`), button);
    assert.ok(read(file).includes(`t\`${button}\``), button);
  }
  assert.ok(read("sites/main/js/page/take.js").includes("window.print()"));
  assert.ok(read("sites/main/js/page/memory.js").includes("sessionStorage"), "in this tab, and not longer");
});

test("the guide can say each of them as it stands, and our own guard crosses nothing out", () => {
  const facts = [FACTS, OF_THEIRS].flatMap((text) => text.split("\n- ").slice(1));
  assert.ok(facts.length > 20);
  for (const fact of facts)
    assert.deepEqual(
      guard(fact).filter(({ type }) => type !== "text"),
      [],
      fact,
    );
});

test("our free AI and one of their own keep things in different places", () => {
  assert.match(FACTS, /our free AI, which runs at Cloudflare/);
  assert.doesNotMatch(OF_THEIRS, /Cloudflare/);
  assert.match(OF_THEIRS, /AI that you have set up yourself/);
});

test("the guide is told them when it has to find the words itself, and not when a tool is plain", async () => {
  const told = [];
  model.when("", ({ tools, messages }) => {
    const [{ content }] = messages;
    if (!String(content).startsWith("You are the guide")) return null;
    told.push(String(content).includes(FACTS));
    return tools.length ? { text: "I am not sure what you mean." } : null;
  });
  const { visit, said } = await openPage();
  const isToldFor = async (words) => {
    told.length = 0;
    await said(words);
    return [...new Set(told)];
  };
  assert.deepEqual(await isToldFor("Which of those dots is meant to be me?"), [true], "before any goal, too");
  await said("I want to kneel in my garden again. It is my new knee.");
  for (const { id } of visit.goals) visit.keep(id);
  for (const { name, answers } of visit.toAsk()) visit.tap(name, answers[0].value);
  await visit.answer("knee-kneel");
  visit.go("answer", "knee-kneel");
  for (const words of [
    "Which of those dots is meant to be me?",
    "Does your computer keep all that I typed until next year?",
  ])
    assert.deepEqual(await isToldFor(words), [true], words);
  for (const words of ["What helps people kneel after the operation?", "Thank you!"])
    assert.ok(!(await isToldFor(words)).includes(true), words);
});

test("what the AI says of the garden club stays, though our code finds a garden in the question", async () => {
  const answer = "The garden club is a website that we made up.",
    question = "Was the garden club a real exchange or a recording?";
  model.when("", ({ messages }) =>
    String(messages[0].content).startsWith("You are the guide") && JSON.stringify(messages.at(-1)).includes("recording")
      ? { text: answer }
      : null,
  );
  const { visit, said } = await openPage();
  const turn = await said(question);
  assert.deepEqual([turn.text, turn.byWords, visit.goals], [answer, undefined, []]);
});
