import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { catalogueHash } from "../kit/lib/catalogue.js";
import { checkRegionFile, FORMAT, parseFile } from "../kit/lib/region.js";
import { textsOn } from "../shared/agents/card-texts.js";
import { inRoot, sha256 } from "./files.mjs";
import { REGIONS } from "./regions.mjs";

/**
 * epoch.json, the start of the chain of hashes. The page trusts what comes with it, and this file
 * says exactly which files to accept from our other eleven web addresses.
 *
 * :param data: the folder with the nine regions, from build-desks.mjs
 * :param out: the folder with what is built so far. In a region's site, our build has named the files
 *   it added in the list of desks, so that list counts before the one in `data`. The cards of the two
 *   partner desks, what these say in other languages, the numbers of their studies and their plans are there, too
 * :param ages: the text of ages.json, from ages.mjs
 */
export async function epochFile({ data, origins, out, catalogue, ages }) {
  const built = (...file) => readFile(path.join(out, ...file)).catch(() => null);
  const regions = await Promise.all(
    REGIONS.map(async ({ id, name }) => {
      const file = (await built(`desks-${id}`, "region.json")) ?? (await readFile(path.join(data, id, "region.json")));
      const region = parseFile(file.toString("utf8"), "region.json");
      await checkRegionFile(region);
      const { epoch, noise, desks, bundles } = region;
      const pins = Object.fromEntries(Object.entries(bundles).map(([question, { bin }]) => [question, bin]));
      return {
        id,
        name,
        origin: origins.desks[id],
        epoch,
        noise,
        desks: desks.length,
        sha256: sha256(file),
        bundles: pins,
        ...(origins.hospital && { websites: { at: origins.hospital, codes: desks.map(({ code }) => code) } }),
      };
    }),
  );
  const cards = {},
    plans = {},
    studies = {},
    translated = {};
  for (const partner of ["evidence", "recovery"]) {
    const pin = (name, file) => ({ url: `${origins[partner]}/${name}`, sha256: sha256(file) });
    const [shelf, plan, numbers] = await Promise.all(
      ["cards.json", "plan.json", "studies.json"].map((name) => built(partner, name)),
    );
    if (shelf) cards[partner] = pin("cards.json", shelf);
    if (plan) plans[partner] = pin("plan.json", plan);
    if (numbers) studies[partner] = pin("studies.json", numbers);
    const texts = shelf ? [JSON.parse(shelf)].flat().flatMap(textsOn) : [];
    for (const name of await readdir(path.join(out, partner)).catch(() => [])) {
      if (!/^cards\.[a-z]{2}\.json$/.test(name)) continue;
      const file = await built(partner, name),
        known = JSON.parse(file);
      // `whole` says whether every text of its cards is there: before a yes, the page tells in which language the answer will be.
      (translated[path.basename(name, ".json")] ??= {})[partner] = {
        ...pin(name, file),
        whole: texts.every((text) => Object.hasOwn(known, text)),
      };
    }
  }
  const epoch = {
    format: FORMAT,
    source: origins.source ?? null, // Check our work links to the code once this is there
    examples: origins.examples ?? {}, // made-up websites that ask ours. "How it works" and the kit page link to the garden club
    catalogue: await catalogueHash(catalogue),
    desks: sha256(await readFile(inRoot("data", "desks.json"))),
    ages: sha256(ages),
    regions,
    cards,
    plans,
    studies,
    ...translated, // "cards.es", "cards.zh"
  };
  return `${JSON.stringify(epoch, null, 1)}\n`;
}
