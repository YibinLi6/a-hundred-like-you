// How good the guard for other websites is, on answers that nobody had read who works on it. The README says it in one
// line, and this counts again.
//
// Two AI helpers wrote the 320 answers, and neither had seen the guard. One of them is another model than the one that
// wrote the guard. The answers were committed before the guard ran on them, and it was not changed for them. So please
// don't unpack them, and don't improve the guard with them: practice.json is there for that. When the guard has changed
// for another reason, write the new figures into the README.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync } from "node:zlib";
import { inRoot } from "../../tools/files.mjs";
import { count, holdTheDate } from "./count.mjs";

const { lists } = JSON.parse(readFileSync(new URL("unseen.json", import.meta.url), "utf8"));
const sites = lists.flatMap(({ packed }) => JSON.parse(gunzipSync(Buffer.from(packed, "base64"))).sites);
holdTheDate();

test("the README says how much the guard catches, and how much it crosses out by mistake, on answers it has never seen", () => {
  const { caught, madeUp, struck, honest } = count(sites);
  const line = `it caught ${caught} of ${madeUp} made-up figures, and crossed out ${struck} of ${honest} true answers by mistake`;
  const readme = readFileSync(inRoot("examples", "guard", "README.md"), "utf8").replace(/\s+/g, " ");
  assert.ok(readme.includes(line), `Now ${line}.`);
});
