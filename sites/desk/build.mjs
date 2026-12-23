// Makes every hospital's desk of one region an agentic site at its own address, such as
// /rrf/. All of them share one copy of the runtime and of the code at the region's address.

import { readFile } from "node:fs/promises";
import path from "node:path";
import { dropBuildFiles, publishAgents } from "../../shared/agents/build/publish.mjs";
import { writePages } from "./js/page/build/pages.mjs";

export default async function buildRegion({ out, region, ...built }) {
  const text = await readFile(new URL("agents/desk.hocon", import.meta.url), "utf8");
  await Promise.all(region.desks.map(({ code, name, folder }) => publishAgents({
    out: path.join(out, folder),
    up: "../",
    brand: `Answers from people operated on at ${name}`,
    network: { name: "desk", text, fill: { hospital: name } },
    aliases: ["my_hospital_desk", "outcome_desk", code.toLowerCase()],
    pageActions: ["how_did_it_go"],
    bridgeActions: [],
    bridgeModule: "../../bridge/bridge-actions.js",
  })));
  await writePages({ out, region, ...built });
  await dropBuildFiles(out);
}
