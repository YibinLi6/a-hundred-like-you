// Writes everything that makes a folder an agentic site: the manifest, the network, the
// discovery files and the bridge through which other sites' agents reach it.

import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { compileNetwork } from "./network.mjs";

const TAGS = [
  "agentified-website",
  "health",
  "patient-reported-outcomes",
  "hip-replacement",
  "knee-replacement",
  "surgery",
];
// The visitor's own AI starts at the runtime's default provider.
const BYOK_ROUTER = "https://api.otari.ai/api/v1";

const BRIDGE_PAGE = (up) => `<!doctype html>
<!--
  Other agent sites load this page in a hidden frame before they run this site's network.
  It shares only the reads that bridge-actions.js registers. Do not block framing for this
  folder.
-->
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="robots" content="noindex">
    <title>Action bridge</title>
    <script type="module" src="${up}runtime/action-bridge.js"></script>
  </head>
  <body></body>
</html>
`;

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * :param out: the folder that becomes an agentic site
 * :param up: the way from that folder to the root of its origin, "./" or "../"
 * :param network: { name, text, fill, labels, also } for compileNetwork
 * :param more: further networks for other sites to call, each { name, text, fill, labels, aliases }.
 *   They stand after the first one, which is the page's own.
 * :param brand: the site's name
 * :param aliases: other names a caller may use for the network
 * :param pageActions: the names of the actions its own page offers its agents
 * :param bridgeActions: the names of the reads it shares with every site
 * :param about: what each of these actions does and takes, for compileNetwork
 * :param bridgeModule: the module with those reads, from the bridge folder
 * :param peers: the origins its agents may contact, and peerNote: who they are. Whoever has some has to say so
 * :param relay: the address of our free AI allowance, if this site may use it
 * :param links: the site's links.json, if it has link slots
 */
export async function publishAgents({
  out,
  up = "./",
  network,
  more = [],
  brand,
  aliases = [],
  pageActions,
  bridgeActions,
  about = {},
  bridgeModule = "./bridge-actions.js",
  peers = [],
  peerNote = "",
  relay = null,
  theme = "#F9C22E",
  links = null,
}) {
  if (peers.length && !peerNote) throw new Error(`${brand} may ask other sites, and its manifest has to say which.`);
  const agentTools = [...pageActions, ...bridgeActions];
  const networks = [{ ...network, aliases }, ...more].map((one) => ({
    aliases: [],
    ...one,
    ...compileNetwork({ ...one, agentTools, about }),
  }));
  const [{ name, frontMan, config }] = networks;
  const manifest = {
    brand,
    networks: networks.map(({ name, frontMan, config: { metadata } }) => ({
      name,
      front_man: frontMan,
      hocon: `./${name}.network.json`,
      description: metadata.description,
      tags: TAGS,
      sample_queries: metadata.sample_queries,
    })),
    llm_router: {
      base_url: relay || BYOK_ROUTER,
      mock: false,
      byok_router: BYOK_ROUTER,
      ...(relay ? { publisher_funded: true } : {}),
    },
    allowed_peers: peers,
    peer_policy: { mode: "closed", deny_origins: [], note: peerNote || "This site calls no other site." },
    agent_mcp: {
      protocol: "nsdeploy-agent-mcp/v1",
      network: name,
      front_man: frontMan,
      available: false,
      reason: "This is a static site. Other sites run this network in the visitor's browser.",
    },
    theme: { primary: theme },
    linking: {
      protocol: "nsdeploy-link/v1",
      exports: networks.map(({ name, frontMan, aliases }) => ({
        network: name,
        front_man: frontMan,
        aliases: [...new Set([name, frontMan, ...aliases])],
        url: name,
      })),
      imports: [],
      link_updates: { mode: "browser-local" },
    },
    deployment: {
      mode: "static",
      self_contained_runtime: true,
      browser_mock: false,
      direct_byok: true,
      direct_mcp_requires_cors: true,
      public_mcp_facade: false,
    },
    actions: { version: 1, module: `${up}agents/page-actions.js`, bridge: "./bridge/action-bridge.html", agentTools },
  };
  const files = {
    ...Object.fromEntries(networks.map(({ name, config }) => [`${name}.network.json`, json(config)])),
    "agent-manifest.json": json(manifest),
    "links.json": json({
      version: 1,
      networks: { ...Object.fromEntries(networks.map(({ name }) => [name, {}])), ...links?.networks },
    }),
    "agent-mcp.json": json(manifest.agent_mcp),
    ".well-known/nsdeploy.json": json(manifest.linking),
    ".well-known/nsdeploy-agent.json": json(manifest.agent_mcp),
    "bridge/action-bridge.html": BRIDGE_PAGE(up === "./" ? "../" : `../${up}`),
    "bridge/agent-manifest.json": json({ networks: [{ name }], actions: { version: 1, module: bridgeModule } }),
  };
  await Promise.all([".well-known", "bridge"].map((folder) => mkdir(path.join(out, folder), { recursive: true })));
  await Promise.all(Object.entries(files).map(([file, content]) => writeFile(path.join(out, file), content)));
  return { manifest, config };
}

/** These modules only build. They are not part of a site. */
export const dropBuildFiles = (out) => rm(path.join(out, "agents", "build"), { recursive: true, force: true });
