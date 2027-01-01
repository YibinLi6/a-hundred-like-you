// The hospitals' websites at addresses of their own: the page fetches each table from its hospital, and the region's file
// is there for those that are slow or silent.

import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import { Count } from "../../shared/count/count.js";
import { addressFor, originsOf, websiteOf } from "../../shared/count/websites.js";
import { NEEDS_DATA } from "../needs.mjs";
import { USUAL, World } from "./world.mjs";

const skip = NEEDS_DATA;
const KNEEL = "knee-kneel";
const ALL = { now: "0", disability: "yes", sex: "woman" };
const HOSPITAL = "http://desk-{code}.test";
const own = (code, file = `tables/${KNEEL}.bin`) => `http://desk-${code}.test/${file}`;
const bundle = (region) => `http://${region}.test/bundles/${KNEEL}.bin`;
const isBundle = (address) => address.includes("/bundles/");

let world;
before(async () => {
  if (!skip) world = await World.open({ hospital: HOSPITAL });
});
beforeEach(() => world?.repair());

const open = (options = {}) => Count.open({ base: "http://main.test/", fetch: world.fetch, ...options });
/** Milliseconds in which a busy computer, too, has read 256 tables. */
const PLENTY = 5000;
/** What the page would tell our example visitor, and how it came to that. */
async function ask(count, options) {
  await count.table(KNEEL, options);
  const { steps, chosen, regions, desks } = count.answer(KNEEL, ALL);
  return { people: steps[chosen]?.people, answered: regions.answered, desks };
}
const RIGHT = { people: 10068, answered: 9, desks: 256 };
/** A change to the first number of a table. */
const other = (bytes) => bytes.with(0, bytes[0] ^ 1);

test("an address is made from the hospital's code, in small letters", () => {
  assert.equal(addressFor("https://desk-{code}.example", "RRF"), "https://desk-rrf.example");
  const region = {
    origin: "https://north.example",
    websites: { at: "https://desk-{code}.example", codes: ["R0A", "RRF"] },
  };
  assert.equal(websiteOf(region, "RRF"), "https://desk-rrf.example/");
  assert.deepEqual(originsOf(region), [
    "https://north.example",
    "https://desk-r0a.example",
    "https://desk-rrf.example",
  ]);
  assert.equal(
    websiteOf({ origin: "https://north.example" }, "RRF"),
    "https://north.example/rrf/",
    "without addresses of their own",
  );
  assert.deepEqual(originsOf({ origin: "https://north.example" }), ["https://north.example"]);
});

test("every table comes from its hospital's own website, and no region's file is asked for", { skip }, async () => {
  const count = await open({ headStart: PLENTY });
  world.asked.length = 0;
  assert.deepEqual(await ask(count), RIGHT);
  const desks = (await count.desks()).map(({ code }) => own(code.toLowerCase()));
  assert.deepEqual(world.asked.filter((address) => address.includes("/tables/")).sort(), desks.sort());
  assert.equal(world.asked.some(isBundle), false);
  assert.equal(count.isFromEach, true);
  assert.equal((await count.desks()).find(({ code }) => code === "RRF").url, "http://desk-rrf.test/");
});

test("one website without its table: only its region comes from the file", { skip }, async () => {
  for (const fault of ["missing", "no network", other, (bytes) => bytes.slice(1)]) {
    world.repair();
    world.break(own("rrf"), fault);
    const count = await open({ headStart: PLENTY });
    assert.deepEqual(await ask(count), RIGHT);
    assert.deepEqual(world.asked.filter(isBundle), [bundle("north-west")]);
    assert.equal(count.isFromEach, false);
  }
});

test("nobody waits for a website that is silent, and one that is only late still counts", { skip }, async () => {
  world.break(own("rrf"), "never");
  const count = await open(),
    start = Date.now();
  assert.deepEqual(await ask(count), RIGHT);
  assert.ok(Date.now() - start < 2000, "the file comes long before the website is given up");
  assert.equal(count.isFromEach, false);

  world.repair();
  world.break(own("rrf"), (bytes) => new Promise((resolve) => setTimeout(resolve, 900, bytes)));
  const later = await open();
  assert.deepEqual(await ask(later), RIGHT);
  assert.equal(later.isFromEach, false, "so far its region is from the file");
  await new Promise((resolve) => setTimeout(resolve, 1200));
  assert.equal(later.isFromEach, true, "its own table is the same");
});

test(
  "where the first two websites take long, the others are left in peace, and the nine files come",
  { skip },
  async () => {
    const slowly = (bytes) => new Promise((resolve) => setTimeout(resolve, 900, bytes));
    const first = (await open()).regions[0].websites.codes.map((code) => own(code.toLowerCase())),
      two = [first[0], first.at(-1)];
    for (const address of two) world.break(address, slowly);
    const count = await open(),
      start = Date.now();
    world.asked.length = 0;
    assert.deepEqual(await ask(count), RIGHT);
    assert.ok(Date.now() - start < 850, "nobody waits for the two");
    assert.deepEqual(world.asked.filter((address) => address.includes("/tables/")).sort(), two.sort());
    assert.equal(world.asked.filter(isBundle).length, 9);
    assert.equal(count.isFromEach, false);

    world.repair();
    world.break(two[0], "never");
    const again = await open({ headStart: 1500 });
    assert.deepEqual(await ask(again), RIGHT);
    assert.equal(world.asked.filter((address) => address.includes("/tables/")).length, 256, "one of the two is enough");

    world.repair();
    for (const address of two) world.break(address, slowly);
    world.break(bundle("north-west"), "no network");
    assert.deepEqual(await ask(await open()), RIGHT, "a region whose file can't be had still has its websites");
  },
);

