// Makes the recovery desk an agentic site that any other site can ask.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { agentIn } from "../../shared/agents/build/network.mjs";
import { dropBuildFiles, publishAgents } from "../../shared/agents/build/publish.mjs";
import { writePage } from "./js/page/build/page.mjs";

export default async function buildRecovery({ out, ...built }) {
  const read = (file) => readFile(new URL(file, import.meta.url), "utf8");
  await publishAgents({
    out,
    brand: "The recovery desk of A Hundred Like You",
    network: {
      name: "recovery",
      text: await read("agents/recovery.hocon"),
      also: [agentIn(await read("../main/agents/hundred.hocon"), "listener")],
    },
    aliases: ["recovery_desk", "first_weeks"],
    pageActions: ["first_weeks"],
    bridgeActions: [],
    relay: built.origins.relay || null,
    links: JSON.parse(await read("links.json")),
  });
  // The bridge gives our own main page another answer than the rest of the web. And the page says from the
  // start whether our free AI is on.
  await writeFile(
    path.join(out, "bridge", "main-page.js"),
    `export const MAIN_PAGE = ${JSON.stringify(built.origins.main)};\nexport const HAS_FREE_AI = ${Boolean(built.origins.relay)};\n`,
  );
  await writePage({ out, ...built });
  await dropBuildFiles(out);
}
