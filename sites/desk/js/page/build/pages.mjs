// Puts the pages of a region in place: one for the region at its address, and one for each desk in
// the desk's folder. The templates and these modules are not part of the site.

import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { numbersIn } from "./cloth.mjs";
import { deskPage } from "./desk.mjs";
import { fill } from "./html.mjs";
import { regionPage } from "./region.mjs";

/** The question whose hidden tables are on show. */
const SHOWN = "knee-kneel";

const template = (name) => readFile(new URL(`../../../${name}`, import.meta.url), "utf8");
const readJson = async (file) => JSON.parse(await readFile(file, "utf8"));

/** Takes what tools/build.mjs hands to a region's build. */
export async function writePages({ out, root, origins, region, catalogue, facts, desks: all }) {
  const main = origins.main;
  const research = (name) => readJson(path.join(root, "research", "results", name));
  const tested = await research("hospital_limits.json").catch(() => null);
  const { typical_goal: ranking } = await research("hospitals.json");
  const desks = await Promise.all(region.desks.map(async (desk) => {
    const from = path.join(region.data, desk.folder);
    const { figures } = await readJson(path.join(from, "own.json"));
    const { statement } = await readJson(path.join(from, "desk.json"));
    return { ...desk, figures, statement, table: numbersIn(await readFile(path.join(from, "tables", `${SHOWN}.bin`))) };
  }));

  const page = await template("index.html");
  await Promise.all(desks.map((desk) => writeFile(path.join(out, desk.folder, "index.html"), fill(page, deskPage({ desk, region, catalogue, facts, tested, main })))));

  const question = catalogue.questions.find(({ id }) => id === SHOWN);
  await writeFile(path.join(out, "index.html"), fill(await template("region.html"), regionPage({ region: { ...region, desks }, question, catalogue, facts, all, ranking, main })));
  await rm(path.join(out, "region.html"));
  await rm(path.join(out, "js", "page", "build"), { recursive: true });
}
