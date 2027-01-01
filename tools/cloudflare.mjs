// Cloudflare's own tool, wrangler, at a fixed version. Only this file knows its commands. Each of our
// web addresses is a "Worker" there, without any code. Only those of the hospitals have a few lines: hand-on.js. A Worker keeps its earlier versions, so a new one
// can be uploaded before anybody sees it, and switched to later. The commands are explained at
// https://developers.cloudflare.com/workers/wrangler/commands/workers/

import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { inRoot, writeJson } from "./files.mjs";

const WRANGLER = "wrangler@4.177.0";
const COMPATIBILITY_DATE = "2026-12-01";
/** What it says about a Worker that nobody has made yet. */
const NOT_THERE_YET = /\[code: (10007|10090)\]/;

/** The name of a Worker is the first part of its address. */
export const workerName = (origin) => new URL(origin).hostname.split(".")[0];

/**
 * Settings for a Worker that hands out the files of one folder. It has no code.
 *
 * :param region: the address that a hospital's website asks for the files it doesn't have. Cloudflare starts hand-on.js
 *   only for those, and the two Workers talk to each other without the internet
 * :param folder: where the settings are going to be, for the way to hand-on.js
 */
export const settingsFor = (name, origin, { region, folder = inRoot() } = {}) => ({
  name: workerName(origin),
  compatibility_date: COMPATIBILITY_DATE,
  workers_dev: true,
  preview_urls: false,
  send_metrics: false,
  assets: { directory: name, not_found_handling: region ? "none" : "404-page" },
  ...(region && {
    main: path.relative(folder, inRoot("tools", "hand-on.js")).replaceAll("\\", "/"),
    services: [{ binding: "REGION", service: workerName(region) }],
  }),
});

/** Our websites at Cloudflare. A site is { name, origin, region? }, and its files are in the folder called `name`. */
export class Cloudflare {
  #folder;
  #run;

  /**
   * :param folder: the folder with one folder for each website
   * :param run: what starts wrangler. Tests give another one
   */
  constructor(folder, run = runWrangler) {
    this.#folder = folder;
    this.#run = run;
  }

  /**
   * Without this, wrangler would open a sign-in page by itself in the middle of the work. It also renews
   * a sign-in that has run out. If several wranglers did that at the same moment, some would be refused.
   */
  async makeSureSomebodyIsSignedIn() {
    const { output } = await this.#run(["whoami", "--json"], this.#folder);
    if (/"loggedIn":\s*true/.test(output)) return;
    throw new Error(
      `Nobody is signed in to Cloudflare on this computer. Run "npx ${WRANGLER} login" yourself, then start this again. To try everything without an account, add --dry-run.`,
    );
  }

  /** What is online there now, as switchTo() takes it, or null if there is no such Worker yet. */
  async online(site) {
    const result = await this.#about(site, ["deployments", "status", "--json"]);
    if (result.status !== 0 && NOT_THERE_YET.test(result.output)) return null;
    return JSON.parse(checked(result).stdout).versions.map(({ version_id: id, percentage }) => `${id}@${percentage}`);
  }

  /** Uploads a website as a new version, which nobody sees yet. Returns it as switchTo() takes it. */
  async upload(site) {
    const { notes } = checked(await this.#about(site, ["versions", "upload"]));
    const id = notes.find(({ type }) => type === "version-upload")?.version_id;
    if (!id) throw new Error("Cloudflare's tool ended without a word about the new version.");
    return [`${id}@100`];
  }

  /** Goes through an upload without sending anything. */
  async tryOut(site) {
    checked(await this.#about(site, ["versions", "upload", "--dry-run"]));
  }

  /** Lets everybody see these versions, and no others. */
  async switchTo(site, versions) {
    checked(await this.#about(site, ["versions", "deploy", ...versions, "--yes"]));
  }

  /** Puts a website online at once, also where nothing has been so far. There a version can't be uploaded first. */
  async create(site) {
    await this.send(["--config", await this.#settings(site)], site.origin, this.#folder);
  }

  /** Puts a Worker online at once, and makes sure that it ended up at the web address our pages know. */
  async send(args, origin, folder) {
    const { notes } = checked(await this.#run(["deploy", ...args], folder));
    const targets = notes.flatMap((note) => note.targets ?? []);
    if (targets.length > 0 && !targets.some((target) => target.includes(new URL(origin).host))) {
      throw new Error(
        `Cloudflare put this at ${targets[0]}, but it was built for ${origin}. Change "account" in tools/origins.json to the name in Cloudflare's address, and start again.`,
      );
    }
  }

  async #about(site, command) {
    return this.#run([...command, "--config", await this.#settings(site)], this.#folder);
  }

  async #settings({ name, origin, region }) {
    const file = `${name}.wrangler.json`;
    await writeJson(path.join(this.#folder, file), settingsFor(name, origin, { region, folder: this.#folder }));
    return file;
  }
}

/** The command that switches a website by hand. */
export const byHand = ({ origin }, versions) =>
  `npx ${WRANGLER} versions deploy ${versions.join(" ")} --yes --name ${workerName(origin)}`;

/** The last lines say why it stopped. */
function checked(result) {
  if (result.status === 0) return result;
  throw new Error(
    `Cloudflare's tool stopped with these words:\n${result.output
      .trim()
      .split("\n")
      .slice(-20)
      .map((line) => `    ${line}`.trimEnd())
      .join("\n")}`,
  );
}

/**
 * Runs wrangler, without its usage statistics and advertisements.
 *
 * :return: { status, stdout, output, notes }, where `output` has the errors as well, and `notes` is what
 *   it writes down for programs
 */
async function runWrangler(args, folder) {
  const home = await mkdtemp(path.join(tmpdir(), "deploy-")),
    file = path.join(home, "notes.ndjson");
  try {
    const result = await new Promise((resolve, reject) => {
      // On Windows npx is a script that only a shell can start. Nothing in args needs quoting.
      const child = spawn(["npx", "--yes", WRANGLER, ...args].join(" "), {
        cwd: folder,
        env: {
          ...process.env,
          WRANGLER_SEND_METRICS: "false",
          WRANGLER_HIDE_BANNER: "true",
          WRANGLER_OUTPUT_FILE_PATH: file,
          FORCE_COLOR: "0",
        },
        shell: true,
        stdio: ["ignore", "pipe", "pipe"],
      });
      let stdout = "",
        output = "";
      child.stdout.on("data", (data) => {
        stdout += data;
        output += data;
      });
      child.stderr.on("data", (data) => {
        output += data;
      });
      child.on("error", reject);
      child.on("close", (status) => resolve({ status, stdout, output }));
    });
    const notes = await readFile(file, "utf8").catch(() => "");
    return {
      ...result,
      notes: notes
        .split("\n")
        .filter(Boolean)
        .map((line) => JSON.parse(line)),
    };
  } finally {
    await rm(home, { recursive: true, force: true });
  }
}
