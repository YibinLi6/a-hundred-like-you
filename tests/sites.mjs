// All our websites, built for one run of some tests and served at ports that are free. Each run has a
// folder of its own, so that it is in nobody's way.

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { build } from "../tools/build.mjs";
import { REGIONS } from "../tools/regions.mjs";
import { addressOf, serveSite } from "../tools/serve.mjs";

/** The name of the folder that the site of a region is built into. */
export const folderOf = (region) => `desks-${region}`;

/** Our twelve web addresses as the build takes them. `address` is asked for each of them, with the name of its folder. */
export function originsFrom(address) {
  const [main, evidence, recovery] = ["main", "evidence", "recovery"].map((name) => address(name));
  return { main, evidence, recovery, desks: Object.fromEntries(REGIONS.map(({ id }) => [id, address(folderOf(id))])) };
}

/**
 * Builds and serves them.
 *
 * :param port: the first of twelve ports in a row, for sites that need the same addresses every time
 * :param before: called with their addresses before they are built. It returns more addresses that the
 *   build needs, such as { relay }
 * :param after: called with the folder they are in and their addresses once they are built
 * :return: { origins, start(name), stop(name), close() }, with the names of the folders that the build
 *   makes: stop("desks-london") lets the desks of London fall silent
 */
export async function openSites({ port = 0, before = async () => ({}), after = async () => {} } = {}) {
  const home = await mkdtemp(path.join(tmpdir(), "hundred-")),
    out = path.join(home, "sites"),
    servers = new Map(),
    at = {};
  const start = async (name) => {
    const server = await serveSite(
      path.join(out, name),
      at[name] ? Number(new URL(at[name]).port) : port && port + servers.size,
    );
    servers.set(name, server);
    at[name] = addressOf(server);
  };
  const stop = async (name) => {
    const server = servers.get(name);
    servers.delete(name);
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  };
  const close = async () => {
    await Promise.all([...servers.keys()].map(stop));
    await rm(home, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  };
  try {
    // They are served before there is anything to serve, because their addresses belong into the pages.
    for (const name of ["main", "evidence", "recovery", ...REGIONS.map(({ id }) => folderOf(id))]) await start(name);
    const origins = originsFrom((name) => at[name]);
    const { problems } = await build({ origins: { ...origins, ...(await before(origins)) }, out });
    if (problems.length > 0) throw new Error(`The sites could not be built.\n${problems.join("\n")}`);
    await after(out, origins);
    return { origins, start, stop, close };
  } catch (error) {
    await close(); // an open server would keep the tests from ending
    throw error;
  }
}
