// Tests what tools/check-sites.mjs does around the official check. A small script stands in for
// the check itself, which needs a Chrome and some minutes. "npm run check" runs the real one.

import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { Checks, needChrome, sitesToCheck } from "../../tools/check-sites.mjs";
import { addOfficialCheck } from "../../tools/facts.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";
import { originsOf } from "../../tools/origins.mjs";

/** Answers the way the official check does with --json. What it finds depends on the address. */
const STAND_IN = `
import { existsSync, writeFileSync } from "node:fs";
const [address, ...options] = process.argv.slice(2);
if (options.join() !== (new URL(address).protocol === "http:" ? "--local-site,--json" : "--json")) throw new Error("not the options for this address: " + options);
const seen = process.env.TMPDIR + "/" + new URL(address).pathname.replaceAll("/", "") + ".txt";
if (process.env.TEMP !== process.env.TMPDIR || process.env.TMP !== process.env.TMPDIR) throw new Error("not one folder for everything");
const isFirst = !existsSync(seen);
writeFileSync(seen, String(process.pid));
const reports = {
  "/good/": { result: "PASS", retry: false, summary: "Result: PASS. Fine.", checks: [] },
  "/bad/": { result: "FAIL", retry: false, summary: "Result: FAIL (M2 manifest.cors)", checks: [
    { code: "M1", id: "manifest.found", status: "pass", findings: [{ status: "pass", message: "There it is." }] },
    { code: "M2", id: "manifest.cors", status: "fail", findings: [{ status: "info", message: "Just so you know." }, { status: "fail", message: "Other sites cannot read it." }] }] },
  "/plain/": { result: "PASS", retry: false, summary: "Result: PASS. 1 warning.", checks: [{ code: "S2", id: "site.https", status: "warn", findings: [{ status: "warn", message: "Not over https." }] }] },
  "/busy/": isFirst ? { result: "FAIL", retry: true, summary: "Result: FAIL (Chrome did not answer)", checks: [] } : { result: "PASS", retry: false, summary: "", checks: [] },
  "/down/": { result: "FAIL", retry: true, summary: "Result: FAIL (the site did not answer)", checks: [] },
};
const { pathname } = new URL(address);
if (pathname === "/slow/") setInterval(() => {}, 1000);
else if (pathname === "/broken/") { console.log("Check failed: it is broken"); process.exitCode = 2; }
else { console.log(JSON.stringify(reports[pathname])); process.exitCode = reports[pathname].result === "PASS" ? 0 : 1; }
`;

let home;
let check;
const site = (name) => ({ name: `The ${name} one`, url: `http://localhost:1/${name}/` });
before(() => {
  home = mkdtempSync(path.join(tmpdir(), "check-test-"));
  check = path.join(home, "stand-in.mjs");
  writeFileSync(check, STAND_IN);
});
after(() => rmSync(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }));

test("every website gets one line, and a failure is told in the check's own words", async () => {
  const lines = [];
  const passed = await new Checks(home, { check }).run(["good", "bad", "busy", "down", "broken"].map(site), {
    atOnce: 2,
    print: (line) => lines.push(line),
  });
  assert.equal(passed, 2, "the busy one passes on its second try");
  assert.deepEqual(lines.sort(), [
    "FAIL  http://localhost:1/bad/  The bad one\n      Result: FAIL (M2 manifest.cors)\n      M2 manifest.cors: Other sites cannot read it.",
    "FAIL  http://localhost:1/broken/  The broken one\n      Check failed: it is broken",
    "FAIL  http://localhost:1/down/  The down one\n      Result: FAIL (the site did not answer)",
    "PASS  http://localhost:1/busy/  The busy one",
    "PASS  http://localhost:1/good/  The good one",
  ]);
});

test("online the check knows that it isn't on this computer, and no warning is let through", async () => {
  const online = (name) => ({ name: `The ${name} one`, url: `https://example.org/${name}/` }),
    lines = [];
  const print = (line) => lines.push(line);
  assert.equal(
    await new Checks(home, { check, isLive: true }).run([online("good"), online("plain")], { atOnce: 1, print }),
    1,
  );
  assert.equal(
    await new Checks(home, { check }).run([site("plain")], { print }),
    1,
    "on this computer every address is http",
  );
  assert.deepEqual(lines, [
    "PASS  https://example.org/good/  The good one",
    "FAIL  https://example.org/plain/  The plain one\n      Result: PASS. 1 warning.\n      S2 site.https: Not over https.",
    "PASS  http://localhost:1/plain/  The plain one",
  ]);
});

test("stopping ends the checks that run, starts no other, and gives no count", async () => {
  const lines = [];
  const checks = new Checks(home, { check });
  let answer = "none";
  checks.run([site("slow"), site("good")], { atOnce: 1, print: (line) => lines.push(line) }).then((passed) => {
    answer = passed;
  });
  const marker = path.join(home, "slow.txt");
  while (!existsSync(marker) || readFileSync(marker, "utf8") === "")
    await new Promise((resolve) => setTimeout(resolve, 50));
  const pid = Number(readFileSync(marker, "utf8"));
  rmSync(path.join(home, "good.txt"), { force: true });

  await checks.stop();
  await new Promise((resolve) => setTimeout(resolve, 300));
  assert.throws(() => process.kill(pid, 0), "the check has ended");
  assert.equal(existsSync(path.join(home, "good.txt")), false, "the next one never started");
  assert.deepEqual([lines, answer], [[], "none"]);
});

test("without a Chrome it says what to do", () => {
  const nowhere = path.join(home, "chrome-that-is-not-there");
  assert.throws(() => needChrome({ CHROME: nowhere }), {
    message: `The check needs Chrome, and there is none at ${nowhere}, where the variable CHROME says it is. Install Google Chrome, or put the path of another Chrome or Chromium into the variable CHROME.`,
  });
  assert.doesNotThrow(() => needChrome({ CHROME: process.execPath }), "any file that is there will do");
});

test("one website at each web address is checked, or all of them", async () => {
  const desks = await readJson(inRoot("data", "desks.json"));
  const origins = originsOf("local");
  const some = sitesToCheck(origins, desks, false);
  assert.equal(some.length, 12);
  assert.equal(new Set(some.map(({ url }) => new URL(url).origin)).size, 12, "one at each web address");
  const all = sitesToCheck(origins, desks, true);
  assert.equal(all.length, desks.length + 3);
  assert.equal(new Set(all.map(({ url }) => url)).size, all.length);
  assert.ok(
    all.some(
      ({ name, url }) =>
        name === "The Royal Orthopaedic Hospital NHS Foundation Trust" && url === "http://localhost:8115/rrj/",
    ),
  );
});

test("nobody can quote the check before every website has passed it", async () => {
  const file = path.join(home, "official-check.json");
  const factsFrom = async () => {
    const facts = {};
    await addOfficialCheck((id, value) => {
      facts[id] = value;
    }, file);
    return facts;
  };
  assert.deepEqual(await factsFrom(), {});
  writeFileSync(file, JSON.stringify({ sites: 259, passed: 258, date: "2026-12-23", commit: "0" }));
  assert.deepEqual(await factsFrom(), {});
  writeFileSync(file, JSON.stringify({ sites: 259, passed: 259, date: "2026-12-23", commit: "0" }));
  assert.deepEqual(await factsFrom(), { "sites-pass-official-check": 259 });
});
