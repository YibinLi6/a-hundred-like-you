// The test in research/ai-asks-us.md asks a copy of our sites that has no people from the last year. That copy is made
// from a list of folders. If a page begins to use another folder, or our counting changes, we hear it here, and not
// from the next person who wants to repeat that test with an AI of their own.

import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { test } from "node:test";
import { promisify } from "node:util";
import { inRoot } from "../../tools/files.mjs";
import { ChromeSession } from "../../vendor/conformance/chrome_session.mjs";
import { NEEDS_DATA } from "../needs.mjs";
import { quiet } from "../programs.mjs";

const NOBODY = ["--url", "http://127.0.0.1:9/v1", "--model", "nobody"]; // no visitor comes, so no AI is asked
const skip = NEEDS_DATA || (ChromeSession.locate(null) ? false : "needs Google Chrome");

test("the copy of our sites without the last year builds, and counts what it should", { skip, timeout: 600_000 }, async () => {
  const line = [inRoot("research", "ai_asks_us.mjs"), ...NOBODY, "--rehearse", "0", "--port", "0"];
  const { stdout } = await promisify(execFile)(process.execPath, line, { env: quiet() });
  assert.match(stdout, /For all 96 people it counts exactly what it should\./);
});
