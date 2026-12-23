// tools/README.md lists every file in that folder, and only files that are there.

import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { inRoot } from "../../tools/files.mjs";

test("the list of the tools is complete", async () => {
  const readme = await readFile(inRoot("tools", "README.md"), "utf8");
  const listed = [...readme.matchAll(/`([\w-]+\.(?:mjs|json|html))`/g)].map(([, name]) => name).filter((name) => name !== "epoch.json"); // one that a tool writes
  assert.deepEqual([...new Set(listed)].sort(), (await readdir(inRoot("tools"))).filter((name) => name !== "README.md").sort());
});
