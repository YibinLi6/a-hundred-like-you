// Counting in a real browser, over real addresses, with the headers our sites send.

import assert from "node:assert/strict";
import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { chromium } from "playwright-core";
import { buildDesks } from "../../tools/build-desks.mjs";
import { epochFile } from "../../tools/epoch.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";
import { headersFile } from "../../tools/headers.mjs";
import { REGIONS } from "../../tools/regions.mjs";
import { addressOf, serveSite } from "../../tools/serve.mjs";
import { ChromeSession } from "../../vendor/conformance/chrome_session.mjs";
import { NEEDS_DATA } from "../needs.mjs";

const chrome = ChromeSession.locate(null); // Chrome or Chromium, or what the variable CHROME names
const browser = NEEDS_DATA || !chrome ? null : await chromium.launch({ executablePath: chrome }).catch(() => null);
const skip = NEEDS_DATA || (browser ? false : "needs Google Chrome");
const servers = {};
let site;
let page;

before(async () => {
  if (skip) return;
  const data = await buildDesks();
  site = await mkdtemp(path.join(tmpdir(), "count-page-"));
  await cp(inRoot("shared", "count"), path.join(site, "count"), { recursive: true });
  const spoken = ["ui/translate.js", "agents/language.js", "agents/quotes.js"]; // what the sentences load beside their own folder
  for (const file of spoken) await cp(inRoot("shared", file), path.join(site, file));
  await cp(inRoot("shared", "catalogue"), path.join(site, "catalogue"), { recursive: true });
  await cp(inRoot("kit", "lib"), path.join(site, "kit", "lib"), { recursive: true });
  await cp(inRoot("data", "desks.json"), path.join(site, "desks.json"));
  const headers = headersFile();
  for (const { id } of REGIONS) servers[id] = await serveSite(path.join(data, id), 0, { headers });
  const origins = { desks: Object.fromEntries(REGIONS.map(({ id }) => [id, addressOf(servers[id])])) };
  const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
  await writeFile(path.join(site, "epoch.json"), await epochFile({ data, origins, out: site, catalogue }));
  await writeFile(path.join(site, "index.html"), "<!doctype html><title>Counting</title>");
  servers.main = await serveSite(site, 0, { headers });
  page = await browser.newPage();
  await page.goto(`${addressOf(servers.main)}/`);
});

after(async () => {
  await browser?.close();
  for (const server of Object.values(servers)) server.closeAllConnections(), server.close();
  if (site) await rm(site, { recursive: true });
});

test("a question is counted in well under a second", { skip }, async (t) => {
  const { opened, first, others, answer, result } = await page.evaluate(async () => {
    const { Count } = await import("/count/count.js");
    const time = async (work) => {
      const begun = performance.now();
      const value = await work();
      return [performance.now() - begun, value];
    };
    const [opened, count] = await time(() => Count.open({ base: "/" }));
    const [first] = await time(() => count.table("knee-kneel"));
    const [answer, result] = await time(() => count.answer("knee-kneel", { now: "0", disability: "yes", sex: "woman" }));
    const others = [];
    for (const { id } of count.catalogue.questions.slice(1)) others.push((await time(() => count.table(id)))[0]);
    return { opened, first, others, answer, result };
  });
  const sorted = others.sort((a, b) => a - b);
  t.diagnostic(`list of desks and catalogue: ${opened.toFixed(0)} ms`);
  t.diagnostic(`first question, ${result.desks} desks: ${first.toFixed(0)} ms`);
  t.diagnostic(`other questions: ${sorted[19].toFixed(0)} ms in the middle, ${sorted.at(-1).toFixed(0)} ms at most`);
  t.diagnostic(`answer for one person: ${answer.toFixed(1)} ms`);
  assert.deepEqual([result.steps.at(-1).can, result.steps.at(-1).people, result.desks], [1258, 10068, (await readJson(inRoot("data", "desks.json"))).length]);
  assert.ok(first < 1000, "the first question takes less than a second");
  assert.ok(sorted.at(-1) < 1000, "so does every other one");
});

test("a hospital's own figure can be read from its own address", { skip }, async () => {
  const own = await page.evaluate(async () => {
    const { Count } = await import("/count/count.js");
    return (await Count.open()).own("RRJ", "knee-kneel");
  });
  assert.equal(own.ok, true);
  assert.equal(own.url, `${addressOf(servers["west-midlands"])}/rrj/`);
});

test("a page that is open while we put new files online goes on with them, whatever the browser has kept", { skip }, async () => {
  const file = path.join(site, "epoch.json"), now = await readJson(file), before = structuredClone(now);
  for (const { bundles } of before.regions) for (const id of Object.keys(bundles)) bundles[id] = [...bundles[id]].reverse().join("");
  const main = await serveSite(site, 0, { headers: `${headersFile()}\n/epoch.json\n  ! Cache-Control\n  Cache-Control: max-age=3600\n` });
  const visitor = await browser.newPage();
  try {
    await writeFile(file, JSON.stringify(before));
    await visitor.goto(`${addressOf(main)}/`);
    await visitor.evaluate(async () => { globalThis.count = await (await import("/count/count.js")).Count.open(); });
    await writeFile(file, JSON.stringify(now));
    const { kept, answered } = await visitor.evaluate(async () => {
      const kept = await (await fetch("/epoch.json", { credentials: "omit" })).json(); // what the same request gets now
      await globalThis.count.table("knee-kneel");
      return { kept, answered: globalThis.count.answer("knee-kneel").regions.answered };
    });
    assert.deepEqual(kept, before, "the browser would have given us the old one");
    assert.equal(answered, 9);
  } finally {
    await visitor.close();
    main.closeAllConnections();
    main.close();
  }
});

test("one region is down and another hangs: the other seven answer", { skip }, async () => {
  const { port } = servers.yorkshire.address();
  for (const id of ["london", "yorkshire"]) {
    servers[id].closeAllConnections();
    await new Promise((resolve) => servers[id].close(resolve));
  }
  delete servers.london;
  servers.yorkshire = createServer(() => {}); // takes the request and never says a word
  await new Promise((resolve) => servers.yorkshire.listen(port, "localhost", resolve));

  const { took, answer, said } = await page.evaluate(async () => {
    const { Count } = await import("/count/count.js");
    const { sayAnswer } = await import("/count/say.js");
    const count = await Count.open({ patience: 3000 });
    const begun = performance.now();
    await count.table("hip-socks");
    const answer = count.answer("hip-socks", { now: "0" });
    const question = count.catalogue.questions.find(({ id }) => id === "hip-socks");
    return { took: performance.now() - begun, answer, said: sayAnswer(question, answer) };
  });
  assert.deepEqual(answer.regions.leftOut.map(({ id, reason }) => [id, reason]).sort(), [["london", "missing"], ["yorkshire", "late"]]);
  assert.equal(answer.regions.answered, 7);
  assert.ok(answer.everyone.people > 20000);
  assert.ok(took >= 2900 && took < 6000, `gave up on the silent region after its time was over (${took.toFixed(0)} ms)`);
  assert.equal(
    said.regions,
    "Yorkshire and the Humber is left out: it did not answer in time. London is left out: it could not be reached. The other seven regions answered.",
  );
});
