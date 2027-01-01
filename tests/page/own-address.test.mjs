// The page as it is online, where each hospital's website has an address of its own: the browser fetches 256 tables, and
// the number is the same when some of these websites are silent, or all of them.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { atEnd } from "../at-end.mjs";
import { NEEDS_DATA } from "../needs.mjs";
import { openSites } from "./helpers/sites.mjs";
import { facts, visitWith } from "./helpers/visits.mjs";
import { browser, openPage, textOf, titleOf } from "./helpers/window.mjs";

const skip = browser ? NEEDS_DATA : "needs Chrome";
const KNEEL = "knee-kneel";
/** The figure for the woman in our example. */
const HERS = facts.example.text;

let sites;
before(async () => {
  if (!skip) sites = await openSites({ own: true });
});
after(async () => {
  await sites?.close();
  await browser?.close();
});

/** Opens the answer about kneeling for the woman in our example. `from` says which addresses are asked for a table, and how often. */
async function open(t, { silent = [], path = "", ...options } = {}) {
  const { hospitals, origins } = sites;
  for (const code of silent) hospitals.silent.add(code);
  atEnd(t, () => hospitals.silent.clear());
  const from = { websites: new Set(), files: new Set() };
  const page = await openPage(t, sites, {
    path,
    kept: visitWith([KNEEL], { taps: { sex: "woman", disability: "yes" } }),
    place: { scene: "answer", question: KNEEL },
    ...options,
    before: async (page) => {
      page.context().on("request", (request) => {
        const { origin, pathname } = new URL(request.url());
        if (pathname === `/tables/${KNEEL}.bin` && hospitals.origins.includes(origin)) from.websites.add(origin);
        if (pathname === `/bundles/${KNEEL}.bin` && Object.values(origins.desks).includes(origin))
          from.files.add(origin);
      });
      await options.before?.(page);
    },
  });
  return { page, from };
}

/** The page asks 256 websites only where the first ones answer at once. A busy test computer would count as a slow line. */
const asOnAQuickLine = (page) =>
  page.route("**/count/count.js", async (route) => {
    const response = await route.fetch(),
      said = await response.text(),
      quick = said.replace(/(?<=const HEAD_START = )\d+/, "5000");
    assert.notEqual(quick, said, "count.js no longer says how long the websites have");
    await route.fulfill({ response, body: quick });
  });

/** The list "Who did what", where it says how the tables came. */
async function whoDidWhat(page) {
  await page.locator("#asked").click();
  return textOf(page, "dialog.asked");
}

async function saysHers(page) {
  await page.locator("#answer .down button").first().waitFor();
  assert.ok((await titleOf(page)).startsWith(`${HERS} `), await titleOf(page));
}

test("the browser adds up a table from each of 256 websites", { skip }, async (t) => {
  const { page, from } = await open(t, { before: asOnAQuickLine });
  await saysHers(page);
  assert.equal(from.websites.size, 256);
  await page.waitForTimeout(3000); // on a busy computer some may be later than the files, and count once they are here
  assert.match(
    await whoDidWhat(page),
    /your browser fetched a hidden table from each of these websites, and added them up\./,
  );
  const first = page.locator("dialog.asked .regions-list a").first();
  assert.match(await first.getAttribute("href"), /^http:\/\/desk-\w+\.localhost:\d+\/$/);
});

test(
  "with ten of them silent the number is the same, and the page says where tables came from",
  { skip },
  async (t) => {
    const silent = ["rrf", "rem", "rj1", "r0a", "rbt", "rwj", "rrj", "rdu", "rhq", "rtd"];
    const { page, from } = await open(t, { silent });
    await saysHers(page);
    assert.ok(from.files.size > 0);
    assert.match(
      await whoDidWhat(page),
      /Where that was faster, they came from a second copy that we keep for each region\./,
    );
  },
);

test("with all of them silent the nine files have everything", { skip }, async (t) => {
  const silent = sites.hospitals.codes;
  const { page, from } = await open(t, { silent });
  await saysHers(page);
  assert.equal(from.files.size, 9);
});

test("a region that is unplugged doesn't come back from anywhere", { skip }, async (t) => {
  const plug = "north-east";
  const { page, from } = await open(t, {
    path: `?pulled=${plug}`,
    kept: null,
    before: async (page) => {
      await asOnAQuickLine(page);
      await page.addInitScript(
        ([name, kept, place]) => {
          if (top !== window || sessionStorage.getItem("test-has-begun")) return;
          sessionStorage.setItem("test-has-begun", "yes");
          sessionStorage.setItem(name, kept);
          history.replaceState({ place }, "");
        },
        [
          `hundred-visit ${plug}`,
          JSON.stringify(visitWith([KNEEL], { taps: { sex: "woman", disability: "yes" } })),
          { scene: "answer", question: KNEEL },
        ],
      );
    },
  });
  await page.locator("#answer .down button").first().waitFor();
  assert.match(await textOf(page, "#answer"), /The North East is left out: it could not be reached\./);
  assert.equal(from.websites.size, 256 - 12);
  assert.equal(from.files.has(sites.origins.desks[plug]), false);
});

test(
  "a hospital's website stands at the root of its address, with the code of its region behind it",
  { skip },
  async (t) => {
    const { hospitals } = sites,
      address = hospitals.origins.find((origin) => origin.includes("desk-rrf."));
    hospitals.asked.length = hospitals.byScript.length = 0;
    const page = await openPage(t, sites, {
      path: "check/",
      whole: false,
      expected: /404/, // asked for on purpose, at the end
    });
    const missing = [];
    page.on("response", (response) => response.status() >= 400 && missing.push(response.url()));
    await page.goto(`${address}/`);
    await page.locator("#guide").first().waitFor();
    // "networkidle" would wait for what the page before this one had asked for, too.
    for (let had = -1; had !== hospitals.asked.length; await page.waitForTimeout(1000)) had = hospitals.asked.length;
    assert.deepEqual(missing, []);
    assert.match(await page.title(), /Wrightington, Wigan and Leigh/);
    const at = (path) =>
      page.evaluate((path) => fetch(path).then(async (reply) => [reply.status, await reply.text()]), path);
    const [status, manifest] = await at("/agent-manifest.json");
    assert.equal(status, 200);
    const { actions, networks } = JSON.parse(manifest);
    assert.equal(new URL(actions.module, `${address}/`).pathname, "/agents/page-actions.js");
    assert.equal(new URL(networks[0].hocon, `${address}/`).pathname, "/desk.network.json");
    assert.equal((await at("/rem/"))[0], 404, "another hospital's website is not at this address");
    assert.equal((await at("/bundles/knee-kneel.bin"))[0], 404);
    t.diagnostic(
      `${hospitals.asked.length} files for this page, ${hospitals.byScript.length} of them through the script`,
    );
  },
);
