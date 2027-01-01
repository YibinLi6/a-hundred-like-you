// Builds all our agentic websites into dist/<env>/. There is one folder for each of our twelve web
// addresses, and any static host can serve it. An example with a web address of its own gets a folder, too.
//
//   node tools/build.mjs [--env local|prod] [--strict] [--relay http://localhost:8290/v1]
//
// --relay gives them our free AI allowance on this computer: see worker/dev.mjs.
//
// What is missing or can't be built is named and left out, and the rest is still built.
// With --strict that ends with an error, and so does a link to a file that nobody has made. It also
// looks at every table once more. That is what you want before putting anything online.

import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { buildOnline } from "../examples/build.mjs";
import { agesFile } from "./ages.mjs";
import { sayWebsites } from "./agentic.mjs";
import { buildDesks } from "./build-desks.mjs";
import { emptyComments } from "./comments.mjs";
import { epochFile } from "./epoch.mjs";
import { alone, bringUpToDate, exists, inRoot, isStarted, readJson } from "./files.mjs";
import { headersFile } from "./headers.mjs";
import { completeHeads } from "./heads.mjs";
import { listPages } from "./listed.mjs";
import { buildHospitals } from "./hospitals.mjs";
import { missingIn } from "./missing.mjs";
import { hospitalsOf, originsOf, sitesOf, withoutCopies } from "./origins.mjs";
import { preload } from "./preload.mjs";
import { REGIONS } from "./regions.mjs";
import { signsFiles } from "./signs.mjs";

const RUNTIME = inRoot("vendor", "skills", "agentify-website", "runtime");
/** How a site or one of its pages is made is for us, not for visitors. */
const isForUs = (file) => file === "site.json" || path.basename(file) === "build.mjs";

/**
 * Builds everything.
 *
 * :param env: which set of addresses to use, "local" or "prod"
 * :param origins: other addresses than those in origins.json
 * :param out: the folder to build into
 * :param sites: the folder with their own files
 * :param strict: whether to follow every link, too
 * :return: { built, problems }, two lists of sentences
 */
export async function build({
  env = "local",
  origins = originsOf(env),
  out = inRoot("dist", env),
  sites = inRoot("sites"),
  strict = false,
} = {}) {
  return alone(`${out}.lock`, async () => {
    const work = new Work({ env, origins, out, sites });
    const shared = await work.readShared();
    // The main site comes last: its epoch.json names files of all the others.
    await work.try("evidence", () => work.site({ folder: "evidence", name: "evidence", shared }));
    await work.try("recovery", () => work.site({ folder: "recovery", name: "recovery", shared }));
    const data = await work.try("the desks", () => buildDesks());
    if (data) {
      for (const region of REGIONS)
        await work.try(`desks-${region.id}`, () => work.region({ region, data: path.join(data, region.id), shared }));
      await work.try("main", () => work.main({ data, shared }));
      await work.try("the hospitals", () => work.hospitals(shared));
    }
    await rm(work.staging, { recursive: true, force: true });
    // Links go from one web address to another, so all of them have to be there first.
    if (strict && work.problems.length === 0) work.problems.push(...(await missingInAll(origins, out, shared.desks)));
    return { built: work.built, problems: work.problems };
  });
}

/** What is missing at all our addresses, with those of the hospitals. */
export async function missingInAll(origins, out, desks) {
  const hospitals = hospitalsOf(origins, desks ?? []),
    named = (what) => Object.fromEntries(hospitals.map((hospital) => [hospital.name, hospital[what]]));
  return missingIn({ ...sitesOf(origins), ...named("origin") }, out, named("behind"));
}

/**
 * Builds the examples that have a web address of their own, such as the made-up garden club. They are no
 * part of build(), because they stand beside our websites and are not counted among them.
 *
 * :param: as for build()
 * :return: { built, problems }, as from build()
 */
