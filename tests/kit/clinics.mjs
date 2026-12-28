// Three made-up eye clinics from kit/examples/eyes, each in a folder of its own, and the kit's command
// line to run on them, the way a person would.

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { signed } from "../../kit/lib/keys.js";
import { rosterOf } from "../../kit/lib/region.js";
import { quiet } from "../programs.mjs";

const KIT = fileURLToPath(new URL("../../kit/", import.meta.url));
export const CLINICS = ["north", "south", "west"];
export const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

export class Clinics {
  constructor() {
    this.home = mkdtempSync(path.join(tmpdir(), "clinics-"));
    for (const clinic of CLINICS) {
      mkdirSync(this.at(clinic));
      cpSync(path.join(KIT, "examples", "eyes", `made-up-${clinic}.csv`), this.at(clinic, "answers.csv"));
    }
    cpSync(path.join(KIT, "examples", "eyes", "catalogue.json"), this.at("catalogue.json"));
  }

  at = (...parts) => path.join(this.home, ...parts);
  read = (...parts) => readFileSync(this.at(...parts));
  json = (...parts) => JSON.parse(this.read(...parts));
  write = (file, content) =>
    writeFileSync(
      this.at(file),
      typeof content === "string" || content instanceof Uint8Array ? content : JSON.stringify(content),
    );
  drop = (file) => rmSync(this.at(file));
  copy = (from, to) => cpSync(this.at(from), this.at(to), { recursive: true });
  remove = () => rmSync(this.home, { recursive: true });

  /** Runs a command. Returns its exit status and everything it printed. */
  run = (...args) => this.#node("desk.mjs", ...args);

  /** Runs the script that takes the clinics all the way. */
  example = () => this.#node("examples/eyes/run.mjs", this.at("example"));

  #node(script, ...args) {
    const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(KIT, script), ...args], {
      cwd: this.home,
      env: quiet(),
      encoding: "utf8",
    });
    return { status, out: stdout, problem: stderr };
  }

  /** Starts a command and does not wait. The promise is for its exit status and what it complained about. */
  start(...args) {
    const child = spawn(process.execPath, [path.join(KIT, "desk.mjs"), ...args], {
      cwd: this.home,
      env: quiet(),
      stdio: ["ignore", "ignore", "pipe"],
    });
    let problem = "";
    child.stderr.setEncoding("utf8").on("data", (text) => {
      problem += text;
    });
    return new Promise((resolve) => child.on("close", (status) => resolve({ status, problem })));
  }

  /** Runs a command that has to work. */
  must(...args) {
    const { status, out, problem } = this.run(...args);
    if (status !== 0) throw new Error(`"${args.join(" ")}" failed: ${problem || out}`);
    return out;
  }

  keys = (clinic) => this.#makeKeys(clinic, clinic);
  #makeKeys = (clinic, out) =>
    this.must("keys", "--code", clinic.toUpperCase(), "--name", `${clinic} clinic`, "--out", out);

  /** Makes a list of desks. Any other one than roster.json is a new edition, and the clinics make new keys for it. */
  roster = (file = "roster.json", ...more) => {
    if (file !== "roster.json") {
      for (const old of [file, `keys-${file}`]) rmSync(this.at(old), { recursive: true, force: true });
      for (const clinic of CLINICS) this.#makeKeys(clinic, `keys-${file}/${clinic}`);
    }
    return this.must(
      "roster",
      "--region",
      "eyes",
      "--name",
      "Eye clinics",
      "--catalogue",
      "catalogue.json",
      "--out",
      file,
      ...CLINICS.map((clinic) => `${this.keysOf(clinic, file)}/desk.public.json`),
      ...more,
    );
  };

  /** The folder with a clinic's keys for a list. */
  keysOf = (clinic, roster) => (existsSync(this.at(`keys-${roster}`)) ? `keys-${roster}/${clinic}` : clinic);

  rosterHash = (...file) => sha256(JSON.stringify(rosterOf(this.json(...file))));

  /** The number the clinics read to each other. */
  listNumber = (roster) => this.rosterHash(roster).slice(0, 40);

  /**
   * The arguments to publish one clinic's answers. `changes` replaces some of them, drops them with
   * null, or adds an option without a value with true.
   */
  publishing(clinic, changes = {}) {
    const roster = changes.roster ?? "roster.json";
    const options = {
      private: `${this.keysOf(clinic, roster)}/desk.private.json`,
      roster,
      catalogue: "catalogue.json",
      answers: `${clinic}/answers.csv`,
      site: "site",
      list: this.listNumber(roster),
      ...changes,
    };
    return [
      "publish",
      ...Object.entries(options)
        .filter(([, value]) => value !== null)
        .flatMap(([name, value]) => (value === true ? [`--${name}`] : [`--${name}`, value])),
    ];
  }

  bundling = ({ roster = "roster.json", site = "site" } = {}) => [
    "bundle",
    "--roster",
    roster,
    "--catalogue",
    "catalogue.json",
    "--site",
    site,
  ];

  /** From keys to a packed region. `options` go to `publish`. */
  publishAll({ noise, ...options } = {}) {
    CLINICS.forEach(this.keys);
    this.roster("roster.json", ...(noise ? ["--noise", String(noise)] : []));
    for (const clinic of CLINICS) this.must(...this.publishing(clinic, options));
    this.must(...this.bundling());
    return this;
  }

  /** The folder of a desk in a site, by the desk's entry in region.json. */
  folderOf = (site, { code }) => `${site}/${code.toLowerCase()}`;

  /** Signs a desk's statement again: with other things in it, or for tables that somebody changed. */
  async resign(site, clinic, { key = this.json(clinic, "desk.private.json").sign.private, ...changes } = {}) {
    const { signature, ...statement } = this.json(site, clinic, "desk.json");
    for (const id of Object.keys(statement.tables))
      statement.tables[id] = sha256(this.read(site, clinic, "tables", `${id}.bin`));
    statement.own = sha256(this.read(site, clinic, "own.json"));
    this.write(`${site}/${clinic}/desk.json`, await signed({ ...statement, ...changes }, key));
  }

  /** Makes the region's list and the bundles fit whatever the desks' folders hold now. Whoever packs a region could do that. */
  repack(site) {
    const region = this.json(site, "region.json");
    for (const id of Object.keys(region.bundles)) {
      const parts = region.desks.map((desk) => this.read(this.folderOf(site, desk), "tables", `${id}.bin`));
      this.write(`${site}/bundles/${id}.bin`, Buffer.concat(parts));
      this.write(
        `${site}/bundles/${id}.json`,
        Object.fromEntries(region.desks.map(({ code }, i) => [code, sha256(parts[i])])),
      );
    }
    for (const desk of region.desks) desk.sha256 = sha256(this.read(this.folderOf(site, desk), "desk.json"));
    this.write(`${site}/region.json`, region);
    this.pin(site);
  }

  /** Lets region.json name the bundles as they are now. */
  pin(site) {
    const region = this.json(site, "region.json");
    for (const [id, hashes] of Object.entries(region.bundles)) {
      for (const kind of Object.keys(hashes)) hashes[kind] = sha256(this.read(site, "bundles", `${id}.${kind}`));
    }
    this.write(`${site}/region.json`, region);
  }
}
