// Adds the agents to the main site: the page's own network with the partners' addresses, the one
// for other sites, the manifest, and the bridge through which those sites can ask how it went for
// people like someone.

import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { questionList } from "../../shared/agents/build/network.mjs";
import { dropBuildFiles, publishAgents } from "../../shared/agents/build/publish.mjs";
import buildCheck from "./check/build.mjs";
import { IN_THE_NETWORK } from "./js/action-list.js";
import buildForHospitals from "./kit/for-hospitals/build.mjs";

/** What search engines and AI agents read first. {main} in them stands for the address of the main site. */
export const READ_FIRST = ["robots.txt", "sitemap.xml", "llms.txt"];
export const withAddresses = (text, origins) => text.replace(/\{(main|evidence|recovery)\}/g, (_, site) => origins[site]);

export default async function buildMain({ env, origins, out, catalogue }) {
  await buildCheck({ out: path.join(out, "check") });
  await buildForHospitals({ out: path.join(out, "kit", "for-hospitals"), address: `${origins.main}/kit/for-hospitals/` });
  const evidence = `${origins.evidence}/evidence`;
  const recovery = `${origins.recovery}/recovery`;
  await publishAgents({
    out,
    brand: "A Hundred Like You",
    network: {
      name: "hundred",
      text: await readFile(new URL("agents/hundred.hocon", import.meta.url), "utf8"),
      fill: { questions: questionList(catalogue), evidence_url: evidence, recovery_url: recovery },
      labels: { [evidence]: "The evidence desk", [recovery]: "The recovery desk" },
    },
    // Second, because the page itself runs the first one. docs/ASK-US.md is about this one.
    more: [{ name: "people_like", text: await readFile(new URL("agents/people_like.hocon", import.meta.url), "utf8"), fill: { site: `${origins.main}/` } }],
    aliases: ["a_hundred_like_you", "people_like_you"],
    pageActions: ["look", "propose_goals", "show_answer", "write_sheet"],
    bridgeActions: ["count_people_like"],
    about: IN_THE_NETWORK,
    peers: [origins.evidence, origins.recovery, ...Object.values(origins.desks)],
    relay: origins.relay || null,
    links: JSON.parse(await readFile(new URL("links.json", import.meta.url), "utf8")),
  });
  await dropBuildFiles(out);
  for (const name of READ_FIRST) await writeFile(path.join(out, name), withAddresses(await readFile(new URL(name, import.meta.url), "utf8"), origins));
  // The test page is for us, not for visitors.
  if (env !== "local") await rm(path.join(out, "dev"), { recursive: true, force: true });
}