test("all websites silent: everything comes from the nine files", { skip }, async () => {
  for (const { code } of await (await open()).desks()) world.break(own(code.toLowerCase()), "never");
  const count = await open();
  assert.deepEqual(await ask(count), RIGHT);
  assert.equal(world.asked.filter(isBundle).length, 9);
});

test("a region's own address may be down while its hospitals answer, late as they are", { skip }, async () => {
  world.break(bundle("north-west"), "no network");
  world.break(own("rrf"), (bytes) => new Promise((resolve) => setTimeout(resolve, 900, bytes)));
  const count = await open();
  assert.deepEqual(await ask(count), RIGHT);
  assert.equal(count.isFromEach, true);
});

test("a hospital that lies in both places is caught, and its region is left out", { skip }, async () => {
  const count = await open();
  const list = (await count.desks())
      .filter(({ region }) => region === "north-west")
      .map(({ code }) => code)
      .sort(),
    at = list.indexOf("RRF") * 540;
  world.break(own("rrf"), other);
  world.break(bundle("north-west"), (bytes) => bytes.with(at, bytes[at] ^ 1));
  const { regions } = await count.table(KNEEL);
  const { ok, reason, wrongDesks } = regions.find(({ id }) => id === "north-west");
  assert.deepEqual([ok, reason, wrongDesks.map(({ code }) => code)], [false, "changed", ["RRF"]]);
});

test("a region that is cut off at all its addresses stays out, and at once", { skip }, async () => {
  let cut = [];
  const count = await open({
    fetch: async (address, options) => {
      if (cut.includes(new URL(address).origin)) throw new TypeError("Failed to fetch");
      return world.fetch(address, options);
    },
  });
  const north = count.regions.find(({ id }) => id === "north-east"),
    start = Date.now();
  cut = originsOf(north);
  const { answered, desks } = await ask(count);
  assert.deepEqual([answered, desks], [8, 256 - north.desks]);
  assert.ok(Date.now() - start < 2000);
});

test(
  "with data saving, on a slow line, or where somebody wants it so, the nine files are all that is asked for",
  { skip },
  async (t) => {
    const connection = (values) =>
      Object.defineProperty(globalThis, "navigator", { value: { connection: values }, configurable: true });
    const before = Object.getOwnPropertyDescriptor(globalThis, "navigator");
    t.after(() => before && Object.defineProperty(globalThis, "navigator", before));
    const isAskedOf = async (options) => {
      const count = await open(options);
      world.asked.length = 0;
      assert.deepEqual(await ask(count), RIGHT);
      return {
        files: world.asked.filter(isBundle).length,
        websites: world.asked.filter((one) => one.includes("/tables/")).length,
      };
    };
    assert.deepEqual(await isAskedOf({ askEach: false }), { files: 9, websites: 0 });
    connection({ saveData: true, effectiveType: "4g" });
    assert.deepEqual(await isAskedOf(), { files: 9, websites: 0 });
    connection({ saveData: false, effectiveType: "3g" });
    assert.deepEqual(await isAskedOf(), { files: 9, websites: 0 });
    connection({ saveData: false, effectiveType: "4g", downlink: 1.4, rtt: 150 });
    assert.deepEqual(await isAskedOf(), { files: 9, websites: 0 });
    connection({ saveData: false, effectiveType: "4g", downlink: 1.6, rtt: 0 }); // before it has measured anything
    assert.deepEqual(await isAskedOf({ headStart: PLENTY }), { files: 0, websites: 256 });
    connection(undefined); // as in Firefox and Safari: only the time of the first two files tells
    world.break("http://main.test/epoch.json", (bytes) => new Promise((resolve) => setTimeout(resolve, 2600, bytes)));
    assert.deepEqual(await isAskedOf(), { files: 9, websites: 0 });
  },
);

test(
  "what one hospital says comes from its website, and from the copy where that is silent or has another file",
  { skip },
  async () => {
    const count = await open(),
      figure = (await count.own("RRF", KNEEL)).figure;
    assert.ok(figure.people > 0);
    assert.ok(
      world.asked.includes(own("rrf", "own.json")) && !world.asked.some((one) => one.includes("north-west.test/rrf/")),
    );
    assert.deepEqual((await count.usual("RRF", KNEEL)).figure, USUAL.RRF.figures[KNEEL]);
    for (const file of ["desk.json", "own.json", "usual.json"])
      world.break(own("rrf", file), file === "own.json" ? other : "missing");
    assert.deepEqual((await count.own("RRF", KNEEL)).figure, figure);
    assert.deepEqual((await count.usual("RRF", KNEEL)).figure, USUAL.RRF.figures[KNEEL]);
  },
);

test("the tables of a question can come before anybody wants to see them", { skip }, async () => {
  const count = await open();
  count.ahead(KNEEL);
  assert.deepEqual(await ask(count), RIGHT);
  assert.equal(world.asked.filter((one) => one.includes("/tables/")).length, 256, "and each is fetched once");

  // Nobody waits yet, so websites that are far away may take longer than where somebody does.
  for (const { code } of await count.desks())
    world.break(own(code.toLowerCase()), (bytes) => new Promise((resolve) => setTimeout(resolve, 700, bytes)));
  const far = await open();
  world.asked.length = 0;
  far.ahead(KNEEL);
  await new Promise((resolve) => setTimeout(resolve, 2500)); // three questions are tapped
  assert.deepEqual(await ask(far), RIGHT);
  assert.equal(far.isFromEach, true);

  const few = await open({ askEach: false });
  world.asked.length = 0;
  few.ahead(KNEEL);
  assert.equal(world.asked.length, 0, "nine files come fast enough");
});
