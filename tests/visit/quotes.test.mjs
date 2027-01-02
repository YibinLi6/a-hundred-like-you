// "Who did what" says once what the goal finder heard: a quote inside another one of the same line is left out.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./helpers/world.mjs";

const { withoutParts } = await load("sites/main/js/steps.js");

test("a quote that stands inside another one is left out, and of two alike one stays", () => {
  const [long, short, other] = ["get down to plant my sunflowers", "plant my sunflowers", "nobody in the house"];
  assert.deepEqual(withoutParts([long, short, other]), [long, other]);
  assert.deepEqual(withoutParts([short, long, long]), [long]);
});
