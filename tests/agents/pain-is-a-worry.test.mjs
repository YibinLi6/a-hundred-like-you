// What the guide is told about pain: no sentence that a small model could copy to somebody as an answer.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const guide = readFileSync(new URL("../../sites/main/agents/hundred.hocon", import.meta.url), "utf8");

test("the guide is told that pain is a worry, not that it is harmless", () => {
  assert.match(guide, /Pain in a hip or knee alone, [^.]* is a worry for goal_finder\./);
  assert.doesNotMatch(guide, /pain[^.\n]*(?:not dangerous|harmless|normal)/i);
});
