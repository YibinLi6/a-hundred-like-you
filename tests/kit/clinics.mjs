// Three made-up eye clinics from kit/example, each in a folder of its own, and the kit's command
// line to run on them, the way a person would.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rosterOf } from "../../kit/lib/region.js";

const KIT = fileURLToPath(new URL("../../kit/", import.meta.url));
export const CLINICS = ["north", "south", "west"];

export class Clinics {
  constructor() {
    this.home = mkdtempSync(path.join(tmpdir(), "clinics-"));
    for (const clinic of CLINICS) {
      mkdirSync(this.at(clinic));
      cpSync(path.join(KIT, "example", `made-up-${clinic}.csv`), this.at(clinic, "answers.csv"));
    }
    cpSync(path.join(KIT, "example", "catalogue.json"), this.at("catalogue.json"));
  }

  at = (...parts) => path.join(this.home, ...parts);
  read = (...parts) => readFileSync(this.at(...parts));
  json = (...parts) => JSON.parse(this.read(...parts));
  write = (file, content) => writeFileSync(this.at(file), typeof content === "string" || content instanceof Uint8Array ? content : JSON.stringify(content));
  drop = (file) => rmSync(this.at(file));
  remove = () => rmSync(this.home, { recursive: true });

  /** Runs a command. Returns its exit status and everything it printed. */
  run = (...args) => this.#node("desk.mjs", ...args);

  /** Runs the script that takes the clinics all the way. */
  example = () => this.#node("example/run.mjs", this.at("example"));

  #node(script, ...args) {
    const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(KIT, script), ...args], { cwd: this.home, encoding: "utf8" });
    return { status, out: stdout, problem: stderr };
  }

  /** Runs a command that has to work. */
  must(...args) {
    const { status, out, problem } = this.run(...args);
    if (status !== 0) throw new Error(`"${args.join(" ")}" failed: ${problem || out}`);
    return out;
  }

  keys = (clinic) => this.must("keys", "--code", clinic.toUpperCase(), "--name", `${clinic} clinic`, "--out", clinic);

  roster = (file = "roster.json", ...more) => this.must("roster", "--region", "eyes", "--name", "Eye clinics", "--catalogue", "catalogue.json",
    "--out", file, ...CLINICS.map((clinic) => `${clinic}/desk.public.json`), ...more);

  /** The number the clinics read to each other. */
  listNumber = (roster) => createHash("sha256").update(JSON.stringify(rosterOf(this.json(roster)))).digest("hex").slice(0, 40);

  /** The arguments to publish one clinic's answers. `changes` replaces some of them, or drops them with null. */
  publishing(clinic, changes = {}) {
    const roster = changes.roster ?? "roster.json";
    const options = { private: `${clinic}/desk.private.json`, roster, catalogue: "catalogue.json", answers: `${clinic}/answers.csv`, site: "site", list: this.listNumber(roster), ...changes };
    return ["publish", ...Object.entries(options).filter(([, value]) => value !== null).flatMap(([name, value]) => [`--${name}`, value])];
  }

  bundling = ({ roster = "roster.json", site = "site" } = {}) => ["bundle", "--roster", roster, "--catalogue", "catalogue.json", "--site", site];

  /** From keys to a packed region. */
  publishAll({ noise } = {}) {
    CLINICS.forEach(this.keys);
    this.roster("roster.json", ...(noise ? ["--noise", String(noise)] : []));
    for (const clinic of CLINICS) this.must(...this.publishing(clinic));
    this.must(...this.bundling());
    return this;
  }
}
