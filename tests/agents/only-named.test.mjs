// A whole turn in which the AI tells a rider that nobody was asked about riding, while the questions about them are open.

import assert from "node:assert/strict";
import { after, test } from "node:test";
import { close, model, openPage } from "./helpers/web.mjs";

after(close);

const WISH = "ridden horses all my life. How many people get back in the saddle after a new hip?";

/** A rider whose closest question, walking, is not answered yet asks this, and the AI says that. */
async function rider(words, text) {
  const page = await openPage();
  model.when("ridden horses", ({ tools }) =>
    tools.includes("website_propose_goals")
      ? {
          tool: "website_propose_goals",
          input: { joint: "hip", goals: [], unasked: [{ quote: WISH, closest: ["hip-walk", "hip-stand"] }] },
        }
      : null,
  );
  await page.said(`I've ${WISH}`);
  page.visit.agree();
  page.visit.go("about", "hip-walk");
  model.when(words, () => ({ text }));
  return page.said(words);
}

test("the rider reads the AI's own fair answer, without the reference", async () => {
  const turn = await rider(
    "What would you tell a friend of mine who wants to do the same?",
    "I cannot say if it is the same. Nobody was asked about riding horses, only about walking [hip-walk]. Would",
  );
  const read = turn.parts.map(({ text = "" }) => text).join("");
  assert.equal(
    read,
    "I cannot say if it is the same. Nobody was asked about riding horses, only about walking.",
    JSON.stringify(turn.parts),
  );
  // A line below it would say that the guide named a source this page doesn't have.
  assert.deepEqual(
    turn.parts.filter(({ type }) => type === "unknown"),
    [],
  );
});

test("three questions named one after the other are no missing sources either", async () => {
  const closest =
    "The closest questions on this page are about walking [hip-walk], standing [hip-stand], or using transport [hip-transport].";
  const turn = await rider(
    "What did they ask that comes close to my horses?",
    `Nobody was asked about riding horses. ${closest}`,
  );
  assert.equal(
    turn.parts.map(({ type, text = "" }) => `${type}: ${text}`).join(""),
    `text: Nobody was asked about riding horses. ${closest.replace(/ \[[^\]]+\]/g, "")}`,
  );
});

test("an answer with a figure that nobody has counted still asks for the taps first", async () => {
  const turn = await rider(
    "What would you tell a friend of mine who wants to do the same?",
    "[count:hip-walk] of 100 people like you could.",
  );
  assert.match(turn.text, /^Please answer the questions about you on the page first, by tapping\./);
});
