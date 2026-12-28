// What the attacks have in common: a region of ten hospitals, which we play ourselves with the kit's own
// commands, the way people would. The answers are the ones in kit/examples/veins, for 2010/11, published by
// NHS Digital without names. Everything happens in a temporary folder that is gone at the end.
//
// Some holes are closed by now. To see what happened before, let the commands come from an older kit:
//
//   git worktree add ../before ":/Mend the file that runs one command"
//   KIT=../before/kit node review/attacks/left-out.mjs

import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fromTableFile, sha256, toTableFile } from "../../kit/lib/bytes.js";
import { parseCatalogue } from "../../kit/lib/catalogue.js";
import { parseCsv } from "../../kit/lib/csv.js";
import { addUp, hide, secretsWith, toCounts } from "../../kit/lib/hide.js";
import { signed } from "../../kit/lib/keys.js";
import { layoutOf } from "../../kit/lib/layout.js";
import { editionOf, listNumber } from "../../kit/lib/region.js";
import { rowsToCount, tally } from "../../kit/lib/tally.js";

const OURS = fileURLToPath(new URL("../../kit/", import.meta.url));
const KIT = path.resolve(process.env.KIT ?? OURS);
const VEINS = path.join(OURS, "examples", "veins");

export const veinCatalogue = () => JSON.parse(readFileSync(path.join(VEINS, "catalogue.json"), "utf8"));

/** The ten hospitals with the most answers, each { code, head, lines }, as kit/examples/veins/run.mjs picks them. */
export function tenHospitals() {
  const [head, ...lines] = readFileSync(path.join(VEINS, "fina-prom-eng-apr-10-mar-11-pre-post-ta12.csv"), "utf8")
    .trim()
    .split("\r\n");
  const hospitals = [...Map.groupBy(lines, (line) => line.slice(0, line.indexOf(",")))];
  return hospitals
    .sort(([, a], [, b]) => b.length - a.length)
    .slice(0, 10)
    .map(([code, own]) => ({ code, head, lines: own }));
}

export const csvOf = ({ head, lines }) => [head, ...lines, ""].join("\r\n");

/** What a direct count of a hospital's records gives. Only the hospital could know that. */
export function truth(catalogue, hospital, id) {
  const sheet = rowsToCount(catalogue, { name: hospital.code, ...parseCsv(csvOf(hospital)) }, hospital.code);
  return [
    ...tally(
      catalogue,
      catalogue.questions.find((question) => question.id === id),
      [sheet],
    ),
  ];
}

/** One group of desks that work through the kit's README together. */
export class Region {
  constructor(catalogue = veinCatalogue()) {
    this.home = mkdtempSync(path.join(tmpdir(), "attack-"));
    process.once("exit", () => rmSync(this.home, { recursive: true, force: true }));
    this.catalogue = parseCatalogue(JSON.stringify(catalogue));
    writeFileSync(this.at("catalogue.json"), JSON.stringify(catalogue));
  }

  at = (...parts) => path.join(this.home, ...parts);
  read = (...parts) => readFileSync(this.at(...parts));
  json = (...parts) => JSON.parse(this.read(...parts));

  /** Runs one of the kit's commands. Returns its exit status and what it printed. */
  run(...args) {
    const { status, stdout, stderr } = spawnSync(process.execPath, [path.join(KIT, "desk.mjs"), ...args], {
      cwd: this.home,
      encoding: "utf8",
    });
    return { status, said: stdout + stderr };
  }

  must(...args) {
    const { status, said } = this.run(...args);
    if (status !== 0) throw new Error(`"${args.join(" ")}" failed: ${said}`);
    return said;
  }

