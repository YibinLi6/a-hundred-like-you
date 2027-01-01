// The page's counting on a small region from the kit's example, where noise can be tried, and desks that
// don't keep to the rules. The clinics are made up, so none of this needs records from NHS England.

import assert from "node:assert/strict";
import { cpSync } from "node:fs";
import { after, before, test } from "node:test";
import { answerFrom } from "../../kit/lib/answer.js";
import { FORMAT } from "../../kit/lib/region.js";
import { Count, widened } from "../../shared/count/count.js";
import { sayOwn } from "../../shared/count/say.js";
import { Clinics, sha256 } from "../kit/clinics.mjs";

let noisy, exact;
before(() => {
  noisy = new Clinics().publishAll({ noise: 8, "own-figures": true });
  exact = new Clinics().publishAll({ "own-figures": true });
});
after(() => {
  for (const clinics of [noisy, exact]) clinics?.remove();
});

/** The counting as a page opens it, for the region in the folder `site`. `times` puts it into the list more than once. */
function open(clinics, site = "site", times = 1) {
  const { id, name, noise, epoch, catalogue, bundles, desks } = clinics.json(site, "region.json");
  const listed = {
    id,
    name,
    noise,
    epoch,
    origin: "http://eyes.test",
    desks: desks.length,
    sha256: sha256(clinics.read(site, "region.json")),
    bundles: Object.fromEntries(Object.entries(bundles).map(([question, { bin }]) => [question, bin])),
  };
  const hospitals = JSON.stringify(desks.map(({ code, name }) => ({ code, name, region: `${id}-0` })));
  const main = {
    "/epoch.json": JSON.stringify({
      format: FORMAT,
      catalogue,
      desks: sha256(hospitals),
      regions: Array.from({ length: times }, (_, i) => ({ ...listed, id: `${id}-${i}` })),
    }),
    "/desks.json": hospitals,
    "/catalogue/catalogue.json": clinics.read(site, "catalogue.json"),
  };
  const fetch = async (address) => {
    const { hostname, pathname } = new URL(address);
    return new Response(
      hostname === "main.test" ? main[pathname] : clinics.read(site, ...pathname.split("/").slice(1)),
    );
  };
  return Count.open({ base: "http://main.test/", fetch });
}

test("noise makes the likely range wider, just as for the kit's own command, and the change from year to year comes on top", async () => {
  const about = { now: "not at all" },
    count = await open(noisy),
    { layout, counts } = await count.table("read");
  const all = ({ everyone, steps }) => [everyone, ...steps],
    byKit = all(answerFrom(layout, counts, about, 8)),
    [everyone] = byKit;
  const printed = noisy
    .must("combine", "site", "--question", "read", "--with", "now=not at all")
    .matchAll(/(\d+) of ([\d,]+) people +likely range (\d+) to (\d+)/g);
  assert.deepEqual(
    byKit.map(({ can, people, low, high }) => [can, people, Math.floor(low * 100), Math.ceil(high * 100)]),
    [...printed].map(([, ...numbers]) => numbers.map(Number)),
  );
  assert.deepEqual(
    all(count.answer("read", about)),
    byKit.map((step) => widened(step, "read")),
  );
  const without = answerFrom(layout, counts).everyone,
    width = ({ low, high }) => high - low;
  assert.ok(width(everyone) > width(without)); // Not each end by itself: the noise may take the share to 100 of 100, and the range ends there.
});

test("the noise of several regions adds up, though less than the people do", async () => {
  const count = await open(noisy, "site", 3),
    { layout, counts } = await count.table("read");
  const { low, high } = widened(answerFrom(layout, counts, {}, 8 * Math.sqrt(3)).everyone, "read"),
    { everyone } = count.answer("read");
  assert.deepEqual([everyone.low, everyone.high], [low, high]);
});

test("the people of each region are the group's people, with noise as well", async () => {
  const count = await open(noisy, "site", 3);
  for (const id of ["read", "steps"]) {
    await count.table(id);
    for (const about of [
      {},
      { now: "not at all" },
      { conditions: "0" },
      { now: "easily", conditions: "2+", drives: "no" },
    ]) {
      const { everyone, steps, chosen } = count.answer(id, about),
        byRegion = count.byRegion(id, about);
      assert.deepEqual(
        [byRegion.length, byRegion.reduce((sum, { people }) => sum + people, 0)],
        [3, (steps[chosen] ?? everyone).people],
        `${id}, ${JSON.stringify(about)}`,
      );
    }
  }
});

test("better, the same and worse are sums of cells, with noise as well, and never below zero", async () => {
  const count = await open(noisy);
  const conditions = ["0", "1", "2+"],
    levels = 5;
  for (const id of ["read", "steps"]) {
    const { layout, counts } = await count.table(id),
      others = layout.traits[1].bins;
    for (const about of [
      {},
      { now: "not at all" },
      ...conditions.map((some) => ({ conditions: some })),
      { drives: "yes" },
      { drives: "no", now: "not at all" },
    ]) {
      const { everyone, steps, chosen } = count.answer(id, about),
        { match } = steps[chosen] ?? everyone;
      const sums = { worse: 0, same: 0, better: 0 };
      counts.forEach((people, cell) => {
        const after = cell % levels,
          other = others[Math.floor(cell / levels) % others.length],
          before = Math.floor(cell / levels / others.length);
        if (
          before === levels ||
          (match.now && layout.levels[before] !== match.now) ||
          (match[layout.traits[1].name] ?? other) !== other
        )
          return;
        sums[["worse", "same", "better"][Math.sign(after - before) + 1]] += people;
      });
      for (const some of Object.keys(sums)) sums[some] = Math.max(0, sums[some]);
      assert.deepEqual(
        count.change(id, about),
        { people: sums.worse + sums.same + sums.better, ...sums },
        `${id}, ${JSON.stringify(about)}`,
      );
    }
  }
});

