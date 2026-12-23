// What a stranger finds out when a region was tampered with, from its public files alone.

import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync } from "node:fs";
import { after, before, test } from "node:test";
import { fromTableFile, toTableFile } from "../../kit/lib/bytes.js";
import { signed } from "../../kit/lib/keys.js";
import { addressOf, serveSite } from "../../tools/serve.mjs";
import { CLINICS, Clinics } from "./clinics.mjs";

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
let clinics;
before(() => { clinics = new Clinics().publishAll(); });
after(() => clinics.remove());

/** Copies the sound site, changes it, and returns what `verify` says about the copy. */
async function tamper(change) {
  const site = "tampered";
  cpSync(clinics.at("site"), clinics.at(site), { recursive: true, force: true });
  await change(site);
  const { status, out } = clinics.run("verify", site);
  const problems = [...out.matchAll(/^ {2}PROBLEM +(.*)$/gm)].map(([, text]) => text);
  return { status, problems, out };
}

const flip = (bytes, at) => bytes.map((byte, i) => (i === at ? byte ^ 1 : byte));
const table = (site, clinic, question = "read") => `${site}/${clinic}/tables/${question}.bin`;
const tableBytes = 6 * 3 * 5 * 2; // now has 6 bins, conditions 3, and there are 5 levels

/** Makes the region's list and the bundles fit whatever the desks' folders hold now. */
function repack(site) {
  const region = clinics.json(site, "region.json");
  for (const id of Object.keys(region.bundles)) {
    const parts = region.desks.map(({ code }) => clinics.read(table(site, code.toLowerCase(), id)));
    const list = JSON.stringify(Object.fromEntries(region.desks.map(({ code }, i) => [code, sha256(parts[i])])));
    clinics.write(`${site}/bundles/${id}.bin`, Buffer.concat(parts));
    clinics.write(`${site}/bundles/${id}.json`, list);
    region.bundles[id] = { bin: sha256(Buffer.concat(parts)), json: sha256(list) };
  }
  for (const desk of region.desks) desk.sha256 = sha256(clinics.read(site, desk.code.toLowerCase(), "desk.json"));
  clinics.write(`${site}/region.json`, region);
}

/** Signs a desk's statement again, for tables that somebody changed. */
async function resign(site, clinic, key) {
  const { signature, ...statement } = clinics.json(site, clinic, "desk.json");
  for (const id of Object.keys(statement.tables)) statement.tables[id] = sha256(clinics.read(table(site, clinic, id)));
  clinics.write(`${site}/${clinic}/desk.json`, await signed(statement, key));
}