export async function buildExamples({
  env = "local",
  origins = originsOf(env),
  out = inRoot("dist", env),
  strict = false,
} = {}) {
  return alone(`${out}.lock`, async () => {
    const examples = origins.examples ?? {},
      staging = `${out}.new`,
      built = [],
      problems = [];
    for (const example of Object.keys(examples)) {
      try {
        await buildOnline({ example, origins, out: path.join(staging, example) });
        built.push(sayFiles(example, await bringUpToDate(path.join(out, example), [path.join(staging, example)])));
      } catch (error) {
        problems.push(`${example}: ${error.message}`);
      }
    }
    await rm(staging, { recursive: true, force: true });
    if (strict && problems.length === 0) problems.push(...(await missingIn(examples, out)));
    return { built, problems };
  });
}

const sayFiles = (name, { files, changed }) =>
  `${name.padEnd(22)} ${String(files).padStart(5)} files, ${changed} of them new or changed`;

class Work {
  built = [];
  problems = [];

  constructor({ env, origins, out, sites }) {
    Object.assign(this, { env, origins, out, sites, staging: `${out}.new` });
  }

  async try(name, work) {
    try {
      return await work();
    } catch (error) {
      this.report(`${name}: ${error.message}`);
      return null;
    }
  }

  /** The nine regions are built from one folder, so they often have the same thing to say. */
  report(problem) {
    if (!this.problems.includes(problem)) this.problems.push(problem);
  }

  /** What every build script in sites/ gets to see. */
  async readShared() {
    const optional = async (...parts) =>
      readJson(inRoot(...parts)).catch(() => {
        this.report(`${parts.join("/")} is not there yet, so everything is built without it.`);
        return null;
      });
    const catalogue = await readJson(inRoot("shared", "catalogue", "catalogue.json"));
    return {
      catalogue,
      desks: await optional("data", "desks.json"),
      facts: await optional("shared", "catalogue", "facts.json"),
    };
  }

  main({ data, shared }) {
    return this.site({
      folder: "main",
      name: "main",
      shared,
      prepare: async (out) => {
        await cp(inRoot("data", "desks.json"), path.join(out, "desks.json"));
        const ages = await agesFile(shared.catalogue);
        await writeFile(path.join(out, "ages.json"), ages);
        await writeFile(
          path.join(out, "epoch.json"),
          await epochFile({ data, origins: this.origins, out: this.out, catalogue: shared.catalogue, ages }),
        );
        for (const [name, lines] of Object.entries(await signsFiles(this.sites)))
          await writeFile(path.join(out, name), `${JSON.stringify(lines, null, 1)}\n`);
      },
    });
  }

  region({ region: { id, name }, data, shared }) {
    const origin = this.origins.desks[id],
      ownAt = new Map(hospitalsOf(this.origins, shared.desks).map((hospital) => [hospital.folder, hospital.origin]));
    const desks = shared.desks
      .filter((desk) => desk.region === id)
      .map((desk) => {
        const folder = desk.code.toLowerCase(),
          own = ownAt.get(folder);
        // `url` is the whole address of its website, and `link` the way there from the region's page.
        return { ...desk, folder, url: `${own ?? `${origin}/${folder}`}/`, link: own ? `${own}/` : `${folder}/` };
      });
    return this.site({
      folder: "desk",
      name: `desks-${id}`,
      shared,
      region: { id, name, origin, desks, data },
      also: data,
    });
  }

  /** The websites of the hospitals that have addresses of their own. */
  async hospitals({ desks }) {
    const hospitals = hospitalsOf(this.origins, desks);
    if (hospitals.length === 0) return;
    const files = await buildHospitals(hospitals, { out: this.out, staging: this.staging });
    this.built.push(sayFiles(`${hospitals.length} hospitals`, files));
  }

