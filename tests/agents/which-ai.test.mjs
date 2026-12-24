// Which AI answers, who pays for it, and what a visit has taken from it so far.

import assert from "node:assert/strict";
import { test } from "node:test";
import { API_KEY_PROVIDERS } from "../../vendor/skills/agentify-website/runtime/ui.js";
import { GEMMA, OUR_CALLS, ask, makeEnv, post } from "../worker/fake.js";
import { load, read } from "./helpers/source.mjs";

const { spentIn } = await load("shared/agents/spent.js");
const { MODELS, sayModel, sayWhichAi, usedIn } = await load("shared/agents/which-ai.js");
const { sentencesOf } = await load("shared/agents/caption.js");

const LANGUAGES = ["en", "de", "es", "fr", "it", "pl", "pt", "ro", "tr", "zh"];
const GROQ = { name: "Groq", local: false }, OLLAMA = { name: "Ollama on this computer", local: true };
const OURS = { model: GEMMA, by: null }, THEIRS = { model: "openai/gpt-oss-120b", by: GROQ };

/** An answer as it stands in the log of the agents. */
const answer = (usage, { ai = OURS, size = 4000, text = "Some people can." } = {}) => ({ kind: "model", ...ai, size, reply: { text, calls: [] }, usage });
const usageOf = (tokensIn, tokensOut) => ({ prompt_tokens: tokensIn, completion_tokens: tokensOut, total_tokens: tokensIn + tokensOut });

/** A visit that was made on 23 December 2026, with what our relay says about each of its calls. */
async function recorded() {
  const log = [];
  for (const [size, tokensIn, tokensOut] of OUR_CALLS) {
    const { env } = makeEnv(() => ({ raw: { choices: [{ message: { content: "Some people can." } }], usage: usageOf(tokensIn, tokensOut) } }));
    const { usage } = await (await post(env, ask("Can people kneel?", { stream: false }))).json();
    log.push(answer(usage, { size }));
  }
  return log;
}

