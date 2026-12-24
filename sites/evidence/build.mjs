// Makes the evidence desk an agentic site that any other site can ask.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { dropBuildFiles, publishAgents } from "../../shared/agents/build/publish.mjs";
import { writePage } from "./js/page/build/page.mjs";

export default async function buildEvidence({ out, ...built }) {
  await publishAgents({
    out,
    brand: "The evidence desk of A Hundred Like You",
    network: { name: "evidence", text: await readFile(new URL("agents/evidence.hocon", import.meta.url), "utf8") },
    aliases: ["evidence_desk", "research"],
    pageActions: ["find_evidence"],
    bridgeActions: [],
    relay: built.origins.relay || null,
    links: JSON.parse(await readFile(new URL("links.json", import.meta.url), "utf8")),
  });
  // The bridge gives our own main page another answer than the rest of the web. And the page says from the
  // start whether our free AI is on.
  await writeFile(path.join(out, "bridge", "main-page.js"), `export const MAIN_PAGE = ${JSON.stringify(built.origins.main)};\nexport const HAS_FREE_AI = ${Boolean(built.origins.relay)};\n`);
  await writePage({ out, ...built });
  await dropBuildFiles(out);
}
