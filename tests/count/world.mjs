// The published files of all our sites, without a network: a stand-in for fetch that reads them
// from dist/desks and can be told to misbehave.

import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fromTableFile, partsOf, toTableFile } from "../../kit/lib/bytes.js";
import { agesFile } from "../../tools/ages.mjs";
import { buildDesks } from "../../tools/build-desks.mjs";
import { epochFile } from "../../tools/epoch.mjs";
import { inRoot, readJson, sha256 } from "../../tools/files.mjs";
import { hospitalsOf } from "../../tools/origins.mjs";
import { REGIONS } from "../../tools/regions.mjs";

export { NEEDS_DATA } from "../needs.mjs"; // tests/ask-us looks for it here

/**
 * What our build adds to the folders of two desks in the North West, made up for these tests. The real
 * files need all the pages: tests/partner-pages/desks.test.mjs reads them.
 */
export const USUAL = {
  RRF: { figures: { "knee-kneel": { usual: 28, low: 22, high: 34, where: "inside" } } },
  R0A: { notCompared: "For this hospital we can't say what would be usual.", figures: {} },
};

export class World {
  asked = []; // every address that was fetched, in order
  afresh = []; // those of them that were not to come from what the browser has kept
  hospitals = new Map(); // host of a hospital's website > the folder with its files
  faults = new Map(); // address > what goes wrong there

  /** :param hospital: how the address of each hospital's website is made, as in tools/origins.mjs. Without it they are folders */
  static async open({ hospital } = {}) {
    const world = new World();
    world.data = await buildDesks();
    const origins = {
      main: "http://main.test",
      hospital,
      desks: Object.fromEntries(REGIONS.map(({ id }) => [id, `http://${id}.test`])),
    };
    const built = await mkdtemp(path.join(tmpdir(), "count-test-"));
    const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
    const ages = await agesFile(catalogue);
    world.made = await addUsual(world.data, built);
    for (const { name, folder, region } of hospitalsOf(origins, await readJson(inRoot("data", "desks.json"))))
      world.hospitals.set(`${name}.test`, `${region}/${folder}`);
    world.made["http://main.test"] = {
      "/epoch.json": Buffer.from(await epochFile({ data: world.data, origins, out: built, catalogue, ages })),
      "/ages.json": Buffer.from(ages),
      "/desks.json": await readFile(inRoot("data", "desks.json")),
      "/catalogue/catalogue.json": await readFile(inRoot("shared", "catalogue", "catalogue.json")),
    };
    await rm(built, { recursive: true });
    return world;
  }

  /**
   * Lets something go wrong at one address.
   *
   * :param fault: a function that gets the file's bytes and returns others, now or later. Or "missing",
   *   "no network" or "never"
   */
  break(address, fault) {
    this.faults.set(address, fault);
  }

  /**
   * Lets one desk publish another table, so that its region adds up to something else. The files are in order: our list
   * has the hash of the new one, as it would if the desk had published this in the first place.
   *
   * :param region: { id, desks, counts } as Count.table has it, honest
   * :param wanted: the counts that the region has afterwards
   */
  async lie(region, question, wanted) {
    const address = `http://${region.id}.test/bundles/${question}.bin`,
      { bytes, was, now } = await lieIn(await (await this.fetch(address)).arrayBuffer(), region, wanted);
    this.break(address, () => bytes);
    this.break("http://main.test/epoch.json", (epoch) => Buffer.from(Buffer.from(epoch).toString().replace(was, now)));
  }

  repair() {
    this.faults.clear();
    this.asked.length = 0;
    this.afresh.length = 0;
  }

  fetch = async (address, { cache } = {}) => {
    this.asked.push(address);
    if (cache === "reload") this.afresh.push(address);
    const fault = this.faults.get(address);
    if (fault === "never") return new Promise(() => {});
    if (fault === "no network") throw new TypeError("Failed to fetch");
    const bytes = await this.#read(new URL(address)).catch(() => null);
    if (!bytes || fault === "missing") return new Response("Not found", { status: 404 });
    return new Response(fault ? await fault(new Uint8Array(bytes)) : bytes);
  };

  async #read({ origin, hostname, pathname }) {
    const folder = this.hospitals.get(hostname);
    if (folder) return this.#read(new URL(`${folder}${pathname}`));
    return this.made[origin]?.[pathname] ?? readFile(path.join(this.data, hostname.replace(".test", ""), pathname));
  }
}

/** The file with a region's tables after one of its desks has changed its own. :return: { bytes, was, now }, with the hash before and after */
export async function lieIn(file, { desks, counts }, wanted) {
  const bytes = new Uint8Array(file),
    was = await sha256(bytes);
  const table = fromTableFile(partsOf(bytes, desks, counts.length)[0]);
  bytes.set(toTableFile(table.map((number, cell) => number + wanted[cell] - counts[cell])));
  return { bytes, was, now: await sha256(bytes) };
}

/** Puts the files of USUAL in place and names them in the region's list, as our build does. */
async function addUsual(data, built) {
  const list = await readJson(path.join(data, "north-west", "region.json")),
    files = {};
  for (const [code, content] of Object.entries(USUAL)) {
    files[`/${code.toLowerCase()}/usual.json`] = Buffer.from(JSON.stringify(content));
    list.desks.find((desk) => desk.code === code).extra = { "usual.json": sha256(JSON.stringify(content)) };
  }
  files["/region.json"] = Buffer.from(JSON.stringify(list));
  await mkdir(path.join(built, "desks-north-west"));
  await writeFile(path.join(built, "desks-north-west", "region.json"), files["/region.json"]);
  return { "http://north-west.test": files };
}
