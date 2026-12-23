// Makes the evidence desk an agentic site that any other site can ask.

import { readFile } from "node:fs/promises";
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
    links: JSON.parse(await readFile(new URL("links.json", import.meta.url), "utf8")),
  });
  await writePage({ out, ...built });
  await dropBuildFiles(out);
}
