// Whole turns of the main page's guide in Node. The official runtime, our agents, the visit and the desks are the
// real ones. What a browser would add is made here: the page's address, hidden frames that speak the protocol of
// the action bridge, and a web that has only the sites of a test in it.

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { cp, mkdir, mkdtemp, rm } from "node:fs/promises";
import { registerHooks } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { addressOf } from "../../../tools/serve.mjs";
import { serveRelay } from "../../../worker/dev.mjs";
import { startModel } from "../../page/helpers/model.mjs";
import { askedByAgents } from "./by-agent.mjs";
import { load, read, rootPath } from "./source.mjs";

const online = globalThis.fetch; // world.mjs puts its own in the place of it
const { catalogue, DESKS, openVisit, PUBLISHED } = await import("../../visit/helpers/world.mjs");
const { ActionRegistry, validateData } = await load("vendor/skills/agentify-website/runtime/actions.js");
const { VisitAgents } = await load("sites/main/js/agents.js");

const PAGE = "http://localhost";
const ORIGINS = {
  main: PAGE,
  evidence: "http://evidence.localhost",
  recovery: "http://recovery.localhost",
  desks: { london: "http://london.localhost" },
};
const PROTOCOL = "nsdeploy-actions-v1";

const sites = new Map(); // the address of a folder > { fileAt, version, isSilent }
/** What the bridges of all sites were asked to do: { site, name, args }. The page's words reach another site only there. */
export const overBridges = [];
const siteAt = (address) => [...sites].find(([folder]) => address.startsWith(folder))?.[1];
const until = (signal) =>
  new Promise((_, reject) => {
    signal?.addEventListener("abort", () => reject(signal.reason), { once: true });
  });

// The other sites' modules come from their addresses. The page's own are files here, like in the other tests.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith(`${PAGE}/agents/`))
      return next(new URL(`../../../shared${specifier.slice(PAGE.length)}`, import.meta.url).href, context);
    const address = URL.canParse(specifier, context.parentURL) ? new URL(specifier, context.parentURL).href : "";
    return siteAt(address) ? { url: address, format: "module", shortCircuit: true } : next(specifier, context);
  },
  load(url, context, next) {
    const site = siteAt(url);
    return site
      ? { format: "module", source: site.fileAt(url.split("?")[0]).body, shortCircuit: true }
      : next(url, context);
  },
});

// --- What a browser has -------------------------------------------------------------------------------

const listeners = new Set();
globalThis.location = new URL(`${PAGE}/`);
globalThis.window = {
  addEventListener: (_, listener) => listeners.add(listener),
  removeEventListener: (_, listener) => listeners.delete(listener),
};

/** The hidden frames that are on the page right now. */
export const frames = new Set();
/** As much of an <iframe> as the runtime needs. */
class Frame {
  contentWindow = { postMessage: (_, origin, [port]) => this.#serve(port) };

  async load() {
    frames.add(this);
    const site = siteAt(this.src);
    if (!site || site.isSilent || !site.fileAt(this.src)) return; // then nobody says that it is ready
    this.entries = await this.#entries(site);
    const ready = {
      source: this.contentWindow,
      origin: new URL(this.src).origin,
      data: { protocol: PROTOCOL, type: "ready" },
    };
    for (const listener of [...listeners]) listener(ready);
  }

  // Only what a site shares with others gets out, as in the official bridge.
  async #entries({ version }) {
    const registry = new ActionRegistry(),
      { registerActions } = await import(new URL(`bridge-actions.js?${version}`, this.src).href);
    await registerActions({ register: (action) => registry.register({ base: this.src, network: "bridge" }, action) });
    return [...registry.entries.values()].filter(
      ({ availability, callerOrigins }) =>
        availability !== "local-only" && (callerOrigins.includes("*") || callerOrigins.includes(PAGE)),
    );
  }

  #serve(port) {
    this.port = port;
    port.onmessage = async ({ data: { id, type, name, args, requestId } }) => {
      try {
        const value =
          type === "catalog"
            ? this.entries.map(({ execute, ...entry }) => entry)
            : await this.#execute({ name, args, requestId });
        port.postMessage({ id, ok: true, value: JSON.parse(JSON.stringify(value)) });
      } catch (error) {
        port.postMessage({ id, ok: false, error: error.message });
      }
    };
  }

  async #execute({ name, args, requestId }) {
    const entry = this.entries.find((one) => one.name === name && one.effect === "read");
    if (!entry) throw new Error("Action is not exposed to this caller.");
    validateData(entry.inputSchema, args);
    overBridges.push({ site: new URL(this.src).host, name, args });
    return entry.execute(args, { requestId, callerOrigin: PAGE, slyData: {} });
  }

  remove() {
    frames.delete(this);
    this.port?.close();
  }
}
// Everything else on the page, such as what a screen reader says. Nobody looks at it here.
const part = () => ({
  setAttribute() {},
  addEventListener() {},
  append: (one) => setTimeout(() => one?.load?.().catch(console.error)),
});
Object.assign(document, {
  cookie: "",
  createElement: (tag) => (tag === "iframe" ? new Frame() : part()),
  querySelectorAll: () => [...frames],
  body: part(),
});

// --- The sites ----------------------------------------------------------------------------------------------

/** The AI of these tests: see startModel(). Our relay stands in front of it, unless a visitor has it on their computer. */
export const model = await startModel();
const relay = await serveRelay({ port: 0, origin: PAGE, modelUrl: model.url }),
  RELAY = addressOf(relay);

