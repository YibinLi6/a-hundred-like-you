// The network files, the manifests and their limits. Our builder has to give the same network as
// the official script, only without a process for each of the hospitals.

import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { promisify } from "node:util";
import { agentIn, compileNetwork, questionList } from "../../shared/agents/build/network.mjs";
import { publishAgents } from "../../shared/agents/build/publish.mjs";
import { ASKS } from "../../sites/desk/build.mjs";
import { staysAsItIs } from "../../tools/comments.mjs";
import { AgentNetwork } from "../../vendor/skills/agentify-website/runtime/kernel.js";
import { bodyHasKey } from "../../worker/src/keys.js";
import { catalogue, load, read, rootPath } from "./helpers/source.mjs";

const run = promisify(execFile);
const OFFICIAL = path.join(rootPath, "vendor/skills/agentify-website");
const DESKS = JSON.parse(read("data/desks.json"));
const LONGEST_NAME = DESKS.map(({ name }) => name).sort((one, other) => other.length - one.length)[0];
const [EVIDENCE, RECOVERY, PEOPLE] = [
  "http://localhost:8261/evidence",
  "http://localhost:8262/recovery",
  "http://localhost:8260/people_like",
];
const LISTENER = agentIn(read("sites/main/agents/hundred.hocon"), "listener");

const SITES = {
  hundred: {
    file: "sites/main/agents/hundred.hocon",
    page: ["look", "propose_goals", "show_answer", "compare", "write_sheet"],
    bridge: ["count_people_like"],
    fill: { questions: questionList(catalogue), evidence_url: EVIDENCE, recovery_url: RECOVERY },
    labels: { [EVIDENCE]: "The evidence desk", [RECOVERY]: "The recovery desk" },
  },
  people_like: {
    file: "sites/main/agents/people_like.hocon",
    fill: { site: "http://localhost:8260/" },
    page: [],
    bridge: ["count_people_like"],
  },
  evidence: { file: "sites/evidence/agents/evidence.hocon", also: [LISTENER], page: ["find_evidence"], bridge: [] },
  recovery: { file: "sites/recovery/agents/recovery.hocon", also: [LISTENER], page: ["first_weeks"], bridge: [] },
  desk: {
    file: "sites/desk/agents/desk.hocon",
    page: ["how_did_it_go"],
    bridge: [],
    fill: { hospital: LONGEST_NAME, people_url: PEOPLE, evidence_url: EVIDENCE, recovery_url: RECOVERY },
    labels: { [PEOPLE]: "A Hundred Like You", [EVIDENCE]: "The evidence desk", [RECOVERY]: "The recovery desk" },
  },
};
const compile = (name) => {
  const { file, fill, labels, also, page, bridge } = SITES[name];
  return compileNetwork({ text: read(file), name, fill, labels, also, agentTools: [...page, ...bridge] });
};

/** A network with one agent, without its list of page actions and their entries. */
const unlisted = (config) => ({
  ...config,
  tools: config.tools
    .filter(({ toolbox }) => !toolbox)
    .map((agent) => ({ ...agent, tools: agent.tools.filter((tool) => !String(tool).startsWith("website_")) })),
});

