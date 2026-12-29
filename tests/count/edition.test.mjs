// We put new files online while a page is open. It has the old epoch.json, and the regions send new files.

import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import { catalogueHash } from "../../kit/lib/catalogue.js";
import { Count } from "../../shared/count/count.js";
import { sayAnswer } from "../../shared/count/say.js";
import { NEEDS_DATA } from "../needs.mjs";
import { USUAL, World } from "./world.mjs";

const skip = NEEDS_DATA;
const EPOCH = "http://main.test/epoch.json",
  CATALOGUE = "http://main.test/catalogue/catalogue.json";
const KNEEL = "knee-kneel";
const ALL = { now: "0", disability: "yes", sex: "woman" };

let world;
before(async () => {
  if (!skip) world = await World.open();
});
beforeEach(() => world?.repair());

const open = () => Count.open({ base: "http://main.test/", fetch: world.fetch });
const changing = (change) => (bytes) => {
  const file = JSON.parse(new TextDecoder().decode(bytes));
  return JSON.stringify(change(file) ?? file);
};
/** Another hash than the right one. */
const other = (hash) => [...hash].reverse().join("");
/** An epoch.json from before: it knows other files of these regions, and another list of hospitals. */
const older = (regions) =>
  changing((epoch) => {
    epoch.desks = other(epoch.desks);
    for (const region of epoch.regions.filter(({ id }) => !regions || regions.includes(id))) {
      region.sha256 = other(region.sha256);
      for (const id of Object.keys(region.bundles)) region.bundles[id] = other(region.bundles[id]);
    }
  });

/** A page that was opened with that epoch.json. Then we put the new files online. */
async function openBefore(epoch) {
  world.break(EPOCH, epoch);
  const count = await open();
  world.repair();
  return count;
}

test("a page that was open before goes on with the new files, and hears of each region once", { skip }, async () => {
  for (const regions of [undefined, ["london"]]) {
    const count = await openBefore(older(regions)),
      heard = [];
    await count.table(KNEEL, { onRegion: ({ id, ok }) => heard.push([id, ok]) });
    assert.deepEqual(heard.sort(), count.regions.map(({ id }) => [id, true]).sort());
    const {
      steps,
      chosen,
      regions: { answered },
    } = count.answer(KNEEL, ALL);
    assert.deepEqual([answered, steps[chosen].people], [9, 10068]);
    assert.deepEqual(world.afresh, [EPOCH], "epoch.json is read once more, and not from what the browser has kept");

    await count.table("knee-stairs");
    assert.deepEqual(world.afresh, [EPOCH], "now it fits");
  }
});

test("a region that was out and is in with the new files is told a second time", { skip }, async () => {
  const count = await openBefore(older()),
    heard = [];
  world.break(`http://london.test/bundles/${KNEEL}.bin`, (bytes) => {
    world.repair(); // only the first time
    throw new TypeError(`no network, and none of these ${bytes.length} bytes`);
  });
  await count.table(KNEEL, { onRegion: ({ id, ok }) => id === "london" && heard.push(ok) });
  assert.deepEqual(heard, [false, true]);
});

test("once the page has the new files, no table of the old ones stays beside them", { skip }, async () => {
  const people = async (count) => (await count.table(KNEEL, { again: false })).regions[0].people;
  const now = await (await open()).table(KNEEL),
    [region] = now.regions;
  // The edition before had one person more there, and another table for the stairs.
  await world.lie(region, KNEEL, region.counts.with(0, region.counts[0] + 1));
  const before = world.faults.get(EPOCH);
  world.break(EPOCH, (bytes) =>
    changing((epoch) => {
      const { bundles } = epoch.regions[0];
      bundles["knee-stairs"] = other(bundles["knee-stairs"]);
    })(before(bytes)),
  );
  const count = await open();
  assert.equal(await people(count), region.people + 1);
  world.repair();
  await count.table("knee-stairs");
  assert.equal(await people(count), region.people);
  world.asked.length = 0;
  assert.equal(await people(count), region.people);
  assert.deepEqual(world.asked, [], "and then nobody is asked again");
});

test("so do the hospitals", { skip }, async () => {
  assert.equal((await (await openBefore(older())).desks()).length, 256);
  assert.equal((await (await openBefore(older())).own("RRF", KNEEL)).ok, true);
  const count = await openBefore(older());
  const [own, usual] = await Promise.all([count.own("RRF", KNEEL), count.usual("RRF", KNEEL)]);
  assert.deepEqual([own.ok, usual], [true, { ok: true, figure: USUAL.RRF.figures[KNEEL] }]);
  assert.deepEqual(world.afresh, [EPOCH], "both wait for the same look at it");
});

test(
  "while the main site is still the old one, the new regions are left out, and asking again helps",
  { skip },
  async () => {
    const count = await openBefore(older(["london", "east"]));
    world.break(EPOCH, older(["london", "east"]));
    const heard = [];
    await count.table(KNEEL, { onRegion: ({ id, reason }) => reason && heard.push([id, reason]) });
    assert.deepEqual(heard, [
      ["east", "changed"],
      ["london", "changed"],
    ]);
    assert.match(
      sayAnswer(count.catalogue.questions[0], count.answer(KNEEL, ALL)).regions,
      /^The East of England is left out: its numbers are not the ones it published\. London is left out: .* The other seven regions answered\.$/,
    );

    world.break(EPOCH, "no network");
    await count.table(KNEEL);
    assert.equal(count.answer(KNEEL, ALL).regions.answered, 7);
    world.repair();
    await count.table(KNEEL);
    assert.equal(count.answer(KNEEL, ALL).regions.answered, 9);
  },
);

test("other words in the list of questions don't stop a page that has the old ones", { skip }, async () => {
  const openWith = async (change) => {
    world.break(CATALOGUE, changing(change));
    const hash = await catalogueHash(await (await world.fetch(CATALOGUE)).json());
    return openBefore((bytes) =>
      older()(
        new TextEncoder().encode(
          changing((epoch) => {
            epoch.catalogue = hash;
          })(bytes),
        ),
      ),
    );
  };
  const count = await openWith((catalogue) => {
    catalogue.questions[0].can = "could kneel down, in other words";
  });
  await count.table(KNEEL);
  const { regions, steps, chosen } = count.answer(KNEEL, ALL);
  assert.deepEqual([regions.answered, steps[chosen].people], [9, 10068]);
  assert.match(sayAnswer(count.catalogue.questions[0], count.answer(KNEEL, ALL)).sentence, /in other words/);

  // If the cells of a table stand for something else, the page would count wrongly. It has to be loaded again.
  const another = await openWith((catalogue) => {
    catalogue.questions[0].traits.reverse();
  });
  await another.table(KNEEL);
  const answer = another.answer(KNEEL, ALL);
  assert.equal(answer.regions.answered, 0);
  assert.equal(
    sayAnswer(another.catalogue.questions[0], answer).regions,
    "Our numbers may be changing right now, so none of them is used. Ask again in a minute, or load the page again.",
  );
});

test("a page that is opened at that very moment reads both files again before it gives up", { skip }, async () => {
  let old = true;
  world.break(CATALOGUE, (bytes) => {
    if (!old) return bytes;
    old = false;
    return changing((catalogue) => {
      catalogue.questions[0].can = "an older word";
    })(bytes);
  });
  assert.equal((await open()).regions.length, 9);
  assert.deepEqual(world.afresh.sort(), [CATALOGUE, EPOCH].sort());
});
