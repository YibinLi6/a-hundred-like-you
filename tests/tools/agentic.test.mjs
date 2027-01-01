import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { sayWebsites } from "../../tools/agentic.mjs";
import { filesIn, inRoot, readJson } from "../../tools/files.mjs";

let home;
before(() => {
  home = mkdtempSync(path.join(tmpdir(), "agentic-"));
  const files = [
    "main/index.html",
    "main/agent-manifest.json",
    "main/bridge/agent-manifest.json",
    "main/check/index.html",
    "desks/index.html",
    "desks/rj1/index.html",
    "desks/rj1/agent-manifest.json",
    "desks/rj1/bridge/agent-manifest.json",
    "desks/rrj/index.html",
    "desks/rrj/agent-manifest.json",
  ];
  for (const file of files) {
    mkdirSync(path.dirname(path.join(home, file)), { recursive: true });
    writeFileSync(path.join(home, file), "");
  }
});
after(() => rmSync(home, { recursive: true }));

test("agentic websites are the places with a page and a manifest, and web addresses are where they are served from", async () => {
  assert.equal(await sayWebsites(home, ["main", "desks"]), "3 agentic websites at 2 web addresses");
  assert.equal(await sayWebsites(home, ["main"]), "1 agentic website at 1 web address");
  assert.equal(await sayWebsites(home, ["main", "not-built-yet"]), "1 agentic website at 1 web address");
  assert.equal(await sayWebsites(home, ["main", "main"]), "2 agentic websites, each at a web address of its own");
  assert.equal(await sayWebsites(home, ["not-built-yet"]), "0 agentic websites at 0 web addresses");
});

test("the facts have both numbers", async () => {
  const facts = await readJson(inRoot("shared", "catalogue", "facts.json"));
  const desks = await readJson(inRoot("data", "desks.json"));
  assert.equal(facts["agentic-websites"].value, desks.length + 3);
  assert.equal(facts["web-addresses"].value, 12);
});

test("the tools never call the web addresses sites", async () => {
  for (const file of await filesIn(inRoot("tools")))
    assert.doesNotMatch(
      readFileSync(inRoot("tools", file), "utf8"),
      /\b(twelve|eleven|12|all|every|our) sites?\b/i,
      file,
    );
});
