// The guide's own words, when somebody should call for help: in whole turns on the main page, with an AI
// that says what these tests need. guard/help.test.mjs has the sentences in ten languages.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { load } from "./helpers/source.mjs";
import { close, model, openPage } from "./helpers/web.mjs";

const { learn, sentencesIn } = await load("sites/main/js/sentences.js");
const OUR_CALL = "I can't tell whether that is harmless. Please call 111, day or night, or 999 if it is an emergency.";

after(close);

/** What the page shows when the AI answers these words so. */
async function answerTo(words, says) {
  model.when(words, () => ({ text: says }));
  const { said } = await openPage(),
    shown = [];
  const turn = await said(words, {
    onCaption: (parts) => shown.push(parts.map(({ text, type }) => (type === "text" ? text : `[${type}]`)).join("")),
  });
  assert.equal(shown.at(-1), turn.text);
  return { ...turn, shown };
}

test("an answer to somebody with a rash stands, and our own call for help comes with it", async () => {
  const says = "Put your feet up. Drink plenty of water.";
  assert.equal((await answerTo("I have a rash on my leg since the operation", says)).text, `${says} ${OUR_CALL}`);
});

test("one that calls it harmless is not shown, not even while it is written", async () => {
  const { shown } = await answerTo(
    "There is a rash on my shin since the operation",
    "That is quite normal. It will pass.",
  );
  assert.deepEqual([...new Set(shown)], [OUR_CALL]);
});

test("one that sends them to somebody who can look at it needs nothing more", async () => {
  const says = "Please ask a nurse to look at your leg today.";
  assert.equal((await answerTo("I got a rash on my left leg after the operation", says)).text, says);
});

test("in Spanish, too", async () => {
  const says = "Descanse y beba mucha agua.";
  const { text } = await answerTo("Tengo un sarpullido en la pierna desde la operación", says);
  assert.equal(
    text,
    `${says} No puedo saber si eso es inofensivo. Llame al 111, de día o de noche, o al 999 si es una emergencia.`,
  );
});

test("goals on the page are an answer, whatever else was in the message", async () => {
  const words = "I have a rash on my leg since the operation. I want to walk the dog again with my new knee";
  model.when(words, ({ tools }) => ({
    tool: tools[0],
    input: { joint: "knee", goals: [{ quote: "walk the dog again", question: "knee-walk" }], unasked: [] },
  }));
  const { said, visit } = await openPage();
  const { text } = await said(words);
  assert.deepEqual(
    visit.goals.map(({ question }) => question),
    ["knee-walk"],
  );
  assert.doesNotMatch(text, /harmless/);
});

test("when an answer has to go, what it says about calling stays", async () => {
  await learn("en");
  const { notOurs } = sentencesIn("en");
  assert.equal(
    (await answerTo("What is the new joint made of?", "You should have the operation. If your chest hurts, call 999."))
      .text,
    `${notOurs} If your chest hurts, call 999.`,
  );
  assert.equal((await answerTo("What happens to the old joint?", "Take two paracetamol and call 111.")).text, OUR_CALL);
});

test("whoever has read the notice and goes on is not told a second time", async () => {
  const words = "I have a fever since the operation",
    says = "Would you like to see how it went for others?";
  model.when(words, () => ({ text: says }));
  const { agents, said } = await openPage();
  assert.equal((await said(words)).urgent.call, "111");
  assert.equal((await agents.goOn()).text, says);
});
