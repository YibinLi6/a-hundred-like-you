// Makes every hospital's desk of one region an agentic site in a folder, such as /rrf/. All of them share one
// copy of the runtime and of the code. Online each also has an address of its own: see tools/hospitals.mjs.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { dropBuildFiles, publishAgents } from "../../shared/agents/build/publish.mjs";
import { writePages } from "./js/page/build/pages.mjs";

/** What each desk's manifest says of the sites that its agent may ask. */
export const ASKS =
  "After the visitor's yes, this desk asks our other websites: A Hundred Like You, the evidence desk and the recovery desk.";

export default async function buildRegion({ out, region, ...built }) {
  const text = await readFile(new URL("agents/desk.hocon", import.meta.url), "utf8");
  const { main, evidence, recovery, relay } = built.origins;
  const partners = {
    people_url: `${main}/people_like`,
    evidence_url: `${evidence}/evidence`,
    recovery_url: `${recovery}/recovery`,
  };
  const labels = {
    [partners.people_url]: "A Hundred Like You",
    [partners.evidence_url]: "The evidence desk",
    [partners.recovery_url]: "The recovery desk",
  };
  await Promise.all(
    region.desks.map(({ code, name, folder }) =>
      publishAgents({
        out: path.join(out, folder),
        up: "../",
        brand: `Answers from people operated on at ${name}`,
        network: { name: "desk", text, fill: { hospital: name, ...partners }, labels },
        aliases: ["my_hospital_desk", "outcome_desk", code.toLowerCase()],
        pageActions: ["how_did_it_go"],
        bridgeActions: [],
        peers: [main, evidence, recovery],
        peerNote: ASKS,
        bridgeModule: "../../bridge/bridge-actions.js",
      }),
    ),
  );
  // The bridge gives our own main page another answer than the rest of the web. And the desk's own page
  // asks our other sites what it can't say itself. It also sends visitors to the main page who would
  // like to ask an AI, because the free one is not for the desks: see tools/origins.mjs.
  await writeFile(
    path.join(out, "bridge", "sites.js"),
    `export const SITES = ${JSON.stringify({ main, evidence, recovery })};\nexport const HAS_FREE_AI = ${Boolean(relay)};\n`,
  );
  await writePages({ out, region, ...built });
  await dropBuildFiles(out);
}