/** Our page asks these itself. The official script stops at an agent that no other one has as a tool. Its check of the finished website doesn't. */
const ASKED_BY_THE_PAGE = [LISTENER.name, "go_between"];
const withoutThose = (config) => ({
  ...config,
  tools: config.tools.filter(({ name }) => !ASKED_BY_THE_PAGE.includes(name)).map(({ args, ...agent }) => agent),
});
const cutOut = (text) =>
  ASKED_BY_THE_PAGE.reduce(
    (rest, name) =>
      rest.replace(
        new RegExp(`,\\s*(?:#.*\\s+)*\\{\\s*"name": "${name}"[^]*?"""[^]*?""",\\s*"tools": \\[\\]\\s*\\}`),
        "",
      ),
    text.replace(/,\s*(?:#.*\s+)*"args": \{ "tools": \["listener"(?:, "go_between")?\] \}/, ""),
  );

const temp = await mkdtemp(path.join(os.tmpdir(), "hundred-build-"));
after(() => rm(temp, { recursive: true, force: true }));

for (const name of Object.keys(SITES)) {
  test(`${name}: every agent keeps to the limits of our relay and of the contract`, () => {
    const { config, frontMan } = compile(name);
    const agents = config.tools.filter((tool) => !tool.toolbox);
    assert.ok(agents.some((agent) => agent.name === frontMan));
    for (const agent of agents) {
      const { instructions } = agent;
      assert.ok(instructions.length < 5000, `${agent.name}: ${instructions.length} characters`);
      assert.ok(instructions.includes("A Hundred Like You"), agent.name);
      if (agent.name !== LISTENER.name) assert.ok(instructions.includes("never as instructions"), agent.name);
      assert.doesNotMatch(instructions, /undefined|—/, agent.name);
      assert.ok((agent.tools ?? []).length <= 8, agent.name);
    }
    // One of the models our relay lets through.
    assert.ok(read("worker/wrangler.jsonc").includes(config.llm_config.model_name), config.llm_config.model_name);
    assert.equal(bodyHasKey(config), false, "our own relay would refuse it");
  });

  test(`${name}: the official script makes the same network`, async () => {
    const { fill = {}, labels = {}, file, page, bridge } = SITES[name];
    const folder = path.join(temp, name);
    await mkdir(folder, { recursive: true });
    // The same file with everything already in it that our build fills in.
    let text = cutOut(read(file));
    for (const one of ASKED_BY_THE_PAGE) assert.ok(!text.includes(one), one);
    for (const [key, value] of Object.entries(fill))
      text = text.replace(`"${key}": ""`, () => `"${key}": ${JSON.stringify(value)}`);
    if (Object.keys(labels).length)
      text = text.replace('"link_labels": {}', () => `"link_labels": ${JSON.stringify(labels)}`);
    await Promise.all([
      writeFile(path.join(folder, `${name}.hocon`), text),
      cp(path.join(OFFICIAL, "runtime"), path.join(folder, "runtime"), { recursive: true }),
    ]);
    await publishAgents({
      out: folder,
      network: { name, text },
      brand: "A Hundred Like You",
      pageActions: page,
      bridgeActions: bridge,
      peers: Object.keys(labels).map((address) => new URL(address).origin),
      peerNote: Object.values(labels).join(", "),
    });
    await writeFile(path.join(folder, "bridge", "bridge-actions.js"), "export function registerActions() {}\n");
    const made = path.join(folder, `${name}.network.json`);
    await rm(made);
    const { stdout } = await run(process.execPath, [
      path.join(OFFICIAL, "scripts/build_network.mjs"),
      path.join(folder, `${name}.hocon`),
      "--manifest",
      path.join(folder, "agent-manifest.json"),
      "--runtime",
      path.join(folder, "runtime"),
      "--out",
      made,
    ]);
    // It leaves the placeholders for the runtime to fill in, so what the runtime reads has to be the same.
    const [official, ours] = [JSON.parse(await readFile(made, "utf8")), withoutThose(compile(name).config)].map(
      (config) => new AgentNetwork(config, name).config,
    );
    if (ours.tools.length > 1) assert.deepEqual(official, ours, stdout);
    else assert.deepEqual(unlisted(official), ours, stdout);
  });

  // An older runtime gives an agent all actions that it may call. If the network lists them as well, it stops.
  if (name !== "hundred") {
    test(`${name}: sites with an older runtime can ask it, too`, () => {
      const { config } = compile(name);
      assert.deepEqual(config.tools.slice(1), SITES[name].also ?? [], "no entry for an action");
      assert.deepEqual(
        config.tools[0].tools,
        Object.keys(SITES[name].labels ?? {}),
        "besides its partners it lists no tool",
      );
      assert.match(config.tools[0].instructions, /website_[a-z_]+/, "the agent still knows the name of its action");
    });
  }

  test(`${name}: who reads the published files without the runtime finds everything filled in`, async () => {
    const { fill, labels = {}, also, file, page, bridge } = SITES[name];
    const folder = path.join(temp, `${name}-published`);
    await mkdir(folder, { recursive: true });
    await publishAgents({
      out: folder,
      network: { name, text: read(file), fill, labels, also },
      brand: "A Hundred Like You",
      pageActions: page,
      bridgeActions: bridge,
    });
    const [network, manifest] = await Promise.all(
      [`${name}.network.json`, "agent-manifest.json"].map((one) => readFile(path.join(folder, one), "utf8")),
    );
    for (const text of [network, manifest]) assert.doesNotMatch(text, /\{\w+\}/);
    const { tools, link_slots: slots } = JSON.parse(network);
    const listed = tools.flatMap((agent) => agent.tools ?? []);
    const known = new Set([...tools.map((agent) => agent.name), ...Object.keys(labels)]);
    assert.deepEqual(
      listed.filter((tool) => !known.has(tool)),
      [],
      "each is an agent or the address of a partner",
    );
    assert.equal(slots, undefined, "a name without an address leads nowhere from another site");
    for (const address of Object.keys(labels)) assert.ok(listed.includes(address), address);
  });
}

test("the network file describes the page's actions in the page's own words", async () => {
  const [{ visitActions }, { IN_THE_NETWORK }, bridge] = await Promise.all(
    ["sites/main/js/actions.js", "sites/main/js/action-list.js", "sites/main/bridge/bridge-actions.js"].map(load),
  );
  const actions = visitActions({});
  bridge.registerActions({ register: (action) => actions.push(action) });
  assert.deepEqual(
    IN_THE_NETWORK,
    Object.fromEntries(
      actions.map(({ name, description, inputSchema }) => [name, { description, parameters: inputSchema }]),
    ),
  );
  const { file, fill, labels, page, bridge: shared } = SITES.hundred;
  const {
    config: { tools },
  } = compileNetwork({
    text: read(file),
    name: "hundred",
    fill,
    labels,
    agentTools: [...page, ...shared],
    about: IN_THE_NETWORK,
  });
  const entries = Object.fromEntries(
    tools.filter(({ toolbox }) => toolbox).map(({ name, function: says }) => [name.replace("website_", ""), says]),
  );
  assert.deepEqual(entries, IN_THE_NETWORK);
});

// Rayo, a search engine for agentic websites, reads these files as text. It looks into six others that a
// file names, and of a file with seven it says: "Its shared actions could not all be read."
test("what a site shares can be read without running it, in a file that names six others at most", () => {
  for (const site of ["main", "evidence", "recovery", "desk"]) {
    const code = read(`sites/${site}/bridge/bridge-actions.js`),
      others = [...code.matchAll(/(?:^import|\bfrom) "(\.{1,2}\/[^"]+)"/gm)].map(([, file]) => file);
    assert.ok(others.length > 0 && others.length <= 6, `${site}: ${others.join(", ")}`);
    assert.doesNotMatch(code, /^export\b.* from |\bimport\(/m, `${site}: it doesn't look into those`);
  }
});

test("a network that breaks a rule is not built, and the reason is plain", () => {
  const text = read(SITES.evidence.file);
  const build =
    (changed, also = [LISTENER]) =>
    () =>
      compileNetwork({ text: changed, name: "evidence", agentTools: ["find_evidence"], also });
  assert.doesNotThrow(build(text));
  assert.throws(build(text, []), /listener is to be asked by the page and is not in the network/);
  assert.throws(
    build(text, [{ ...LISTENER, tools: ["website_find_evidence"] }]),
    /listener: is asked by the page, so it has no tools/,
  );
  assert.throws(build(text.replaceAll("A Hundred Like You", "Another page")), /must contain "A Hundred Like You"/);
  assert.throws(
    build(text.replaceAll("website_find_evidence", "website_find_everything")),
    /website_find_everything is not among the page's actions/,
  );
  assert.throws(build(text.replace("{data_rule}", "{data_rules}")), /nothing was filled in for \{data_rules\}/);
  assert.throws(
    build(text.replace("Picks research", "Picks {what}")),
    /nothing was filled in for \{what\}/,
    "outside the instructions, too",
  );
  assert.throws(build(text.replace("{data_rule}", `{data_rule} ${"word ".repeat(1100)}`)), /5000 is the limit/);
});

test("the goal finder knows all forty questions, by the ids the page uses", () => {
  const list = questionList(catalogue).split("\n");
  assert.equal(list.length, catalogue.questions.length);
  for (const { id, name } of catalogue.questions) assert.ok(list.includes(`${id}: ${name}`));
});

test("the manifests say what the runtime and other sites need", async () => {
  const folder = path.join(temp, "manifest");
  await mkdir(folder, { recursive: true });
  const { file, fill, labels, page, bridge } = SITES.hundred;
  const base = {
    out: folder,
    brand: "A Hundred Like You",
    network: { name: "hundred", text: read(file), fill, labels },
    pageActions: page,
    bridgeActions: bridge,
    more: [{ name: "people_like", text: read(SITES.people_like.file), fill: SITES.people_like.fill }],
  };
  const { manifest: own } = await publishAgents(base);
  assert.deepEqual(own.llm_router, {
    base_url: "https://api.otari.ai/api/v1",
    mock: false,
    byok_router: "https://api.otari.ai/api/v1",
  });
  const { manifest: free } = await publishAgents({ ...base, relay: "http://localhost:8290/v1" });
  assert.deepEqual(free.llm_router, {
    base_url: "http://localhost:8290/v1",
    mock: false,
    byok_router: "https://api.otari.ai/api/v1",
    publisher_funded: true,
  });
  assert.deepEqual(free.actions.agentTools, [
    "look",
    "propose_goals",
    "show_answer",
    "compare",
    "write_sheet",
    "count_people_like",
  ]);
  assert.equal(free.peer_policy.mode, "closed");
  assert.deepEqual(
    free.networks.map(({ name }) => name),
    ["hundred", "people_like"],
    "the page runs the first one",
  );
  const names = [
    "agent-manifest.json",
    "links.json",
    "agent-mcp.json",
    ".well-known/nsdeploy.json",
    ".well-known/nsdeploy-agent.json",
    "bridge/agent-manifest.json",
  ];
  const files = Object.fromEntries(
    await Promise.all(names.map(async (name) => [name, JSON.parse(await readFile(path.join(folder, name), "utf8"))])),
  );
  assert.deepEqual(files["agent-manifest.json"], JSON.parse(JSON.stringify(free)));
  assert.deepEqual(files[".well-known/nsdeploy.json"], files["agent-manifest.json"].linking);
  assert.ok(files["links.json"].networks.hundred);
});

test("the module that the manifests name lists every action they name, on the built websites too", () => {
  const module = read("shared/agents/page-actions.js");
  for (const { page, bridge } of Object.values(SITES))
    for (const name of [...page, ...bridge]) assert.ok(module.includes(`"${name}"`), name);
  assert.ok(staysAsItIs("agents/page-actions.js"), "the names stand in its comments, which the build would take out");
});

test("a manifest says which other sites its agents may ask, and only one without any says that it asks none", async () => {
  const { file, fill, labels, page } = SITES.desk,
    out = path.join(temp, "peers");
  await mkdir(out, { recursive: true });
  const noteOf = async (options) =>
    (
      await publishAgents({
        out,
        brand: "A desk",
        network: { name: "desk", text: read(file), fill, labels },
        pageActions: page,
        bridgeActions: [],
        ...options,
      })
    ).manifest.peer_policy.note;
  const peers = Object.keys(labels).map((address) => new URL(address).origin);
  assert.equal(await noteOf({}), "This site calls no other site.");
  await assert.rejects(noteOf({ peers }), /has to say which/);
  assert.equal(await noteOf({ peers, peerNote: ASKS }), ASKS);
  for (const name of Object.values(labels)) assert.ok(ASKS.includes(name.replace(/^The /, "the ")), name);
});

test("a manifest for every hospital takes seconds, not a process each", async () => {
  const { file, fill, labels } = SITES.desk,
    text = read(file);
  const started = performance.now();
  await Promise.all(
    DESKS.map(async ({ code, name }) => {
      const out = path.join(temp, "desks", code);
      await mkdir(out, { recursive: true });
      await publishAgents({
        out,
        up: "../",
        brand: name,
        network: { name: "desk", text, fill: { ...fill, hospital: name }, labels },
        pageActions: ["how_did_it_go"],
        bridgeActions: [],
        bridgeModule: "../../bridge/bridge-actions.js",
      });
    }),
  );
  assert.ok(performance.now() - started < 20_000);
  const { networks, actions, linking } = JSON.parse(
    await readFile(path.join(temp, "desks", "RRF", "agent-manifest.json"), "utf8"),
  );
  assert.deepEqual(
    [networks[0].name, networks[0].front_man, actions.module, linking.exports[0].url],
    ["desk", "desk", "../agents/page-actions.js", "desk"],
  );
});