test("what a visit cost is right to the hundredth of a cent", async () => {
  const { answers, tokensIn, tokensOut, measured, dollars } = spentIn(await recorded());
  assert.deepEqual([answers, tokensIn, tokensOut, measured], [8, 8563, 280, true]);
  // By hand, at Cloudflare's prices of December 2026: 8,563 tokens in, at 10 cents for a million, are 0.0856 cents.
  // 280 tokens out, at 30 cents for a million, are 0.0084. Together 0.094.
  assert.equal((dollars * 100).toFixed(4), "0.0940");
  assert.match(sayWhichAi("en", { ai: OURS, log: await recorded() }), /This visit so far: 8 answers, about 8,800 tokens, 0\.094 US cents at Cloudflare's price\.$/);
});

test("an answer that the page has cut off counts like the others", () => {
  const whole = answer({ ...usageOf(1000, 50), cost: 0.0001 }), cutOff = answer(null, { size: 4000, text: "a".repeat(200) });
  const { answers, tokensIn, tokensOut, measured, dollars } = spentIn([whole, cutOff]);
  assert.deepEqual([answers, tokensIn, tokensOut, measured], [2, 2000, 100, false]);
  assert.equal(dollars.toFixed(6), "0.000200");
});

test("only answers of an AI count, and no price is no price", () => {
  const others = [{ kind: "partner", to: "sow.example", size: 60, reply: { text: "In spring." } }, { kind: "model", ...OURS, size: 4000, failed: "It took too long." }];
  assert.deepEqual(spentIn(others), { answers: 0, sent: 0, received: 0, tokensIn: 0, tokensOut: 0, measured: true, dollars: null });
  assert.equal(spentIn([answer(usageOf(1000, 50), { ai: THEIRS })]).dollars, null);
  assert.equal(spentIn([answer({ ...usageOf(1000, 50), cost: 0 }, { ai: THEIRS })]).dollars, 0, "a model that a company gives away");
  assert.equal(sayWhichAi("en", { log: others }), "Nothing here costs you anything, and no AI is on just now.");
});

for (const code of LANGUAGES) {
  test(`${code}: every state is told in this language, with its names and numbers`, async () => {
    const log = await recorded(), theirs = answer(usageOf(1000, 50), { ai: THEIRS });
    const said = {
      ours: sayWhichAi(code, { ai: OURS, log }), left: sayWhichAi(code, { ai: OURS, log, left: 62 }), usedUp: sayWhichAi(code, { ai: OURS, log, left: 0 }),
      unused: sayWhichAi(code, { ai: OURS, log: [] }), theirs: sayWhichAi(code, { ai: THEIRS, log: [...log, theirs] }), closed: sayWhichAi(code, { ai: { model: "gpt-5.5", by: { name: "OpenAI" } }, log }),
      here: sayWhichAi(code, { ai: { model: "qwen3:4b", by: OLLAMA }, log }), none: sayWhichAi(code, { log: [] }), before: sayWhichAi(code, { log }),
    };
    const names = { ours: ["Cloudflare", "Gemma 4 26B", "Google", "8"], left: ["62"], usedUp: [/\d\d:\d\d/], theirs: ["Groq", "gpt-oss-120b", "OpenAI", "1"], closed: ["GPT-5.5", "OpenAI"], here: ["qwen3:4b"], before: ["8"] };
    for (const [state, wanted] of Object.entries(names)) for (const one of wanted) assert.ok(typeof one === "string" ? said[state].includes(one) : one.test(said[state]), `${one} in ${said[state]}`);
    for (const [state, text] of Object.entries(said)) {
      assert.doesNotMatch(text, /[{}]|undefined|null|NaN/, state);
      if (code !== "en") for (const sentence of sentencesOf(text)) assert.ok(!sayWhichAi("en", { ai: OURS, log, left: 62 }).includes(sentence), sentence);
    }
    assert.ok(said.ours.includes(code === "en" || code === "zh" ? "0.094" : "0,094"), said.ours);
    assert.ok(!said.theirs.includes("0,094") && !said.theirs.includes("0.094"), "one AI doesn't pay for another");
    // The guide says no more than three sentences, and what this visit cost is the last one.
    for (const state of ["ours", "unused", "theirs", "here", "none", "before"]) assert.ok(sentencesOf(said[state]).length <= 3, said[state]);
  });
}

test("a language bends its words after a number", () => {
  const saying = (code, n) => sayWhichAi(code, { ai: OURS, log: Array(n).fill(answer(usageOf(1000, 0))) });
  for (const [code, n, words] of [["en", 1, "1 answer,"], ["en", 2, "2 answers,"], ["pl", 1, "1 odpowiedź,"], ["pl", 3, "3 odpowiedzi,"], ["ro", 1, "1 răspuns,"], ["ro", 12, "12 răspunsuri,"], ["ro", 20, "20 de răspunsuri,"], ["fr", 1, "1 réponse,"], ["zh", 1, "1次回答，"]]) {
    assert.ok(saying(code, n).includes(words), `${words} in ${saying(code, n)}`);
  }
});

test("a visit with two AIs tells what each has taken", async () => {
  const log = [...await recorded(), answer(usageOf(1000, 50), { ai: THEIRS }), answer(usageOf(1000, 50), { ai: { model: "gpt-5.5", by: GROQ } })];
  assert.deepEqual(usedIn(log).map(({ model }) => model), [GEMMA, "openai/gpt-oss-120b", "gpt-5.5"]);
  assert.match(sayWhichAi("en", { ai: THEIRS, log }), /This visit so far: 1 answer, about 1,100 tokens\.$/);
  // Two companies have two prices, and one sum of them would be nobody's.
  const paid = answer({ ...usageOf(1000, 50), cost: 0.0003 }, { ai: { model: "gpt-5.5", by: { name: "OpenRouter" } } });
  assert.match(sayWhichAi("en", { log: [paid] }), /1 answer, about 1,100 tokens, 0\.03 US cents at OpenRouter's price\.$/);
  assert.match(sayWhichAi("en", { log: [...await recorded(), paid] }), /9 answers, about 9,900 tokens\.$/);
});

test("the models that we and the companies in the settings begin with have a plain name", () => {
  for (const { name, model } of API_KEY_PROVIDERS) if (model) assert.ok(MODELS[model], `${model} of ${name}`);
  for (const site of ["main/agents/hundred", "evidence/agents/evidence", "recovery/agents/recovery"]) {
    const [, model] = /"llm_config": \{ "model_name": "([^"]+)"/.exec(read(`sites/${site}.hocon`));
    assert.equal(sayModel("en", model), "It is Gemma 4 26B, an open model by Google.", site);
  }
  assert.equal(sayModel("en", "gpt-5.5"), "It is GPT-5.5 by OpenAI.");
  assert.equal(sayModel("en", "some/other-model"), "Its name is some/other-model.");
});
