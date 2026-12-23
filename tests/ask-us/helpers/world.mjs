// Our twelve web addresses and another site that asks them, on ports of their own. Ours are at localhost
// and the other one at 127.0.0.1, because a browser takes those for two different sites.

import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import { build as buildExample } from "../../../examples/walking-group/build.mjs";
import { build } from "../../../tools/build.mjs";
import { inRoot } from "../../../tools/files.mjs";
import { sitesOf } from "../../../tools/origins.mjs";
import { serveSite } from "../../../tools/serve.mjs";

const REGIONS = ["north-east", "north-west", "yorkshire", "east-midlands", "west-midlands", "east", "london", "south-east", "south-west"];
const local = (port) => `http://localhost:${port}`;

export const ORIGINS = { main: local(8430), evidence: local(8431), recovery: local(8432), desks: Object.fromEntries(REGIONS.map((id, i) => [id, local(8433 + i)])) };

/** Kept between runs, so that only what changed is copied again. */
const OUT = inRoot("dist", "ask-us-test");
const SERVE = inRoot("vendor", "skills", "agentify-website", "scripts", "serve_site.mjs");

/**
 * Builds and serves our sites.
 *
 * :return: { main, stop(name), start(name), close() }. stop("desks-london") lets one of them fall silent
 */
export async function openOurs() {
  const { problems } = await build({ origins: ORIGINS, out: OUT });
  if (problems.length > 0) throw new Error(`The sites could not be built.\n${problems.join("\n")}`);
  const servers = new Map();
  const start = async (name) => { servers.set(name, await serveSite(path.join(OUT, name), Number(new URL(sitesOf(ORIGINS)[name]).port))); };
  const stop = async (name) => {
    const server = servers.get(name);
    servers.delete(name);
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  };
  const close = () => Promise.all([...servers.keys()].map(stop));
  try {
    for (const name of Object.keys(sitesOf(ORIGINS))) await start(name);
  } catch (error) {
    await close();
    throw error;
  }
  return { main: ORIGINS.main, start, stop, close };
}

/**
 * Builds the example site and serves it with the official script. Each run has a folder of its own:
 * two at the same time would otherwise change each other's address and model.
 *
 * :param ask: the address of ours that it asks
 * :param router, model: the model that it uses
 * :return: { address, close() }
 */
export async function openExample({ ask, router, model }) {
  const { out } = await buildExample({ ask, router, model, out: path.join(OUT, `walking-group-${process.pid}`) });
  const server = spawn(process.execPath, [SERVE, out, "--port", "0"], { stdio: ["ignore", "pipe", "inherit"] });
  const address = await new Promise((resolve, reject) => {
    server.once("exit", () => reject(new Error("The example site could not be served.")));
    server.stdout.on("data", (text) => { const [found] = /http:\S+/.exec(text) ?? []; if (found) resolve(found); });
  });
  const close = async () => {
    await new Promise((resolve) => { server.once("exit", resolve); server.kill(); });
    await rm(out, { recursive: true, force: true });
  };
  return { address, close };
}

/** The installed Chrome, without a window. */
export const openBrowser = () => chromium.launch({ channel: "chrome", headless: true });
