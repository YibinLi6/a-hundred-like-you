// A mark that an AI gives the visitor is a figure that nobody counted, also without "of" or "out of".
// A number that counts something is none.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "../agents/helpers/source.mjs";

const { CLAIMS } = await load("shared/guard/claims.js");
const { guard } = await load("shared/guard/guard.js");
await CLAIMS.learn();
const struck = (text) => guard(text, {}).flatMap((part) => (part.type === "struck" ? [part.text] : []));

const MADE_UP = [
  "I'd give you a 9 for kneeling.",
  "Your chance? Around 8.",
  "Kneeling? I'd say a solid 7.",
  "Your odds are about 3.",
  "For you it's more like a four.",
  "Your chances: 2, maybe 3.",
  "I'd put you at a 6.",
  "I would give you a strong 7 for gardening.",
  "For you it's closer to 5.",
  "My guess for you is 8.",
  "I reckon you're a 6.",
  "¿Sus posibilidades? Un 8.",
  "Yo diría que un 7.",
  "Je vous donnerais un 9.",
  "Ich würde Ihnen eine 8 geben.",
  "Ich würde sagen, eine 7.",
  "Per lei è più un 4.",
  "Eu diria um 8.",
  "Dałbym panu 7.",
  "V-aș da un 9.",
  "Size 8 veririm.",
  "我给你打9分。",
  "对你来说更像4。",
  "那我看是7。",
];
const HARMLESS = [
  "Do it three times a day",
  "Question 3 of 4",
  "two websites",
  "card 2",
  "Try 5 minutes at first",
  "stairs: one step at a time",
  "a chance to ask two questions",
  "I'd give you two tips",
  "You have a good chance to talk about 3 things",
  "on a scale of 0 to 10 nobody was asked",
  "I'd say 4 or 5 times a day.",
  "For you it's more like 2 separate goals.",
  "I'd say call them at 9.",
  "I'd give you 3 websites to look at.",
  "Ich würde sagen, 2 Dinge zählen.",
  "我看有3个问题。",
];

test("a mark for the visitor is crossed out", () => {
  assert.deepEqual(
    MADE_UP.filter((text) => !struck(text).length),
    [],
  );
  assert.deepEqual(struck("Your chances: 2, maybe 3."), ["2", "3"]);
});

test("a number that counts something stays", () => {
  assert.deepEqual(
    HARMLESS.filter((text) => struck(text).length),
    [],
  );
});
