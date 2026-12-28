// A hospital desk that lies before it publishes anything. So every hash fits, and its own signature is right. The
// clinics are made up, in the kit's example region, and nothing here needs records from NHS England.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fromTableFile, toTableFile } from "../../kit/lib/bytes.js";
import { FORMAT } from "../../kit/lib/region.js";
import { Count } from "../../shared/count/count.js";
import { Clinics, sha256 } from "../kit/clinics.mjs";

const TABLE = "site/west/tables/read.bin";
let clinics, honest;

/** The counting as a page opens it, for the region that the clinics have published together. */
async function counted() {
  const { id, name, noise, epoch, catalogue, bundles, desks } = clinics.json("site", "region.json");
  const listed = {
    id,
    name,
    noise,
    epoch,
    origin: "http://eyes.test",
    desks: desks.length,
    sha256: sha256(clinics.read("site", "region.json")),
    bundles: Object.fromEntries(Object.entries(bundles).map(([question, { bin }]) => [question, bin])),
  };
  const hospitals = JSON.stringify(desks.map(({ code, name: called }) => ({ code, name: called, region: id })));
  const main = {
    "/epoch.json": JSON.stringify({ format: FORMAT, catalogue, desks: sha256(hospitals), regions: [listed] }),
    "/desks.json": hospitals,
    "/catalogue/catalogue.json": clinics.read("site", "catalogue.json"),
  };
  const count = await Count.open({
    base: "http://main.test/",
    fetch: async (address) => {
      const { hostname, pathname } = new URL(address);
      return new Response(
        hostname === "main.test" ? main[pathname] : clinics.read("site", ...pathname.split("/").slice(1)),
      );
    },
  });
  const { layout } = await count.table("read"),
    { regions, everyone } = count.answer("read");
  return { layout, regions, everyone, north: await count.own("NORTH", "read") };
}

/** The same once one clinic has changed its table and signed it like any other. */
async function lyingWith(change) {
  const kept = Buffer.from(clinics.read(TABLE)),
    numbers = [...fromTableFile(kept)];
  const publish = async (bytes) => {
    clinics.write(TABLE, Buffer.from(bytes));
    await clinics.resign("site", "west");
    clinics.repack("site");
  };
  await publish(toTableFile(change(numbers).map((number) => ((number % 65_536) + 65_536) % 65_536)));
  try {
    return await counted();
  } finally {
    await publish(kept);
  }
}

before(async () => {
  clinics = new Clinics().publishAll({ "own-figures": true });
  honest = await counted();
});
after(() => clinics?.remove());

test("random numbers, too many people taken away or an empty table leave the region out, and no figure is shown", async () => {
  for (const [what, change] of Object.entries({
    "random numbers": (numbers) => numbers.map((_, i) => (i * 40_503) % 65_536),
    "people taken away": (numbers) => numbers.map((number) => number - 500),
    "nothing but zeros": (numbers) => numbers.map(() => 0),
  })) {
    const { regions, everyone } = await lyingWith(change);
    assert.deepEqual(
      [regions.answered, regions.leftOut.map(({ reason }) => reason), everyone.people],
      [0, ["nonsense"], 0],
      what,
    );
  }
});

test("it can't change what another hospital says of itself", async () => {
  const { north } = await lyingWith((numbers) => numbers.map((number) => number + 100));
  assert.deepEqual(north, honest.north);
});

// The price of adding up hidden tables: nobody can see one hospital's part, so nobody can see that it is made up.
// review/red-team.md says what would find it.
test("patients it makes up are counted like all others, and nothing on the page shows it", async () => {
  const best = honest.layout.levels.length - 1,
    inHundred = ({ can, people }) => Math.round((100 * can) / people);
  const { regions, everyone } = await lyingWith((numbers) =>
    numbers.map((number, cell) => (cell === best ? number + 9000 : number)),
  );
  assert.deepEqual([regions.answered, everyone.people], [1, honest.everyone.people + 9000]);
  assert.ok(
    inHundred(honest.everyone) < 90 && inHundred(everyone) > 95,
    `${inHundred(honest.everyone)} of 100 became ${inHundred(everyone)}`,
  );
});
