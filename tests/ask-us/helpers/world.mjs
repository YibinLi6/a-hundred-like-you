// Another site that asks ours. It is at 127.0.0.1 and ours are at localhost, because a browser takes
// those for two different sites.

import { spawn } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { build as buildExample } from "../../../examples/build.mjs";
import { inRoot } from "../../../tools/files.mjs";
import { openChrome } from "../../chrome.mjs";
import { quiet } from "../../programs.mjs";

const SERVE = inRoot("vendor", "skills", "agentify-website", "scripts", "serve_site.mjs");

/**
 * Builds an example site in a folder of its own and serves it with the official script.
 *
 * :param example: its folder in examples/
 * :param ask: the address of ours that it asks
 * :param desk: another place of ours that it asks instead of `people_like`, such as the recovery desk
 * :param router, model: the model that it uses
 * :param policy: a Content-Security-Policy for its page. It goes into the page, because Chrome lets a page
 *   ask localhost only when the page itself came from this computer, and not out of a test's hands
 * :return: { address, close() }
 */
export async function openExample({ example = "walking-group", ask, desk, router, model, policy }) {
  const { out } = await buildExample({
    example,
    ask,
    router,
    model,
    out: await mkdtemp(path.join(tmpdir(), `${example}-`)),
  });
  if (desk) {
    // Its network has the address of the place, and its manifest the site that it may contact.
    for (const file of (await readdir(out))
      .filter((name) => name.endsWith(".json"))
      .map((name) => path.join(out, name))) {
      await writeFile(
        file,
        (await readFile(file, "utf8")).replaceAll(`${ask}/people_like`, desk).replaceAll(ask, new URL(desk).origin),
      );
    }
  }
  if (policy) {
    const page = path.join(out, "index.html");
    await writeFile(
      page,
      (await readFile(page, "utf8")).replace(
        "<head>",
        `<head><meta http-equiv="Content-Security-Policy" content="${policy}">`,
      ),
    );
  }
  const server = spawn(process.execPath, [SERVE, out, "--port", "0"], {
    env: quiet(),
    stdio: ["ignore", "pipe", "inherit"],
  });
  const address = await new Promise((resolve, reject) => {
    server.once("exit", () => reject(new Error("The example site could not be served.")));
    server.stdout.on("data", (text) => {
      const [found] = /http:\S+/.exec(text) ?? [];
      if (found) resolve(found);
    });
  });
  const close = async () => {
    await new Promise((resolve) => {
      server.once("exit", resolve);
      server.kill();
    });
    await rm(out, { recursive: true, force: true });
  };
  return { address, close };
}

/** The installed Chrome, without a window. */
export const openBrowser = openChrome;
