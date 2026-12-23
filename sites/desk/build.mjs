// Makes every hospital's desk of one region an agentic site at its own address, such as
// /rrf/. All of them share one copy of the runtime and of the code at the region's address.

import { readFile, writeFile } from "node:fs/promises";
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
    peers: [built.origins.main],
    bridgeModule: "../../bridge/bridge-actions.js",
  })));
  // The bridge gives our own main page another answer than the rest of the web. And the desk's own page
  // asks that site when a question is about people that only all desks together can speak for. It also
  // sends visitors there who would like to ask an AI, because the free one is not for the desks: see
  // tools/origins.mjs.
  const { main, relay } = built.origins;
  await writeFile(path.join(out, "bridge", "main-page.js"), `export const MAIN_PAGE = ${JSON.stringify(main)};\nexport const HAS_FREE_AI = ${Boolean(relay)};\n`);
  await writePages({ out, region, ...built });
  await dropBuildFiles(out);
}
