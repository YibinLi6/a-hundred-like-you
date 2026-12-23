// The page's counting on a small region from the kit's example, where noise can be tried, and desks that
// don't keep to the rules. The clinics are made up, so none of this needs records from NHS England.

import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { answerFrom } from "../../kit/lib/answer.js";
import { FORMAT } from "../../kit/lib/region.js";
import { Count } from "../../shared/count/count.js";
import { Clinics, sha256 } from "../kit/clinics.mjs";

let noisy, exact;
before(() => {
  noisy = new Clinics().publishAll({ noise: 8 });
  exact = new Clinics().publishAll({ "own-figures": true });
});
after(() => { for (const clinics of [noisy, exact]) clinics?.remove(); });

/** The counting as a page opens it, for the region in the folder `site`. `times` puts it into the list more than once. */
function open(clinics, site = "site", times = 1) {
  const { id, name, noise, epoch, catalogue, bundles, desks } = clinics.json(site, "region.json");
  const listed = {
    id, name, noise, epoch, origin: "http://eyes.test", desks: desks.length, sha256: sha256(clinics.read(site, "region.json")),
    bundles: Object.fromEntries(Object.entries(bundles).map(([question, { bin }]) => [question, bin])),
  };
  const hospitals = JSON.stringify(desks.map(({ code, name }) => ({ code, name, region: `${id}-0` })));
  const main = {
    "/epoch.json": JSON.stringify({ format: FORMAT, catalogue, desks: sha256(hospitals), regions: Array.from({ length: times }, (_, i) => ({ ...listed, id: `${id}-${i}` })) }),
    "/desks.json": hospitals,
    "/catalogue/catalogue.json": clinics.read(site, "catalogue.json"),
  };
  const fetch = async (address) => {
    const { hostname, pathname } = new URL(address);
    return new Response(hostname === "main.test" ? main[pathname] : clinics.read(site, ...pathname.split("/").slice(1)));
  };
  return Count.open({ base: "http://main.test/", fetch });
}

test("noise makes the likely range wider, just as for the kit's own command", async () => {
  const about = { now: "not at all" }, count = await open(noisy), { layout, counts } = await count.table("read");
  const { everyone, steps } = count.answer("read", about);
  const printed = noisy.must("combine", "site", "--question", "read", "--with", "now=not at all").matchAll(/(\d+) of ([\d,]+) people +likely range (\d+) to (\d+)/g);
  assert.deepEqual([everyone, ...steps].map(({ can, people, low, high }) => [can, people, Math.floor(low * 100), Math.ceil(high * 100)]), [...printed].map(([, ...numbers]) => numbers.map(Number)));
  const without = answerFrom(layout, counts).everyone;
  assert.ok(everyone.low < without.low && everyone.high > without.high);
});

test("the noise of several regions adds up, though less than the people do", async () => {
  const count = await open(noisy, "site", 3), { layout, counts } = await count.table("read");
  const { low, high } = answerFrom(layout, counts, {}, 8 * Math.sqrt(3)).everyone, { everyone } = count.answer("read");
  assert.deepEqual([everyone.low, everyone.high], [low, high]);
});

test("a region whose random numbers don't cancel is left out, although every hash fits", async () => {
  const clinics = new Clinics().publishAll();
  try {
    clinics.write("site/west/tables/read.bin", crypto.getRandomValues(new Uint8Array(clinics.read("site/west/tables/read.bin").length)));
    await clinics.resign("site", "west");
    clinics.repack("site");
    const count = await open(clinics);
    await count.table("read");
    const { regions, everyone } = count.answer("read");
    assert.deepEqual([regions.leftOut.map(({ reason }) => reason), everyone.people], [["changed"], 0]);
    await count.table("steps");
    assert.equal(count.answer("steps").regions.answered, 1, "its other tables are sound");
  } finally {
    clinics.remove();
  }
});
