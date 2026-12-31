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
    "Is that the same as riding though? Getting on a horse is a lot harder than that",
    "I cannot say if it is the same. Nobody was asked about riding horses, only about walking [hip-walk]. Would",
  );
  const read = turn.parts.map(({ text = "" }) => text).join("");
  assert.equal(
    read,
    "I cannot say if it is the same. Nobody was asked about riding horses, only about walking.",
    JSON.stringify(turn.parts),
  );
});

test("an answer with a figure that nobody has counted still asks for the taps first", async () => {
  const turn = await rider(
    "Is that the same as riding, though? A saddle is higher than that",
    "[count:hip-walk] of 100 people like you could.",
  );
  assert.match(turn.text, /^Please answer the questions about you on the page first, by tapping\./);
});
