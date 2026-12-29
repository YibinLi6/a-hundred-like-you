// What a stranger finds out when a region was tampered with, from its public files alone.

import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cpSync, mkdirSync } from "node:fs";
import { after, before, test } from "node:test";
import { fromTableFile, toTableFile } from "../../kit/lib/bytes.js";
import { addressOf, serveSite } from "../../tools/serve.mjs";
import { quiet } from "../programs.mjs";
import { CLINICS, Clinics, sha256 } from "./clinics.mjs";

let clinics;
before(() => {
  clinics = new Clinics().publishAll({ "own-figures": true });
});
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

/** Runs a command that reads from a server of these tests. This process has to stay free to answer, so it can't wait for it. */
const run = (...args) =>
  new Promise((resolve) => {
    execFile(process.execPath, ["kit/desk.mjs", ...args], { env: quiet() }, (error, stdout, stderr) =>
      resolve({ status: error?.code ?? 0, stdout, stderr }),
    );
  });

test("a sound region passes, from a folder and from the web", async () => {
  const { status, problems, out } = await tamper(() => {});
  assert.deepEqual([status, problems], [0, []]);
  assert.equal(out.match(/^ {2}ok /gm).length, 6);

  const server = await serveSite(clinics.at("site"), 0);
  try {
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

// The page of such a site counts with what epoch.json says, and with the site's own catalogue. It never sees region.json.
test("a site's own list has to say the same about a region as the region's, and its catalogue has to be the one", async () => {
  mkdirSync(clinics.at("front/catalogue"), { recursive: true });
  const servers = [await serveSite(clinics.at("site"), 0)],
    { id, name, noise, epoch, catalogue, bundles, desks } = clinics.json("site/region.json");
  const listed = {
    id,
    name,
    noise,
    epoch,
    origin: addressOf(servers[0]),
    desks: desks.length,
    sha256: sha256(clinics.read("site/region.json")),
    bundles: Object.fromEntries(Object.entries(bundles).map(([question, { bin }]) => [question, bin])),
  };
  const texts = clinics.json("catalogue.json");
  const verify = async (changes, questions = texts) => {
    clinics.write("front/epoch.json", { format: "outcome-desk/1", catalogue, regions: [{ ...listed, ...changes }] });
    clinics.write("front/catalogue/catalogue.json", questions);
    return run("verify", addressOf(servers[1]));
  };
  servers.push(await serveSite(clinics.at("front"), 0));
  try {
    const sound = await verify({});
    assert.deepEqual(
      [sound.status, /ok +The site's epoch\.json says the same/.test(sound.stdout)],
      [0, true],
      sound.stderr,
    );
    for (const [what, changes] of [
      ["noise", { noise: 5 }],
      ["desks", { desks: desks.length + 1 }],
      ["read", { bundles: { ...listed.bundles, read: listed.bundles.infection } }],
    ]) {
      const { status, stdout } = await verify(changes);
      assert.equal(status, 1, what);
      assert.match(stdout, new RegExp(`PROBLEM .*epoch\\.json says something else .*: "${what}"`));
    }
    const [first, ...others] = texts.questions,
      turned = { ...texts, questions: [{ ...first, counted: [first.levels[0]], others: undefined }, ...others] };
    const { status, stderr } = await verify({}, turned);
    assert.deepEqual([status, /is not the one that its epoch\.json names/.test(stderr)], [1, true], stderr);
  } finally {
    for (const server of servers) {
      server.closeAllConnections();
      server.close();
    }
  }
});

test("a changed table is found, wherever it was changed", async () => {
  const inFolder = await tamper((site) =>
    clinics.write(table(site, "south"), flip(clinics.read(table(site, "south")), 7)),
  );
  assert.deepEqual(
    [inFolder.status, inFolder.problems],
    [1, ["south clinic: tables/read.bin is not the one the desk signed."]],
  );

  const inBundle = await tamper((site) =>
    clinics.write(`${site}/bundles/read.bin`, flip(clinics.read(site, "bundles/read.bin"), tableBytes + 7)),
  );
  assert.deepEqual(inBundle.problems, [
    '"read": the bundle is not the one the region\'s list names.',
    'south clinic: the table for "read" is not the one the desk signed.',
  ]);
});

test("two desks swapped in a bundle are both named", async () => {
  const { problems } = await tamper((site) => {
    const bundle = clinics.read(site, "bundles/read.bin");
    clinics.write(
      `${site}/bundles/read.bin`,
      Buffer.concat([
        bundle.subarray(tableBytes, 2 * tableBytes),
        bundle.subarray(0, tableBytes),
        bundle.subarray(2 * tableBytes),
      ]),
    );
  });
  assert.ok(problems.includes('north clinic: the table for "read" is not the one the desk signed.'));
  assert.ok(problems.includes('south clinic: the table for "read" is not the one the desk signed.'));
});

test("a wrong signature is found", async () => {
  // The region's owner rewrites a desk's statement and makes everything else fit it.
  const reworded = await tamper((site) => {
    clinics.write(`${site}/north/desk.json`, {
      ...clinics.json(site, "north/desk.json"),
      statement: "We are the best clinic.",
    });
    clinics.repack(site);
  });
  assert.deepEqual(reworded.problems, [
    "north clinic: the signature on desk.json does not fit. Somebody changed the file, or signed it with another key.",
  ]);

  const signedByAnother = await tamper(async (site) => {
    await clinics.resign(site, "north", { key: clinics.json("west/desk.private.json").sign.private });
    clinics.repack(site);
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

test("a file that no desk signed has to be the one the region's list names", async () => {
  const withMore = (change = () => {}) =>
    tamper((site) => {
      const region = clinics.json(site, "region.json");
      for (const desk of region.desks) {
        const file = `${clinics.folderOf(site, desk)}/usual.json`;
        clinics.write(file, { usual: 50 });
        desk.extra = { "usual.json": sha256(clinics.read(file)) };
      }
      change(site, region);
      clinics.write(`${site}/region.json`, region);
    });
  const sound = await withMore();
  assert.deepEqual([sound.status, sound.problems], [0, []]);
  assert.match(
    sound.out,
    /^ {2}ok +3 more files in the desks' folders are the ones the region's list names\. No desk signed them\.$/m,
  );

  const wrong = await withMore((site) => {
    clinics.write(`${site}/south/usual.json`, { usual: 90 });
    clinics.drop(`${site}/west/usual.json`);
  });
  assert.deepEqual([wrong.status, wrong.problems.length], [1, 2]);
  assert.equal(wrong.problems[0], "south clinic: usual.json is not the one the region's list names.");
  assert.match(wrong.problems[1], /^west clinic: west\/usual\.json is not there/);

  // Nobody gets sent to look at other files than those in the desk's folder.
  const elsewhere = await withMore((site, { desks: [north] }) => {
    north.extra = { "../../roster.json": north.sha256 };
  });
  assert.deepEqual([elsewhere.status, elsewhere.problems.length], [1, 1]);
  assert.match(
    elsewhere.problems[0],
    /^The entry of north clinic in region\.json says "file": "\.\.\/\.\.\/roster\.json"\. That has to be the name of a file in the desk's folder/,
  );
});

test("a statement that says something else than the list, and figures that are none, are found", async () => {
  const otherwise = await tamper(async (site) => {
    await clinics.resign(site, "north", { noise: 5 });
    await clinics.resign(site, "west", { name: "The very best clinic" });
    clinics.repack(site);
  });
  assert.deepEqual(otherwise.problems.sort(), [
    "north clinic: desk.json was signed for another list of desks.",
    "west clinic: desk.json was signed for another list of desks.",
  ]);

  // With "many" people, no sum could ever be too large or too small.
  for (const figures of [
    undefined,
    [1],
    { read: null },
    { read: { people: "many", of100: 50 } },
    { read: { people: 40, of100: 150 } },
  ]) {
    const { status, problems } = await tamper(async (site) => {
      clinics.write(`${site}/south/own.json`, { ...clinics.json(site, "south/own.json"), figures });
      await clinics.resign(site, "south");
      clinics.repack(site);
    });
    assert.deepEqual(
      [status, problems[0]],
      [1, "south clinic: own.json holds something else than figures. Do not use this file. Ask for a new one."],
    );
  }
});

test("a desk that signs a wrong table itself is noticed, because nothing cancels", async () => {
  const { problems } = await tamper(async (site) => {
    const numbers = fromTableFile(new Uint8Array(clinics.read(table(site, "west"))));
    clinics.write(table(site, "west"), toTableFile(numbers.reverse()));
    await clinics.resign(site, "west");
    clinics.repack(site);
  });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /^"read": the sum makes no sense, so the random numbers did not cancel/);
  // Every hash fits, so whoever only adds up has to notice it by the sum, too.
  const { status, out } = clinics.run("combine", "tampered", "--question", "read");
  assert.match(out, /^Left out: tampered: The sum for "read" makes no sense, so the random numbers did not cancel\./);
  assert.equal(status, 1);
});

test("a desk that forgot to hide its counts is named", async () => {
  const { problems } = await tamper(async (site) => {
    for (const id of ["read", "steps", "infection"]) {
      const cells = clinics.read(table(site, "west", id)).length / 2;
      clinics.write(table(site, "west", id), toTableFile(Array.from({ length: cells }, (_, i) => i % 9)));
    }
    await clinics.resign(site, "west");
    clinics.repack(site);
  });
  assert.ok(problems.includes("west clinic: its numbers do not look random, so its counts may be readable."));
});

test("a desk that published under another list of desks is named", async () => {
  clinics.roster("second.json");
  for (const clinic of CLINICS)
    clinics.must(...clinics.publishing(clinic, { roster: "second.json", site: "second", "own-figures": true }));
  const { problems } = await tamper((site) => {
    cpSync(clinics.at("second/south"), clinics.at(site, "south"), { recursive: true });
    clinics.repack(site);
  });
  assert.ok(problems.includes("south clinic: desk.json was signed for another list of desks."));
  assert.ok(problems.some((problem) => /the sum makes no sense/.test(problem)));
});

test("a list of desks that can't hide each other is a problem in itself", async () => {
  const relist = (desks) =>
    tamper((site) => {
      const region = clinics.json(site, "region.json");
      clinics.write(`${site}/region.json`, { ...region, desks: desks(region.desks) });
    });
  const two = await relist((desks) => desks.slice(1));
  assert.deepEqual([two.status, two.problems.length], [1, 1]);
  assert.match(two.problems[0], /^A region needs at least 3 desks, and this list has 2\./);
  const twice = await relist(([first, second]) => [first, first, second]);
  assert.match(twice.problems[0], /^north clinic \(NORTH\) and north clinic \(NORTH\) have the same code\./);
});

test("where a table has few cells and no desk gives figures, it says what nobody can tell", async () => {
  // Random numbers in two cells can look like counts. So can these, which are far larger than those of three clinics.
  const { status, out } = await tamper(async (site) => {
    for (const clinic of CLINICS)
      clinics.write(`${site}/${clinic}/own.json`, { ...clinics.json(site, clinic, "own.json"), figures: null });
    const numbers = fromTableFile(new Uint8Array(clinics.read(table(site, "west", "infection"))));
    clinics.write(table(site, "west", "infection"), toTableFile(numbers.map((number) => number + 20_000)));
    for (const clinic of CLINICS) await clinics.resign(site, clinic);
    clinics.repack(site);
  });
  assert.equal(status, 0);
  assert.match(
    out,
    /^ {2}note +"infection": with so few cells and such large counts, nobody can tell for sure that no random numbers are left\.$/m,
  );
  assert.doesNotMatch(clinics.must("verify", "site"), /^ {2}note/m);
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
  assert.ok(
    mangled.problems.includes(
      "north clinic: desk.json is not valid JSON. It may be cut short, or not the file you meant.",
    ),
  );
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
    delete catalogue.questions[0].others; // they would not fit any more, which is noticed before anything else
    clinics.write(`${site}/catalogue.json`, catalogue);
  });
  assert.deepEqual(problems, [
    "catalogue.json is not the one the desks agreed on, so their tables can't be read with it.",
  ]);
});

test("a region with noise passes, says so, and gives no figures of single desks", () => {
  const noisy = new Clinics().publishAll({ noise: 4 });
  try {
    const out = noisy.must("verify", "site");
    assert.match(out, /By agreement every total carries noise, about 4 people in each cell/);
    noisy.roster("next.json", "--noise", "4");
    assert.match(
      noisy.run(...noisy.publishing("north", { roster: "next.json", list: null, site: "next" })).problem,
      /Totals: +with noise of 4 people in each cell/,
    );
    assert.equal(noisy.json("site/north/own.json").figures, null);
    assert.match(noisy.must("combine", "site", "--question", "infection"), /with noise/);
  } finally {
    noisy.remove();
  }
});