  /**
   * One round: these hospitals make new keys and a new list, and publish. Nobody packs anything yet.
   *
   * :param round: a name for the round. Its tables are in the folder site-<round>
   */
  async publish(round, hospitals, { noise = 0, more = [] } = {}) {
    for (const hospital of hospitals) {
      const folder = path.join(round, hospital.code);
      mkdirSync(this.at(folder), { recursive: true });
      writeFileSync(this.at(folder, "answers.csv"), csvOf(hospital));
      this.must("keys", "--code", hospital.code, "--name", `Hospital ${hospital.code}`, "--out", folder);
    }
    this.must(
      "roster",
      "--region",
      "veins",
      "--name",
      "Varicose veins",
      "--catalogue",
      "catalogue.json",
      "--out",
      `${round}/roster.json`,
      "--noise",
      String(noise),
      ...hospitals.map(({ code }) => `${round}/${code}/desk.public.json`),
    );
    const list = await listNumber(this.json(round, "roster.json"));
    for (const { code } of hospitals) {
      this.must(
        "publish",
        "--private",
        `${round}/${code}/desk.private.json`,
        "--roster",
        `${round}/roster.json`,
        "--catalogue",
        "catalogue.json",
        "--answers",
        `${round}/${code}/answers.csv`,
        "--site",
        `site-${round}`,
        "--list",
        list,
        "--accept-odd",
        "--accept-unknown",
        ...more,
      );
    }
  }

  bundle = (round, site = `site-${round}`) =>
    this.run("bundle", "--roster", `${round}/roster.json`, "--catalogue", "catalogue.json", "--site", site);

  /** What "verify" says about a packed region: its problems, or that everything is in order. */
  verdict = (site) =>
    this.run("verify", site)
      .said.split("\n")
      .filter((line) => /^ *PROBLEM|in order/.test(line))
      .map((line) => line.trim().replace(/ {2,}/g, " "))
      .join(" ");

  /** One desk's hidden table for a question, as it lies in the folder `site`. */
  table = (site, code, id) => fromTableFile(this.read(site, code.toLowerCase(), "tables", `${id}.bin`));

  /** Adds up the hidden tables that lie in a round's folder, as anybody can who has the files. */
  addUp(round, id) {
    const { desks } = this.json(round, "roster.json");
    return toCounts(addUp(desks.map(({ code }) => this.table(`site-${round}`, code, id))));
  }

  /** Hides these counts the way this desk would, with its private key. A desk can hide whatever it likes. */
  async hide(round, code, id, counts) {
    const roster = this.json(round, "roster.json"),
      { agree } = this.json(round, code, "desk.private.json");
    return hide(
      counts,
      code,
      await secretsWith({ code, private: agree.private }, roster.desks),
      await editionOf(roster),
      id,
    );
  }

  /** What all other desks of a round have together. That takes their hidden tables and this desk's private key. */
  async others(round, code, id) {
    const theirs = this.json(round, "roster.json")
      .desks.filter((desk) => desk.code !== code)
      .map((desk) => this.table(`site-${round}`, desk.code, id));
    return toCounts(addUp([await this.hide(round, code, id, new Array(theirs[0].length).fill(0)), ...theirs]));
  }

  /** Puts other tables into a desk's folder, { question id: numbers }, and signs them with the desk's own key. */
  async sign(round, code, tables, site = `site-${round}`) {
    const folder = path.join(site, code.toLowerCase());
    const { signature, ...statement } = this.json(folder, "desk.json");
    for (const [id, numbers] of Object.entries(tables)) {
      writeFileSync(this.at(folder, "tables", `${id}.bin`), toTableFile(numbers));
      statement.tables[id] = await sha256(toTableFile(numbers));
    }
    writeFileSync(
      this.at(folder, "desk.json"),
      JSON.stringify(await signed(statement, this.json(round, code, "desk.private.json").sign.private)),
    );
  }

  /** What a cell stands for, such as { now: "4", anxious: "yes", after: "1" }. */
  cell(id, position) {
    const { traits, levels } = layoutOf(
      this.catalogue,
      this.catalogue.questions.find((question) => question.id === id),
    );
    const bins = {};
    let rest = Math.floor(position / levels.length);
    for (const { name, bins: values } of [...traits].reverse()) {
      bins[name] = values[rest % values.length];
      rest = Math.floor(rest / values.length);
    }
    return {
      ...Object.fromEntries(traits.map(({ name }) => [name, bins[name]])),
      after: levels[position % levels.length],
    };
  }
}

export const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);
export const minus = (one, other) => one.map((number, i) => number - other[i]);
export const isSame = (one, other) => one.length === other.length && one.every((number, i) => number === other[i]);