  /**
   * Builds what one web address serves.
   *
   * :param folder: its folder in sites/
   * :param name: the name of the folder to build
   * :param region: for the desks of a region, which one
   * :param also: a folder whose files are taken over as they are, such as a region's tables. Where the
   *   folder's own build script makes the same file, that one counts
   * :param prepare: adds files before the folder's own build script runs
   */
  async site({ folder, name, shared, region, also, prepare }) {
    const from = path.join(this.sites, folder);
    const settings = await readJson(path.join(from, "site.json")).catch(() => null);
    const out = path.join(this.staging, name);
    await rm(out, { recursive: true, force: true });
    await mkdir(out, { recursive: true });

    if (settings) {
      await cp(from, out, { recursive: true, filter: (file) => !isForUs(path.relative(from, file)) });
      for (const part of settings.shared ?? [])
        await cp(inRoot("shared", part), path.join(out, part), { recursive: true });
      // Counting uses the kit itself, so that there is only one copy of the arithmetic.
      if (settings.shared?.includes("count"))
        await cp(inRoot("kit", "lib"), path.join(out, "kit", "lib"), { recursive: true });
      if (settings.runtime) await cp(RUNTIME, path.join(out, "runtime"), { recursive: true });
    } else {
      this.report(
        `sites/${folder}/site.json is missing, so ${region ? "the desks have" : `${name} has`} no pages yet.`,
      );
    }
    await prepare?.(out);
    const script = path.join(from, "build.mjs");
    if (settings && (await exists(script))) {
      const { default: buildSite } = await import(pathToFileURL(script).href);
      await buildSite({
        env: this.env,
        origins: this.origins,
        root: inRoot(),
        out,
        ...shared,
        ...(region ? { region } : {}),
      });
    }
    await emptyComments(out);
    await preload(out);
    await completeHeads(out, region?.origin ?? this.origins[folder]);
    await listPages(out, region?.origin ?? this.origins[folder]);
    // Some programs ask for the icon here, whatever a page says.
    if (settings) await cp(inRoot("tools", "favicon.ico"), path.join(out, "favicon.ico"));
    if (!(await exists(path.join(out, "_headers")))) await writeFile(path.join(out, "_headers"), headersFile());
    if (!(await exists(path.join(out, "404.html"))))
      await cp(inRoot("tools", "not-found.html"), path.join(out, "404.html"));

    this.built.push(sayFiles(name, await bringUpToDate(path.join(this.out, name), [also, out].filter(Boolean))));
  }
}

/** A folder in sites/ that nothing here knows about would be forgotten without a word. */
async function unknownSites() {
  const known = new Set(["main", "evidence", "recovery", "desk"]);
  const found = await readdir(inRoot("sites"), { withFileTypes: true });
  return found
    .filter((entry) => entry.isDirectory() && !known.has(entry.name))
    .map(({ name }) => `sites/${name} is not one of the folders this tool knows.`);
}

async function main() {
  const { values } = parseArgs({
    options: {
      env: { type: "string", default: "local" },
      strict: { type: "boolean", default: false },
      relay: { type: "string" },
    },
  });
  const origins = originsOf(values.env);
  if (values.relay) origins.relay = values.relay;
  if (values.strict) await buildDesks({ strict: true });
  const { built, problems } = await build({ env: values.env, origins, strict: values.strict });
  const examples = await buildExamples({ env: values.env, origins, strict: values.strict });
  problems.push(...examples.problems, ...(await unknownSites()));
  console.log([...built, ...examples.built].join("\n"));
  if (problems.length > 0)
    console.log(`\nNot everything is there:\n${problems.map((problem) => `  ${problem}`).join("\n")}`);
  const hospitals = hospitalsOf(origins, await readJson(inRoot("data", "desks.json")).catch(() => []));
  const names = withoutCopies([...Object.keys(sitesOf(origins)), ...hospitals.map(({ name }) => name)]),
    websites = await sayWebsites(inRoot("dist", values.env), names);
  console.log(
    `\nBuilt into dist/${values.env}: ${websites}, and beside them the example ${Object.keys(origins.examples).join(", ")}. ${values.env === "local" ? 'Run "npm run serve" to see them.' : ""}`.trimEnd(),
  );
  if (values.strict && problems.length > 0) process.exitCode = 1;
}

if (isStarted(import.meta)) {
  await main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
