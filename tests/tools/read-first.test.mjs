// What search engines and AI agents read before they send anybody to us: robots.txt, sitemap.xml
// and llms.txt. An address in them that leads nowhere would be worse than none.

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { READ_FIRST, withAddresses } from "../../sites/main/build.mjs";
import { inRoot } from "../../tools/files.mjs";
import { originsOf } from "../../tools/origins.mjs";

const ORIGINS = originsOf("prod");
const inMain = (...parts) => inRoot("sites", "main", ...parts);
const text = Object.fromEntries(
  READ_FIRST.map((name) => [name, withAddresses(readFileSync(inMain(name), "utf8"), ORIGINS)]),
);
const addresses = (name) =>
  [...text[name].matchAll(/https:\/\/[^\s<>)"]+/g)]
    .map(([address]) => address)
    .filter((address) => !address.includes("sitemaps.org"));

/** Files that the build makes, and what it makes them from. */
const MADE = {
  "/agent-manifest.json": inMain("build.mjs"),
  "/desks.json": inRoot("data", "desks.json"),
  "/people_like": inMain("people_like.html"),
  "/sitemap.xml": inMain("sitemap.xml"),
};
/** The server for AI assistants: its page, and what answers them. */
const ASK = { "/": inRoot("mcp", "page", "index.html"), "/mcp": inRoot("mcp", "src", "index.js") };

test("every address in them is one of ours and leads somewhere", () => {
  for (const name of READ_FIRST) {
    assert.doesNotMatch(text[name], /[{}]/, `${name}: every address is filled in`);
    for (const address of addresses(name)) {
      const { origin, pathname } = new URL(address);
      const site = ["main", "evidence", "recovery", "ask"].find((one) => ORIGINS[one] === origin);
      assert.ok(site, `${name}: ${address}`);
      const made = { main: MADE, ask: ASK }[site]?.[pathname],
        file = made ?? inRoot("sites", site, pathname.slice(1), "index.html");
      assert.ok(existsSync(file), `${name}: ${address}`);
    }
  }
});

test("the site map has every page of the main site", () => {
  // dev/ is for us. It never goes online.
  const pages = readdirSync(inMain(), { recursive: true })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => /(^|\/)index\.html$/.test(file) && !file.startsWith("dev/"));
  assert.deepEqual(
    addresses("sitemap.xml").sort(),
    pages.map((page) => `${ORIGINS.main}/${page.replace("index.html", "")}`).sort(),
  );
});

test("they turn no search engine and no AI agent away, and tell them the limits", () => {
  assert.doesNotMatch(text["robots.txt"], /Disallow/i);
  assert.match(text["llms.txt"], /^# A Hundred Like You\n\n> /);
  assert.match(text["llms.txt"], /The NHS does not run this site, and nothing here is medical advice\./);
  assert.match(text["llms.txt"], /Never send it a name, an age or a place\./);
});