test("a sound region passes, from a folder and from the web", async () => {
  const { status, problems, out } = await tamper(() => {});
  assert.deepEqual([status, problems], [0, []]);
  assert.equal(out.match(/^ {2}ok /gm).length, 6);

  const server = await serveSite(clinics.at("site"), 0);
  try {
    // This process has to stay free to answer the command's requests, so it can't wait for it.
    const run = (...args) => new Promise((resolve) => {
      execFile(process.execPath, ["kit/desk.mjs", ...args], (error, stdout) => resolve({ status: error?.code ?? 0, stdout }));
    });
    const verified = await run("verify", addressOf(server));
    assert.equal(verified.status, 0);
    assert.match(verified.stdout, /Eye clinics, edition/);
    const combined = await run("combine", `${addressOf(server)}/`, "--question", "infection");
    assert.equal(combined.stdout, clinics.must("combine", "site", "--question", "infection"));
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

test("a changed table is found, wherever it was changed", async () => {
  const inFolder = await tamper((site) => clinics.write(table(site, "south"), flip(clinics.read(table(site, "south")), 7)));
  assert.deepEqual([inFolder.status, inFolder.problems], [1, ["south clinic: tables/read.bin is not the one the desk signed."]]);

  const inBundle = await tamper((site) => clinics.write(`${site}/bundles/read.bin`, flip(clinics.read(site, "bundles/read.bin"), tableBytes + 7)));
  assert.deepEqual(inBundle.problems, ['"read": the bundle is not the one the region\'s list names.', 'south clinic: the table for "read" is not the one the desk signed.']);
});

test("two desks swapped in a bundle are both named", async () => {
  const { problems } = await tamper((site) => {
    const bundle = clinics.read(site, "bundles/read.bin");
    clinics.write(`${site}/bundles/read.bin`, Buffer.concat([bundle.subarray(tableBytes, 2 * tableBytes), bundle.subarray(0, tableBytes), bundle.subarray(2 * tableBytes)]));
  });
  assert.ok(problems.includes('north clinic: the table for "read" is not the one the desk signed.'));
  assert.ok(problems.includes('south clinic: the table for "read" is not the one the desk signed.'));
});

test("a wrong signature is found", async () => {
  // The region's owner rewrites a desk's statement and makes everything else fit it.
  const reworded = await tamper((site) => {
    clinics.write(`${site}/north/desk.json`, { ...clinics.json(site, "north/desk.json"), statement: "We are the best clinic." });
    repack(site);
  });
  assert.deepEqual(reworded.problems, ["north clinic: the signature on desk.json does not fit. Somebody changed the file, or signed it with another key."]);

  const signedByAnother = await tamper(async (site) => {
    await resign(site, "north", clinics.json("west/desk.private.json").sign.private);
    repack(site);
  });
  assert.match(signedByAnother.problems[0], /^north clinic: the signature on desk\.json does not fit/);
  assert.equal(signedByAnother.problems.length, 1);
});

test("figures of its own that a desk did not sign are found", async () => {
  const { problems } = await tamper((site) => {
    const own = clinics.json(site, "west/own.json");
    own.figures.read.of100 = 99;
    clinics.write(`${site}/west/own.json`, own);
  });
  assert.deepEqual(problems, ["west clinic: own.json is not the one the desk signed."]);
});

test("a desk that signs a wrong table itself is noticed, because nothing cancels", async () => {
  const { problems } = await tamper(async (site) => {
    const numbers = fromTableFile(new Uint8Array(clinics.read(table(site, "west"))));
    clinics.write(table(site, "west"), toTableFile(numbers.reverse()));
    await resign(site, "west", clinics.json("west/desk.private.json").sign.private);
    repack(site);
  });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^"read": the sum makes no sense, so the random numbers did not cancel/);
});

test("a desk that forgot to hide its counts is named", async () => {
  const { problems } = await tamper(async (site) => {
    for (const id of ["read", "steps", "infection"]) {
      const cells = clinics.read(table(site, "west", id)).length / 2;
      clinics.write(table(site, "west", id), toTableFile(Array.from({ length: cells }, (_, i) => i % 9)));
    }
    await resign(site, "west", clinics.json("west/desk.private.json").sign.private);
    repack(site);
  });
  assert.ok(problems.includes("west clinic: its numbers do not look random, so its counts may be readable."));
});

test("a desk that published under another list of desks is named", async () => {
  clinics.roster("second.json");
  for (const clinic of CLINICS) clinics.must(...clinics.publishing(clinic, { roster: "second.json", site: "second" }));
  const { problems } = await tamper((site) => {
    cpSync(clinics.at("second/south"), clinics.at(site, "south"), { recursive: true });
    repack(site);
  });
  assert.ok(problems.includes("south clinic: desk.json was signed for another list of desks."));
  assert.ok(problems.some((problem) => /the sum makes no sense/.test(problem)));
});

test("a list of desks that can't hide each other is a problem in itself", async () => {
  const relist = (desks) => tamper((site) => {
    const region = clinics.json(site, "region.json");
    clinics.write(`${site}/region.json`, { ...region, desks: desks(region.desks) });
  });
  const two = await relist((desks) => desks.slice(1));
  assert.deepEqual([two.status, two.problems.length], [1, 1]);
  assert.match(two.problems[0], /^A region needs at least 3 desks, and this list has 2\./);
  const twice = await relist(([first, second]) => [first, first, second]);
  assert.match(twice.problems[0], /^north clinic and north clinic have the same code\./);
});

test("missing and mangled files are named, and nothing breaks", async () => {
  const missing = await tamper((site) => {
    clinics.drop(`${site}/south/desk.json`);
    clinics.drop(`${site}/bundles/steps.bin`);
  });
  assert.ok(missing.problems.some((problem) => /^south clinic: south\/desk\.json is not there/.test(problem)));
  assert.ok(missing.problems.some((problem) => /^"steps": bundles\/steps\.bin is not there/.test(problem)));

  const page = "<!doctype html><title>Welcome</title>";
  const mangled = await tamper((site) => {
    clinics.write(`${site}/north/desk.json`, page);
    clinics.write(`${site}/bundles/read.bin`, page);
  });
  assert.ok(mangled.problems.includes("north clinic: desk.json is not valid JSON. It may be cut short, or not the file you meant."));
  assert.ok(mangled.problems.includes('"read": the bundle has the wrong length.'));

  for (const content of [page, "{}", '{"format":"outcome-desk/1"}', '{"format":"outcome-desk/9"}', ""]) {
    const { status, problems } = await tamper((site) => clinics.write(`${site}/region.json`, content));
    assert.equal(status, 1);
    assert.match(problems[0], /^region\.json /);
  }
});

test("another catalogue is noticed", async () => {
  const { problems } = await tamper((site) => {
    const catalogue = clinics.json(site, "catalogue.json");
    catalogue.questions[0].counted = ["not at all"];
    clinics.write(`${site}/catalogue.json`, catalogue);
  });
  assert.deepEqual(problems, ["catalogue.json is not the one the desks agreed on, so their tables can't be read with it."]);
});

test("a region with noise passes, says so, and gives no figures of single desks", () => {
  const noisy = new Clinics().publishAll({ noise: 4 });
  try {
    const out = noisy.must("verify", "site");
    assert.match(out, /By agreement every total carries noise, about 4 people in each cell/);
    assert.match(noisy.run(...noisy.publishing("north", { list: null })).problem, /Totals: +with noise of 4 people in each cell/);
    assert.equal(noisy.json("site/north/own.json").figures, null);
    assert.match(noisy.must("combine", "site", "--question", "infection"), /with noise/);
  } finally {
    noisy.remove();
  }
});
