// Whether other teams' websites can be asked. Nobody asks the real ones here: stand-ins answer at their addresses.

import assert from "node:assert/strict";
import { test } from "node:test";
import { inRoot, readJson } from "../../tools/files.mjs";
import { checkNeighbours } from "../../tools/check-neighbours.mjs";
import { neighbour } from "../agents/helpers/neighbour.mjs";

const lists = await readJson(inRoot("sites", "main", "neighbours.json")),
  neighbours = [...lists.neighbours, ...lists.byCode];
const OURS = "https://our-page.example";

/** Fetches from stand-ins for all of them. `change` and `headers` say what is different about one, the first unless `about` names another. */
function from({ about = neighbours[0].name, change, headers = { "Access-Control-Allow-Origin": "*" } } = {}) {
  const sites = neighbours.map(({ name, url }) => ({
    ...neighbour({ url, ...(name === about && change && { change }) }),
    headers: name === about ? headers : { "Access-Control-Allow-Origin": "*" },
  }));
  return async (address) => {
    const site = sites.find(({ folder }) => address.startsWith(folder)),
      file = site.fileAt(address);
    return new Response(file ? file.body : "Not found", {
      status: file ? 200 : 404,
      headers: { ...site.headers, "Content-Type": file?.type ?? "text/plain" },
    });
  };
}
const linesOf = (fetch) => checkNeighbours(neighbours, { origin: OURS, fetch });

test("each website gets one line, and it can be asked", async () => {
  const lines = await linesOf(from());
  assert.equal(lines.length, neighbours.length);
  for (const [i, { name, tried }] of neighbours.entries())
    assert.equal(lines[i], `${name} can be asked today. Its question last had an answer on ${tried}.`);
});

test("one that can't be asked is named with the reason, and the others don't mind", async () => {
  const [{ name }] = neighbours;
  const broken = {
    "is gone": [from({ change: () => ({ "agent-manifest.json": null }) }), /The manifest .* answered 404/],
    "lets no other page read it": [from({ headers: {} }), /sends no Access-Control-Allow-Origin header/],
    "has another network by now": [
      from({
        change: (files) => ({
          "agent-manifest.json": files["agent-manifest.json"].replaceAll("sow_clock", "seed_clock"),
        }),
      }),
      /sow_clock/,
    ],
    "does not answer": [
      ((usual) => async (address) => {
        if (address.startsWith(new URL("./", neighbours[0].url).href)) throw new TypeError("fetch failed");
        return usual(address);
      })(from()),
      /cannot be fetched/,
    ],
  };
  for (const [what, [fetch, reason]] of Object.entries(broken)) {
    const [first, ...others] = await linesOf(fetch);
    assert.match(first, new RegExp(`^${name} can't be asked today\\. `), what);
    assert.match(first, reason, what);
    assert.doesNotMatch(first, /\n/, "one line");
    assert.ok(others.length > 0 && others.every((line) => line.includes("can be asked today")), what);
  }
});

test("one that our code asks for a single thing has to share that still", async () => {
  const [{ name, action }] = lists.byCode,
    change = (files) => ({
      "bridge/bridge-actions.js": files["bridge/bridge-actions.js"].replaceAll(action, "audit_paper"),
    });
  const lines = await linesOf(from({ about: name, change }));
  assert.equal(lines.at(-1), `${name} can't be asked today. Its bridge no longer has "${action}".`);
  assert.ok(lines.slice(0, -1).every((line) => line.includes("can be asked today")));
});

test("it says who asks, and does not wait for ever", async () => {
  const asked = [],
    usual = from();
  await linesOf((address, options) => {
    asked.push(options);
    return usual(address);
  });
  assert.ok(asked.length > neighbours.length);
  for (const { headers, signal } of asked) {
    assert.equal(headers.Origin, OURS);
    assert.ok(signal instanceof AbortSignal);
  }
});
