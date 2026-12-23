// Makes the recovery desk an agentic site that any other site can ask.

import { readFile } from "node:fs/promises";
import { dropBuildFiles, publishAgents } from "../../shared/agents/build/publish.mjs";
import { writePage } from "./js/page/build/page.mjs";

export default async function buildRecovery({ out, ...built }) {
  await publishAgents({
    out,
    brand: "The recovery desk of A Hundred Like You",
    network: { name: "recovery", text: await readFile(new URL("agents/recovery.hocon", import.meta.url), "utf8") },
    aliases: ["recovery_desk", "first_weeks"],
    pageActions: ["first_weeks"],
    bridgeActions: [],
    links: JSON.parse(await readFile(new URL("links.json", import.meta.url), "utf8")),
  });
  await writePage({ out, ...built });
  await dropBuildFiles(out);
}
