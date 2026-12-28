import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { headersFile, headersFor, parseHeaders } from "../../tools/headers.mjs";

const file = headersFile();
const rules = parseHeaders(file);
const policyOf = (path) => headersFor(rules, path)["content-security-policy"];

test("the file stays within the host's limits", () => {
  assert.ok(rules.length <= 100);
  for (const line of file.split("\n")) assert.ok(line.length <= 2000);
  for (const { pattern } of rules) assert.ok(pattern.split("*").length <= 2, `${pattern} has one * at most`);
});

test("a page may not be framed by others, and its text can't become code", () => {
  for (const path of ["/", "/check/", "/rrj/", "/js/main.js"]) {
    const headers = headersFor(rules, path);
    assert.match(
      headers["content-security-policy"],
      /default-src 'self'.*require-trusted-types-for 'script'.*frame-ancestors 'self'$/,
    );
    assert.doesNotMatch(headers["content-security-policy"], /script-src[^;]*unsafe/);
    assert.equal(headers["x-content-type-options"], "nosniff");
    assert.equal(
      headers["strict-transport-security"],
      "max-age=31536000",
      "a browser never comes back without encryption",
    );
    assert.equal(headers["access-control-allow-origin"], undefined);
    assert.equal(headers["cross-origin-opener-policy"], "same-origin", "whoever opened it has no hold on it");
  }
});

test("the letters are kept for a week, and keep what protects every other file", () => {
  const headers = headersFor(rules, "/ui/fonts/jost-latin.woff2", { "Cache-Control": "no-store" });
  assert.equal(headers["cache-control"], "public, max-age=604800");
  assert.equal(headers["x-content-type-options"], "nosniff");
});

test("other sites may read the public files, at any depth", () => {
  for (const path of [
    "/epoch.json",
    "/region.json",
    "/bundles/knee-kneel.bin",
    "/rrj/tables/knee-kneel.bin",
    "/cards.json",
    "/llms.txt",
    "/agents/page-actions.js",
    "/runtime/index.js",
  ]) {
    assert.equal(headersFor(rules, path)["access-control-allow-origin"], "*", path);
  }
});

test("other sites may frame a bridge, open it in a window and read what it shares, and nothing else changes for it", () => {
  // The address with .html, too: the host sends its headers with the way to the shorter one.
  for (const path of ["action-bridge", "action-bridge.html", "bridge-actions.js", "agent-manifest.json"].flatMap(
    (file) => [`/bridge/${file}`, `/rrj/bridge/${file}`],
  )) {
    const {
      "content-security-policy": policy,
      "access-control-allow-origin": readers,
      ...others
    } = headersFor(rules, path);
    assert.equal(policy, policyOf("/").replace("; frame-ancestors 'self'", ""), path);
    assert.equal(readers, "*", `${path}: browsers refuse a header with two values`);
    const { "cross-origin-opener-policy": opener, ...usual } = headersFor(rules, "/");
    assert.ok(
      opener && !others["cross-origin-opener-policy"],
      `${path}: the official program may open a bridge and talk to it`,
    );
    assert.deepEqual({ "content-security-policy": policyOf("/"), ...others }, usual, path);
  }
});

test("the worker that runs tools has exactly the official policy, and only that one", () => {
  const guide = readFileSync(
    new URL("../../vendor/skills/agentify-website/references/bundle_and_hosting.md", import.meta.url),
    "utf8",
  );
  const [, official] = guide.match(/^\s*Content-Security-Policy: (default-src 'none'.*)$/m);
  assert.equal(policyOf("/runtime/sandbox-worker.js"), official);
  assert.equal(policyOf("/rrj/runtime/sandbox-worker.js"), official);
});

test("rules apply the way the host applies them", () => {
  // Sorted by the bytes of their patterns, values joined with a comma, and "! Name" takes one off first.
  const own = parseHeaders("/b/*\n  X-A: two\n  X-B: three\n# a remark\n/*\n  X-A: one\n/b/c\n  ! X-A\n  X-A: four\n");
  assert.deepEqual(headersFor(own, "/a"), { "x-a": "one" });
  assert.deepEqual(headersFor(own, "/b/x"), { "x-a": "one, two", "x-b": "three" });
  assert.deepEqual(headersFor(own, "/b/c"), { "x-a": "four", "x-b": "three" });
  const [{ matches }] = parseHeaders("/:desk/x.json\n  X-A: 1\n");
  assert.deepEqual(["/a/x.json", "/a/b/x.json", "/x.json", "/a/xyjson"].map(matches), [true, false, false, false]);
});
