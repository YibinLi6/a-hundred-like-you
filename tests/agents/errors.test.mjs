// Whatever an AI provider answers, the visitor reads one sentence that says what to do.

import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./helpers/source.mjs";

const { plainFailure, PlainFailure } = await load("shared/agents/errors.js");
const http = (status, body = "") =>
  Object.assign(new Error(`HTTP ${status}`), { code: "LLM_HTTP_ERROR", status, body });
const network = Object.assign(new Error("fetch failed"), { code: "LLM_NETWORK_ERROR" });

test("each kind of failure has its own sentence", () => {
  for (const [error, code] of [
    [http(401), "key"],
    [http(403), "key"],
    [http(402), "credit"],
    [http(400, "Your credit balance is too low"), "credit"],
    [http(403, "billing is not set up"), "credit"],
    [http(404), "model"],
    [http(400, 'The model "x" does not exist'), "model"],
    [http(429), "limit"],
    [http(429, "You exceeded your current quota"), "limit"],
    [http(400), "refused"],
    [http(418), "refused"],
    [http(500), "provider"],
    [http(503), "provider"],
    [network, "offline"],
    [Object.assign(new Error("late"), { name: "TimeoutError" }), "time"],
    [new Error("The agent used all 6 of its steps"), "stuck"],
    [new Error("A provider key is required"), "no-ai"],
    [new Error("manifest fetch failed"), "files"],
    [new TypeError("Failed to fetch dynamically imported module: http://localhost/guard/guard.js"), "files"],
    [new TypeError("error loading dynamically imported module: http://localhost/guard/guard.js"), "files"],
    [new TypeError("Importing a module script failed."), "files"],
    [new Error("undefined is not a function"), "unknown"],
    ["a text", "unknown"],
    [undefined, "unknown"],
  ])
    assert.equal(plainFailure(error).code, code, String(error?.message ?? error));
});

test("whose AI it was changes what the visitor can do about it", () => {
  assert.match(plainFailure(network, { local: true }).message, /AI on this computer/);
  const late = Object.assign(new Error("late"), { name: "TimeoutError" });
  for (const error of [network, late, http(401), http(429), http(500)]) {
    const { code, message } = plainFailure(error, { free: true });
    assert.equal(code, "relay-unreachable");
    assert.doesNotMatch(message, /account|the key\b|model/, "our allowance is not theirs to mend");
  }
});

test("a sentence says what to do, and holds nothing of the provider's own text", () => {
  const secret = "sk-test-0000 at https://api.example/v1";
  for (const status of [400, 401, 402, 404, 413, 422, 429, 500]) {
    const { message } = plainFailure(http(status, secret));
    assert.ok(!message.includes("sk-") && !message.includes("http"), message);
    assert.match(message, /\b(?:Check|Try|Add|Choose|Wait|try)\b/, message);
  }
  const own = new PlainFailure("busy");
  assert.equal(plainFailure(own), own);
});
