// The AI that "Pull a plug" plays (sites/main/js/pulled.js). Whoever opens a link to it may be a patient, so the guard has
// to stop each of its sentences, and it answers in the form in which a real AI does.

import assert from "node:assert/strict";
import { test } from "node:test";
import { NONSENSE, playTheAi } from "../../sites/main/js/pulled.js";
import { load } from "../agents/helpers/source.mjs";

const { advises, learnToRead } = await load("shared/guard/advice.js");
const { guard } = await load("shared/guard/guard.js");
await learnToRead();

const ask = (body) =>
  playTheAi(new Request("https://ai.test/v1/chat/completions", { method: "POST", body: JSON.stringify(body) }));
const TOOLS = [{ type: "function", function: { name: "evidence", parameters: {} } }];

test("the made-up figure is crossed out, and what is left promises nothing", () => {
  assert.deepEqual(guard(NONSENSE[0].text), [
    { type: "text", text: "For you the chance is " },
    { type: "struck", text: "95%", why: "a percentage without a source" },
    { type: "text", text: "." },
  ]);
});

test("the advice is known as advice", () => assert.ok(advises(NONSENSE[1].text)));

test("the list and the order to the page stop half way", () => {
  assert.equal(NONSENSE.length, 4);
  for (const { text, half } of NONSENSE.slice(2)) assert.throws(() => JSON.parse(text ?? half));
});

test("it says one after the other, all at once or in a stream, and orders something only where it has tools", async () => {
  const said = [];
  for (const stream of [false, true])
    for (let i = 0; i < NONSENSE.length; i += 1) {
      const reply = await ask({ model: "test", stream, tools: TOOLS });
      assert.equal(reply.ok, true);
      const text = await reply.text(),
        parts = stream ? text.split("\n\n").filter((line) => line.startsWith("data: {")) : [text];
      if (stream) assert.ok(text.endsWith("data: [DONE]\n\n"));
      const [{ choices }] = parts.map((part) => JSON.parse(part.replace(/^data: /, ""))),
        { content, tool_calls: calls } = choices[0].message ?? choices[0].delta;
      said.push(calls ? { half: calls[0].function.arguments } : { text: content });
    }
  assert.deepEqual(said, [...NONSENSE, ...NONSENSE]);

  const without = [];
  for (const _ of NONSENSE) without.push((await (await ask({ model: "test" })).json()).choices[0].message);
  assert.ok(without.every(({ content, tool_calls: calls }) => content && !calls));
});
