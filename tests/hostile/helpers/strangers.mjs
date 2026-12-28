// Websites of others on this machine, each with a server and an address of its own. The real addresses of other teams
// stay out of these tests: Chrome connects to an address even when a test answers in its place.

import { readFileSync } from "node:fs";
import http from "node:http";
import { inRoot } from "../../../tools/files.mjs";
import { addressOf } from "../../../tools/serve.mjs";
import { askedByAgents } from "../../agents/helpers/by-agent.mjs";
import { neighbour } from "../../agents/helpers/neighbour.mjs";

const REAL = { "Sow Clock": "https://wbavon.github.io", "Endpoint Primer": "https://endpoint-primer.pages.dev" };
const NOBODY = "http://127.0.0.1:9"; // a port where nobody answers

async function serve(t, answer) {
  const server = http.createServer(answer);
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return addressOf(server).replace("localhost", "127.0.0.1");
}

/** A page of somebody else, with nothing on it. Returns its address. */
export const strangePage = (t, body = "") =>
  serve(t, (request, response) =>
    response
      .writeHead(200, { "Content-Type": "text/html" })
      .end(`<!doctype html><title>Somebody else</title><body>${body}</body>`),
  );

/**
 * A website of another team that our page lists in the place of Sow Clock.
 *
 * :param change: which files are different: (files) => ({ path: text }). In them ORIGIN is its own address
 * :param byAgent: whether its agent is asked for a month, as by-agent.mjs says, or our code asks
 * :param on: (request, response) => true for what it answers by itself
 * :return: { origin, seen, listedOn }. `seen` holds every request that it got
 */
export async function partner(t, { change = () => ({}), on = () => false, byAgent = true } = {}) {
  const seen = [];
  let site = null;
  const origin = await serve(t, async (request, response) => {
    let body = "";
    for await (const piece of request) body += piece;
    seen.push({ url: request.url, body, headers: request.headers });
    if (on(request, response)) return;
    const file = site.fileAt(`${origin}${request.url.split("?")[0]}`),
      open = { "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" };
    if (!file) response.writeHead(404, open).end("Not found");
    else
      response
        .writeHead(200, { ...open, "Content-Type": `${file.type}; charset=utf-8` })
        .end(String(file.body).replaceAll("ORIGIN", origin));
  });
  site = neighbour({ url: `${origin}/sow-clock/sow_clock`, change });
  const local = (text) => text.replaceAll(REAL["Sow Clock"], origin).replaceAll(REAL["Endpoint Primer"], NOBODY);
  return {
    origin,
    seen,
    async listedOn(page, main) {
      await page
        .context()
        .route(`${main}/neighbours.json`, (route) =>
          route.fulfill({
            contentType: "application/json",
            body: local(byAgent ? askedByAgents() : readFileSync(inRoot("sites/main/neighbours.json"), "utf8")),
          }),
        );
      await page.context().route(`${main}/agent-manifest.json`, async (route) => {
        const response = await route.fetch();
        await route.fulfill({ response, body: local(await response.text()) });
      });
    },
  };
}