test("without the answer before, nobody can say who got better, and nothing is guessed", async () => {
  const count = await open(exact);
  await count.table("infection");
  assert.equal(count.change("infection"), null);
  assert.throws(() => count.change("read"), /Call table\("read"\)/);
});

test("a hospital's own figure counts only with the signature of its desk, even if every hash fits", async () => {
  const count = await open(exact),
    { figures } = exact.json("site/north/own.json");
  assert.deepEqual((await count.own("NORTH", "read")).figure, figures.read);

  // Whoever packs a region can write what they like, and let every list name it. Only sign it they can't.
  cpSync(exact.at("site"), exact.at("forged"), { recursive: true });
  exact.write("forged/north/own.json", {
    ...exact.json("site/north/own.json"),
    figures: { ...figures, read: { people: 500, of100: 99 } },
  });
  await exact.resign("forged", "north", { key: exact.json("west/desk.private.json").sign.private });
  exact.repack("forged");
  const forged = await open(exact, "forged");
  assert.deepEqual(await forged.own("NORTH", "read"), {
    code: "NORTH",
    name: "north clinic",
    url: "http://eyes.test/north/",
    ok: false,
    reason: "changed",
  });
  assert.ok((await forged.own("SOUTH", "read")).ok);
});

test("a statement that a desk signed for another list counts for nothing here", async () => {
  cpSync(exact.at("site"), exact.at("older"), { recursive: true });
  await exact.resign("older", "north", { epoch: "last-year.0123456789abcdef0123456789abcdef" });
  exact.repack("older");
  const older = await open(exact, "older"),
    { ok, reason } = await older.own("NORTH", "read");
  assert.deepEqual([ok, reason], [false, "changed"]);
  assert.ok((await older.own("SOUTH", "read")).ok);
});

test("a blurred figure is told with how far it can be off, and a missing one never as one of fewer than 30 people", async () => {
  const { read } = noisy.json("site/north/own.json").figures,
    asked = { ...noisy.json("catalogue.json").questions[0], joint: "knee" };
  const own = await (await open(noisy)).own("NORTH", "read");
  assert.deepEqual(own.figure, read);
  assert.ok(
    sayOwn(asked, own).sentence.endsWith(
      `. Give or take ${read.giveOrTake}. This hospital blurs its figures a little, so that nobody can be picked out.`,
    ),
  );

  // This one had fewer answers, or more noise. It can be a good many more than 30 people all the same.
  cpSync(noisy.at("site"), noisy.at("without"), { recursive: true });
  const { figures, ...rest } = noisy.json("site/north/own.json");
  delete figures.read;
  noisy.write("without/north/own.json", { ...rest, figures });
  await noisy.resign("without", "north");
  noisy.repack("without");
  const missing = await (await open(noisy, "without")).own("NORTH", "read");
  assert.deepEqual([missing.ok, missing.figure, missing.fewerThan], [true, null, 130]);
  assert.match(
    sayOwn(asked, missing).aloud,
    /^Fewer than 130 people operated on at north clinic answered this\. That is too few to say something fair\./,
  );
});

test("a figure that a desk holds back is missing like one about too few people, and the total has everybody", async () => {
  const count = await open(exact),
    infections = ["north", "south", "west"].map((clinic) => exact.json("site", clinic, "own.json").heldBack.infection);
  assert.deepEqual(
    infections.map(({ few }) => few),
    ["counted", "counted", "counted"],
    "five or fewer at each of them",
  );
  assert.deepEqual(await count.own("NORTH", "infection"), {
    code: "NORTH",
    name: "north clinic",
    url: "http://eyes.test/north/",
    ok: true,
    figure: null,
  });
  await count.table("infection");
  const { people, can } = count.answer("infection").everyone;
  assert.deepEqual([people, can], [296, 6]);
});

test("a region whose random numbers don't cancel is left out, although every hash fits", async () => {
  const clinics = new Clinics().publishAll();
  try {
    clinics.write(
      "site/west/tables/read.bin",
      crypto.getRandomValues(new Uint8Array(clinics.read("site/west/tables/read.bin").length)),
    );
    await clinics.resign("site", "west");
    clinics.repack("site");
    const count = await open(clinics);
    await count.table("read");
    const { regions, everyone } = count.answer("read");
    assert.deepEqual(
      [regions.leftOut.map(({ reason }) => reason), everyone.people],
      [["nonsense"], 0],
      "nobody changed what it published",
    );
    assert.deepEqual(count.change("read"), { people: 0, better: 0, same: 0, worse: 0 });
    await count.table("steps");
    assert.equal(count.answer("steps").regions.answered, 1, "its other tables are sound");
    assert.equal(
      count.answer("steps").regions.compared,
      false,
      "and with nobody to compare it with, it doesn't look as if it had been compared",
    );
  } finally {
    clinics.remove();
  }
});
