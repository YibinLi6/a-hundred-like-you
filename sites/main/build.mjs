// Adds the agents to the main site: the page's own network with the partners' addresses, the one
// for other sites, the manifest, and the bridge through which those sites can ask how it went for
// people like someone.

import { cp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { questionList } from "../../shared/agents/build/network.mjs";
import { dropBuildFiles, publishAgents } from "../../shared/agents/build/publish.mjs";
import { aiButton } from "../desk/js/page/build/ai.mjs";
import buildCheck from "./check/build.mjs";
import { originsByRegion } from "../../tools/origins.mjs";
import { cast, drawPerson, SCENES, SvgPen } from "../../shared/crowd/person.js";
import { IN_THE_NETWORK } from "./js/action-list.js";
import buildForHospitals from "./kit/for-hospitals/build.mjs";

/** Other teams' websites that a visitor can ask: see js/neighbour-list.js. */
const { neighbours, byCode } = JSON.parse(await readFile(new URL("neighbours.json", import.meta.url), "utf8")),
  NEIGHBOURS = [...neighbours, ...byCode];

/** What search engines and AI agents read first. {main} in them stands for the address of the main site, and so on. */
export const READ_FIRST = ["robots.txt", "sitemap.xml", "llms.txt"];
export const withAddresses = (text, origins) =>
  text.replace(/\{(main|evidence|recovery|ask)\}/g, (_, site) => origins[site]);

/** The files of the page's agents alone. */
export async function publishMain({ origins, out, catalogue, desks = [] }) {
  const hospitals = originsByRegion(origins, desks);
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
    more: [
      {
        name: "people_like",
        text: await readFile(new URL("agents/people_like.hocon", import.meta.url), "utf8"),
        fill: { site: `${origins.main}/` },
      },
    ],
    aliases: ["a_hundred_like_you", "people_like_you"],
    pageActions: ["look", "propose_goals", "show_answer", "compare", "write_sheet"],
    bridgeActions: ["count_people_like"],
    about: IN_THE_NETWORK,
    peers: [
      origins.evidence,
      origins.recovery,
      ...Object.values(hospitals).flat(),
      ...new Set(NEIGHBOURS.map(({ url }) => new URL(url).origin)),
    ],
    peerNote: `Our own desks, and websites of other teams: ${NEIGHBOURS.map(({ name }) => name).join(", ")}.`,
    relay: origins.relay || null,
    links: JSON.parse(await readFile(new URL("links.json", import.meta.url), "utf8")),
  });
  // What is not counted here, one of our two desks with cards may know. The bridge tells other websites where. And
  // js/pulled.js cuts off one of these addresses.
  await writeFile(
    path.join(out, "bridge", "sites.js"),
    `export const SITES = ${JSON.stringify({ evidence: origins.evidence, recovery: origins.recovery })};
export const DESKS = ${JSON.stringify(hospitals)};\n`,
  );
}

/** One of the hundred on the first screen, who holds up an example of an answer. As a picture she is there before any script. */
export function drawHer() {
  const pen = new SvgPen(1, 1);
  drawPerson(pen, { who: cast()[95], pose: "holdUp", size: 310, colours: SCENES.arrive, edge: true });
  pen.crop();
  return pen.toString();
}

/** The film of one visit, which GitHub does not play, on a page of our own. The repository has it once. */
async function addFilm({ out, source }) {
  const film = "visit-without-a-cut.mp4",
    page = path.join(out, "index.html");
  await cp(new URL(`../../docs/checks/${film}`, import.meta.url), path.join(out, film));
  await writeFile(
    page,
    (await readFile(page, "utf8")).replaceAll("{source}", () => source),
  );
}

export default async function buildMain({ env, origins, out, catalogue, desks }) {
  await buildCheck({ out: path.join(out, "check") });
  await buildForHospitals({
    out: path.join(out, "kit", "for-hospitals"),
    address: `${origins.main}/kit/for-hospitals/`,
  });
  await publishMain({ origins, out, catalogue, desks: desks ?? [] });
  await dropBuildFiles(out);
  await writeFile(path.join(out, "her.svg"), drawHer());
  // Where our free AI answers, the button in the header says so from the start, as on the pages of our desks.
  const page = path.join(out, "index.html"),
    html = await readFile(page, "utf8");
  if (origins.relay)
    await writeFile(
      page,
      html.replace(/<button type="button" id="ai">[^<]*<\/button>/, () => aiButton(true).code),
    );
  for (const name of READ_FIRST)
    await writeFile(
      path.join(out, name),
      withAddresses(await readFile(new URL(name, import.meta.url), "utf8"), origins),
    );
  await addFilm({ out: path.join(out, "visit"), source: origins.source });
  // The test page is for us, not for visitors.
  if (env !== "local") await rm(path.join(out, "dev"), { recursive: true, force: true });
}
