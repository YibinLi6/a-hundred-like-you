// An AI that calls a tool which the page doesn't have, or that says nothing at all. It is asked once more, without any
// tools, so that the visitor gets words.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load, read } from "./helpers/source.mjs";
import { close, model, openPage } from "./helpers/web.mjs";

const { withoutMissing } = await load("shared/agents/step-tools.js");
after(close);

const SAYS = "Nobody here can tell you that. Your surgeon can.";
const FOR_OTHERS = "website_count_people_like";

/** What the AI does with a message whose first call names a tool like this, and what it was sent. */
async function askWith(words, first, options) {
  const page = await openPage(options);
  model.when(words, ({ tools }) => (tools.length ? first : { text: SAYS }));
  return { turn: await page.said(words), asked: model.askedAbout(words) };
}

const ELSEWHERE = {
  "the tool for other websites": [FOR_OTHERS, {}],
  "the same with a request": [FOR_OTHERS, { request: "Is this knee operation a con?" }],
  "a tool that nobody has": ["web_search", { query: "knee operation" }],
  "an agent that only the page asks": ["listener", { request: "Is it a con?" }],
};
for (const [name, [tool, input]] of Object.entries(ELSEWHERE)) {
  test(`${name}: the visitor gets an answer all the same`, async () => {
    const words = `Another website telling me what some computer thinks. Is this ${name} a con or what?`;
    const { turn, asked } = await askWith(words, { tool, input });
    assert.deepEqual([turn.ok, turn.error, turn.text], [true, undefined, SAYS]);
    assert.equal(asked.length, 2);
    assert.ok(asked[0].tools.length > 0 && !asked[0].tools.includes(tool));
    assert.deepEqual(asked[1].tools, []);
    assert.equal(asked[1].words, asked[0].words, "nothing was looked up, so nothing says so");
  });
}

test("an AI that says nothing gets its second try without tools, too", async () => {
  const { turn, asked } = await askWith("What will the weather be like on the day?", { text: "" }, { own: true }); // for our free one the relay says so
  assert.deepEqual([turn.ok, turn.text], [true, SAYS]);
  assert.deepEqual(
    asked.map(({ tools }) => tools.length > 0),
    [true, false],
  );
});

test("a tool that is there is used as before, also next to one that isn't", async () => {
  const words = "What about people who are a bit like my neighbour Edna?";
  const page = await openPage();
  await page.said("I want to kneel in my garden again. It's my knee.");
  model.when(words, ({ last }) =>
    last.role === "tool"
      ? null
      : {
          calls: [
            { tool: FOR_OTHERS, input: {} },
            { tool: "website_show_answer", input: { question: "knee-kneel" } },
          ],
        },
  );
  await page.said(words);
  assert.equal(model.askedAbout(words).length, 1);
  assert.equal(page.visit.scene, "about");
});

test("our page doesn't tell its guide of the tool for other websites, and whoever has it reads of it", async () => {
  const words = "Another computer that thinks it knows my leg.";
  await askWith(words, { text: SAYS });
  const [{ messages }] = model.askedAbout(words);
  assert.ok(!messages[0].content.includes(FOR_OTHERS), "it can't be called here");
  assert.match(
    messages[0].content,
    /- They want questions for the appointment: sheet_writer\.\n- They ask about a card/,
  );
  const file = read("sites/main/agents/hundred.hocon"),
    tool = { function: { name: FOR_OTHERS } };
  assert.equal(withoutMissing(file, [tool]), file);
  assert.equal(file.split("\n").length - withoutMissing(file, []).split("\n").length, 1);
});
