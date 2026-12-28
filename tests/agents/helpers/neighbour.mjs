// Stands in for a website of another team: the files that such a site publishes, at the address and in the shape
// of those we ask (sites/main/neighbours.json). The words in them are ours, but what it lets others read is as
// little as with the real one. Its agent thinks with the AI of whoever asks, so what it answers is up to the
// test's model. What the real one answered stands in tests/visit/fixtures/their-replies.json.

import { readFileSync } from "node:fs";
import path from "node:path";

const RUNTIME = new URL("../../../vendor/skills/agentify-website/runtime/", import.meta.url);
const TYPES = { ".js": "text/javascript", ".json": "application/json", ".html": "text/html" };
const OTARI = "https://api.otari.ai/api/v1";

const agent = (name, does, tools) => ({
  name,
  tools,
  instructions: `You are an assistant on a website. ${does} Facts come only from website_* tool results.`,
  function: {
    description: does,
    parameters: {
      type: "object",
      properties: { request: { type: "string", description: "The request in plain language." } },
      required: ["request"],
    },
  },
});
const listed = (action) => ({ name: `website_${action}`, toolbox: `website_${action}` });

// Two of the real one's 19 plants. It counts in weeks after the last spring frost, and a minus is before it.
const CATALOG = [
  {
    id: "bush-bean",
    name: "Bush bean",
    kind: "Tender",
    indoorWeeksBefore: null,
    transplantWeeksAfter: null,
    directWeeksAfter: [1, 2],
    daysToHarvest: [50, 65],
  },
  {
    id: "kale",
    name: "Kale",
    kind: "Hardy",
    indoorWeeksBefore: [4, 6],
    transplantWeeksAfter: [-2, 0],
    directWeeksAfter: [-4, -2],
    daysToHarvest: [50, 70],
  },
];

// `reads` are what it shares with other sites: { name: { takes, gives } }. `own` are for its own page.
const SHAPES = {
  // Its agents name the reads they may use, and one has a helper. From other sites that helper could only
  // guess, because the one read it has is not shared.
  sow_clock: {
    own: ["get_site_state"],
    reads: { get_crop_catalog: { takes: {}, gives: { catalog: CATALOG, today: "2026-12-23" } } },
    agents: [
      agent("gardener", "Tells what can be sown when.", [
        "planner",
        "website_get_site_state",
        "website_get_crop_catalog",
      ]),
      agent("planner", "Knows the visitor's plan.", ["website_get_site_state"]),
      listed("get_site_state"),
      listed("get_crop_catalog"),
    ],
  },
  // It has one agent that names no reads, and so gets them all.
  endpoint_primer: {
    own: [],
    reads: {
      list_terms: { takes: {}, gives: { terms: ["confidence interval"] } },
      explain_term: {
        takes: { term: { type: "string" } },
        gives: { means: "Where the true figure most likely lies." },
      },
    },
    agents: [agent("explainer", "Explains words from medical research.", [])],
  },
  // Our code asks this one, without an agent. citeguard.mjs lets it answer about each study.
  citeguard_desk: {
    own: ["get_desk_state"],
    reads: { audit_doi: { takes: { query: { type: "string" } }, gives: { ok: false } } },
    agents: [agent("desk", "Tells whether a study has been withdrawn.", ["website_audit_doi"]), listed("audit_doi")],
  },
};

/**
 * :param url: the address of its network, as neighbours.json has it
 * :param change: (files) => { path: text } what is different about this one. null takes a file away
 * :return: { origin, folder, fileAt(address) }, where fileAt gives { type, body }, or null
 */
export function neighbour({ url, change = () => ({}) }) {
  const folder = new URL("./", url).href,
    name = url.slice(folder.length),
    { own, reads, agents } = SHAPES[name];
  const json = (value) => JSON.stringify(value, null, 2);
  const usual = {
    "agent-manifest.json": json({
      brand: "Somebody else's website",
      networks: [
        {
          name,
          front_man: agents[0].name,
          hocon: `./${name}.network.json`,
          description: agents[0].function.description,
          tags: ["agentified-website"],
          sample_queries: ["What can you do?"],
        },
      ],
      llm_router: { base_url: OTARI, mock: false, byok_router: OTARI },
      allowed_peers: [],
      linking: {
        protocol: "nsdeploy-link/v1",
        exports: [{ network: name, front_man: agents[0].name, aliases: [name], url: name }],
        imports: [],
        link_updates: { mode: "browser-local" },
      },
      actions: {
        version: 1,
        module: "./site-actions.js",
        bridge: "./bridge/action-bridge.html",
        agentTools: [...own, ...Object.keys(reads)],
      },
    }),
    "links.json": json({ version: 1, networks: { [name]: {} } }),
    [`${name}.network.json`]: json({
      metadata: { description: agents[0].function.description },
      llm_config: { model_name: "gpt-4o-mini" },
      max_steps: 12,
      tools: agents,
    }),
    "bridge/action-bridge.html": `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Bridge</title><script type="module" src="../runtime/action-bridge.js"></script></head><body></body></html>`,
    "bridge/agent-manifest.json": json({
      networks: [{ name }],
      actions: { version: 1, module: "./bridge-actions.js" },
    }),
    "bridge/bridge-actions.js": `const READS = ${json(reads)};
export function registerActions({ register }) {
  for (const [name, { takes, gives }] of Object.entries(READS)) {
    register({ name, description: name, effect: "read", availability: "bridge", callerOrigins: ["*"], inputSchema: { type: "object", properties: takes }, execute: async () => gives });
  }
}
`,
  };
  const files = { ...usual, ...change(usual) };
  const read = (file) =>
    file.startsWith("runtime/")
      ? readFileSync(new URL(file.slice("runtime/".length), RUNTIME), "utf8")
      : (files[file] ?? null);
  const fileAt = (address) => {
    if (!address.startsWith(folder)) return null;
    const file = new URL(address).pathname.slice(new URL(folder).pathname.length),
      body = read(file);
    return body === null ? null : { type: TYPES[path.extname(file)] ?? "text/plain", body };
  };
  return { origin: new URL(url).origin, folder, fileAt };
}

/**
 * Answers in the place of the real one for the pages of a browser: await openIn(page.context(), neighbour({ url })).
 * With isSilent nothing ever comes back.
 */
export const openIn = (context, { folder, fileAt }, { isSilent = false } = {}) =>
  context.route(`${folder}**`, (route) => {
    if (isSilent) return null;
    const file = fileAt(route.request().url()),
      headers = { "Access-Control-Allow-Origin": "*" };
    return route.fulfill(
      file
        ? { headers, contentType: `${file.type}; charset=utf-8`, body: file.body }
        : { headers, status: 404, body: "Not found" },
    );
  });