globalThis.fetch = async (address, options = {}) => {
  const url = new URL(address, `${PAGE}/`).href,
    site = siteAt(url);
  if (url.startsWith(RELAY)) return online(url, { ...options, headers: { ...options.headers, Origin: PAGE } });
  if (url.startsWith(model.url))
    return options.method === "POST" ? online(url, options) : new Response("", { status: 404 });
  if (site?.isSilent) return until(options.signal);
  const body = site?.fileAt(url)?.body ?? PUBLISHED.get(url);
  return body === undefined ? new Response("Not found", { status: 404 }) : new Response(body);
};

// Our own: what their builds write, and the shared folders next to it, as online.
const home = await mkdtemp(path.join(tmpdir(), "hundred-web-"));
const SHARED = ["shared", "vendor/skills/agentify-website", "."];
async function publish(name, build) {
  const out = path.join(home, name),
    folder = `${ORIGINS[name]}/`;
  if (name === "main") await mkdir(out);
  else await cp(path.join(rootPath, "sites", name), out, { recursive: true });
  await build({
    env: "local",
    out,
    catalogue,
    desks: DESKS,
    facts: JSON.parse(read("shared/catalogue/facts.json")),
    origins: { ...ORIGINS, relay: `${RELAY}/v1` },
  });
  const fileAt = (address) => {
    const file = [out, ...SHARED.map((one) => path.join(rootPath, one))]
      .map((one) => path.join(one, address.slice(folder.length)))
      .find((one) => existsSync(one));
    return file ? { body: readFileSync(file, "utf8") } : null;
  };
  sites.set(folder, { fileAt, version: 0, isSilent: false });
}
await publish("main", (await load("sites/main/build.mjs")).publishMain);
const cards = {};
for (const desk of ["evidence", "recovery"]) {
  await publish(desk, (await load(`sites/${desk}/build.mjs`)).default);
  cards[desk] = {
    url: `${ORIGINS[desk]}/cards.json`,
    sha256: createHash("sha256")
      .update(read(`sites/${desk}/cards.json`))
      .digest("hex"),
  };
}
PUBLISHED.set(`${PAGE}/epoch.json`, JSON.stringify({ cards }));
PUBLISHED.set(`${PAGE}/neighbours.json`, read("sites/main/neighbours.json"));
/** For all tests of a file, before the first page opens: Sow Clock's agent is asked for a month, as by-agent.mjs says. */
export const askAgents = () => PUBLISHED.set(`${PAGE}/neighbours.json`, askedByAgents());

let version = 0;
/** Puts a website of another team online, as neighbour.mjs makes them. A silent one never answers. */
export function putOnline(site, { isSilent = false } = {}) {
  sites.set(site.folder, { fileAt: site.fileAt, version: ++version, isSilent });
}

/** For the rest of a test nobody answers at one of our own desks, nor sends any file. */
export function takeOffline(t, ...desks) {
  const taken = desks.map((desk) => sites.get(`${ORIGINS[desk]}/`));
  for (const site of taken) site.isSilent = true;
  t.after(() => {
    for (const site of taken) site.isSilent = false;
  });
}

/** Call it when the tests of a file are over. */
export async function close() {
  relay.closeAllConnections();
  await Promise.all([
    new Promise((resolve) => {
      relay.close(resolve);
    }),
    model.close(),
  ]);
  await rm(home, { recursive: true, force: true });
}

/**
 * A visitor opens the main page. Our free allowance is the AI, unless `own` gives them one on their computer, or
 * `none` says that there is no free one and they have none.
 *
 * :param kept: the talk from before a reload, as agents.snapshot() gives it
 * :param answers: what they say when asked whether a request may go out: { "the site's name": "decline" }. The
 *   others get a yes
 * :return: { visit, agents, partners, asked, heard, said(words) }. asked holds each question of the page, heard
 *   each event about a partner, and said() returns the turn
 */
export async function openPage({ answers = {}, own = false, none = false, kept = null } = {}) {
  globalThis.sessionStorage?.clear(); // newer versions of Node have one, and it would still hold the last visitor's AI
  globalThis.location = new URL(`${PAGE}/`);
  const { visit, partners } = await openVisit();
  const agents = new VisitAgents({ visit, base: `${PAGE}/` }),
    asked = [],
    heard = [];
  agents.askVisitor = async ({ kind, site, request, why }) => {
    asked.push({ kind, site: site?.name, whose: site?.kind, request, why });
    return answers[site?.name] ?? "allow";
  };
  for (const name of ["ask-partner", "partner-reply", "error"]) agents.on(name, (detail) => heard.push([name, detail]));
  if (own) await agents.keys.save({ provider: "local", address: `${model.url}/v1`, model: "scripted" });
  if (kept) agents.restore(kept);
  await agents.start();
  if (none) agents.manifest.llm_router.publisher_funded = false;
  return { visit, agents, partners, asked, heard, said: (words, options) => agents.send(words, options) };
}

/** A visitor opens the own page of one of our desks, "evidence" or "recovery", with an AI on their computer. Returns its agents. */
export async function openDesk(name) {
  globalThis.location = new URL(`${ORIGINS[name]}/`);
  const desk = await (await import(`${ORIGINS[name]}/js/site.js`)).openDesk();
  await desk.keys.save({ provider: "local", address: `${model.url}/v1`, model: "scripted" });
  await desk.start();
  return desk;
}
