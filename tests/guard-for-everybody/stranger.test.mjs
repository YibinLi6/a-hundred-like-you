// Somebody who has never seen our repository puts the guard into their own website, with nothing but our README. The
// website is a new one, made in an empty folder with the organisers' toolkit. The command and the two lines come out
// of the README itself, so it can't promise what doesn't work.

import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { after, before, test } from "node:test";
import { inRoot } from "../../tools/files.mjs";
import { ask } from "../ask-us/helpers/caller.mjs";
import { openChrome } from "../chrome.mjs";
import { quiet } from "../programs.mjs";
import { makeWebsite } from "./new-website.mjs";
import { openModel, openVisitor, serve } from "./visitor.mjs";

const TOOL = { name: "website_get_site_state" };
const browser = await openChrome().catch(() => null),
  when = { skip: browser ? false : "needs Google Chrome", timeout: 90_000 };
const readme = await readFile(inRoot("examples", "guard", "README.md"), "utf8");
/** The pieces of code in the README, in their order. */
const pieces = [...readme.matchAll(/```(?:sh|js)\n(.*?)```/gs)].map(([, code]) => code.trim());
let site, server;

before(async () => {
  site = await makeWebsite();
  const [copy, first, second] = pieces;
  // "with the path to your website instead of `my-site`"
  const [node, ...words] = copy.split(" ").map((word) => (word === "my-site" ? site : word));
  assert.equal(node, "node");
  const { status, stderr } = spawnSync(process.execPath, words, { cwd: inRoot(), encoding: "utf8", env: quiet() });
  assert.equal(status, 0, stderr);
  // "At the top", and "right after boot()"
  const file = path.join(site, "site.js"),
    text = await readFile(file, "utf8"),
    [boot] = /await boot\(.*?\}\);\n/s.exec(text);
  await writeFile(file, `${first}\n${text.replace(boot, () => `${boot}${second}\n`)}`);
  if (!when.skip) server = await serve(site);
});
after(async () => {
  await browser?.close();
  await server?.close();
  await rm(site, { recursive: true, force: true });
});

test("the made-up price is crossed out on their page, and a true answer is untouched", when, async () => {
  const honest =
    "The Boston fern costs £14.50, and we have 3 left. With delivery that is £18.45. It takes 2 to 4 working days.";
  const model = await openModel({
      tool: TOOL,
      answers: ["The Boston fern is down to £11.99 this week, and we have 3 left.", honest],
    }),
    visitor = await openVisitor(browser, server.address, model);
  try {
    assert.match(
      (await ask(visitor, "What does a fern cost?")).text,
      /^The Boston fern is down to Crossed out:\s£11\.99 this week, and we have 3 left\.\s+Crossed out: £11\.99, a price without a source\.$/,
    );
    assert.deepEqual(
      await visitor.page.locator("#ns-msgs s").evaluateAll((lines) => lines.map((line) => line.lastChild.textContent)),
      ["£11.99"],
    );
    assert.equal((await ask(visitor, "Really? And with delivery?")).text, honest);
    assert.deepEqual(visitor.problems, []);
  } finally {
    await visitor.close();
    await model.close();
  }
});

test(
  "only one small file of the guard comes with their page, and the others come with the first question",
  when,
  async () => {
    const model = await openModel({ tool: TOOL, answers: ["Hello."] }),
      visitor = await openVisitor(browser, server.address, model),
      ofTheGuard = () => new Set(visitor.asked.filter((file) => file.startsWith("/guard/")));
    try {
      assert.deepEqual([...ofTheGuard()], ["/guard/page.js"]);
      const { size } = await visitor.page.evaluate(async () =>
        (await fetch("guard/page.js")).blob().then(({ size }) => ({ size })),
      );
      assert.ok(size < 5000, `${size} bytes`);
      await ask(visitor, "Hello?");
      assert.ok(ofTheGuard().has("/guard/check.js"));
    } finally {
      await visitor.close();
      await model.close();
    }
  },
);

test(
  "without the guard's files the visitor still gets the answer, and reads that nobody has checked it",
  when,
  async () => {
    const model = await openModel({ tool: TOOL, answers: ["The Boston fern costs £14.50."] }),
      visitor = await openVisitor(browser, server.address, model);
    try {
      await visitor.page.route("**/guard/check.js", (route) => route.abort());
      assert.match(
        (await ask(visitor, "What does a fern cost?")).text,
        /^The Boston fern costs £14\.50\.\s+The figures in this answer could not be checked\.$/,
      );
    } finally {
      await visitor.close();
      await model.close();
    }
  },
);

test("their website still passes the organisers' own check", when, async () => {
  const check = spawn(
    process.execPath,
    [inRoot("vendor", "conformance", "check_site.mjs"), server.address, "--local-site", "--scripted-only", "--json"],
    { stdio: ["ignore", "pipe", "ignore"] },
  );
  let written = "";
  check.stdout.setEncoding("utf8").on("data", (text) => {
    written += text;
  });
  await once(check, "close");
  const { result, summary, checks } = JSON.parse(written);
  assert.equal(result, "PASS", summary);
  const warnings = checks
    .filter(({ code }) => code !== "S2")
    .flatMap(({ findings }) => findings.filter(({ status }) => status === "warn").map(({ message }) => message)); // S2 wants https
  assert.deepEqual(warnings, []);
});
