// tools/README.md lists every file in that folder, and only files that are there.

import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { test } from "node:test";
import { inRoot } from "../../tools/files.mjs";

test("the list of the tools is complete", async () => {
  const readme = await readFile(inRoot("tools", "README.md"), "utf8");
  const listed = [...readme.matchAll(/`([\w-]+\.(?:m?js|json|html|ico))`/g)]
    .map(([, name]) => name)
    .filter((name) => name !== "epoch.json"); // one that a tool writes
  const here = (await readdir(inRoot("tools"), { withFileTypes: true })).filter(({ name }) => name !== "README.md"),
    names = (kind) => here.filter((entry) => entry[kind]()).map(({ name }) => name);
  assert.deepEqual([...new Set(listed)].sort(), names("isFile").sort());
  for (const folder of names("isDirectory"))
    assert.ok(readme.includes(`\`${folder}/\``), `${folder}/ is not in the list`);
});
