// The published files of all our sites, without a network: a stand-in for fetch that reads them
// from dist/desks and can be told to misbehave.

import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildDesks } from "../../tools/build-desks.mjs";
import { epochFile } from "../../tools/epoch.mjs";
import { inRoot, readJson } from "../../tools/files.mjs";
import { sources } from "../../tools/records.mjs";
import { REGIONS } from "../../tools/regions.mjs";

/** The tests that count need the files from NHS England. Everything else runs without them. */
export const NEEDS_DATA = (await sources()).files.every(({ file }) => existsSync(inRoot("data", "raw", file))) ? false : 'needs the source data: run "npm run data" first';

export class World {
  asked = []; // every address that was fetched, in order
  faults = new Map(); // address > what goes wrong there

  static async open() {
    const world = new World();
    world.data = await buildDesks();
    const origins = { main: "http://main.test", desks: Object.fromEntries(REGIONS.map(({ id }) => [id, `http://${id}.test`])) };
    const nothingElse = await mkdtemp(path.join(tmpdir(), "count-test-"));
    const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
    world.main = {
      "/epoch.json": Buffer.from(await epochFile({ data: world.data, origins, out: nothingElse, catalogue })),
      "/desks.json": await readFile(inRoot("data", "desks.json")),
      "/catalogue/catalogue.json": await readFile(inRoot("shared", "catalogue", "catalogue.json")),
    };
    await rm(nothingElse, { recursive: true });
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

  repair() {
    this.faults.clear();
    this.asked.length = 0;
  }

  fetch = async (address) => {
    this.asked.push(address);
    const fault = this.faults.get(address);
    if (fault === "never") return new Promise(() => {});
    if (fault === "no network") throw new TypeError("Failed to fetch");
    const bytes = await this.#read(new URL(address)).catch(() => null);
    if (!bytes || fault === "missing") return new Response("Not found", { status: 404 });
    return new Response(fault ? await fault(new Uint8Array(bytes)) : bytes);
  };

  #read({ hostname, pathname }) {
    if (hostname === "main.test") return this.main[pathname] ? Promise.resolve(this.main[pathname]) : Promise.reject(new Error("missing"));
    return readFile(path.join(this.data, hostname.replace(".test", ""), pathname));
  }
}
