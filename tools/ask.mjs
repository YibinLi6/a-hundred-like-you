// The server that AI assistants ask, from mcp/: what tools/deploy.mjs needs to know of it. Its own tool, wrangler,
// builds it once more before it sends it. So what is looked through here is what goes online.

import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildAsk } from "../mcp/build.mjs";
import { checkLive, waitFor } from "./check-live.mjs";
import { workerName } from "./cloudflare.mjs";
import { inRoot } from "./files.mjs";
import { leftoversIn } from "./leftovers.mjs";
import { missingIn } from "./missing.mjs";

/** Where mcp/wrangler.jsonc is. */
export const ASK_FOLDER = inRoot("mcp");
/** Its page, as a folder in dist/<env>/. */
const PAGE = "ask/page";
const CALLS = [
  [
    "people_like",
    { request: "New knee. Question: how many can kneel? Now: not said. Person: a woman. Disability: yes." },
  ],
  ["find_evidence", { about: "What helps people kneel after a new knee?" }],
  ["first_weeks", { about: "When can I drive after a new hip?" }],
];
/** What an older client sends: every tool with its words, and an answer of each. */
const MESSAGES = [
  { method: "initialize", params: { protocolVersion: "2025-11-25", capabilities: {} } },
  { method: "tools/list" },
  ...CALLS.map(([name, input]) => ({ method: "tools/call", params: { name, arguments: input } })),
].map((message, id) => ({ jsonrpc: "2.0", id, ...message }));

/** What Cloudflare's tool has to know that isn't in mcp/wrangler.jsonc. */
export const askOptions = ({ ask }) => ["--name", workerName(ask)];

/**
 * Builds it, and looks through what is to be sent.
 *
 * :param out: the folder of all builds, dist/prod
 * :param secret, addresses: as for leftoversIn
 * :return: { leftovers, missing }, two lists of sentences
 */
export async function buildAskCleanly(origins, out, secret, addresses) {
  await buildAsk({ origins, out: path.join(out, "ask") });
  return {
    leftovers: await leftoversIn(path.join(out, "ask"), secret, addresses),
    missing: await missingIn({ [PAGE]: origins.ask }, out),
  };
}

/**
 * Compares what is online with the build: every file of the page, and what the server answers.
 *
 * :param patience: how long to wait for the address to answer, in milliseconds
 * :return: { checked, problems }, as checkLive has it
 */
export async function checkAsk({ ask }, out, { patience = 0 } = {}) {
  const page = await checkLive({ [PAGE]: ask }, out, { patience, sample: 1 });
  const { default: built } = await import(pathToFileURL(path.join(out, "ask", "code", "src", "index.js")).href);
  const here = (request) => built.fetch(request, {}, { waitUntil() {} });
  const problems = await Promise.all(
    MESSAGES.map((message) => waitFor(() => compare(ask, message, here), Math.min(patience, 30_000))),
  );
  return { checked: page.checked, problems: [...page.problems, ...problems.filter(Boolean)] };
}

/** Null if the server online says the same as the one that was just built, or else a sentence. */
async function compare(origin, message, here) {
  const which = `${message.method}${message.params?.name ? ` of ${message.params.name}` : ""}`,
    request = () =>
      new Request(`${origin}/mcp`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
        body: JSON.stringify(message),
      });
  const [online, wanted] = await Promise.all(
    [fetch, here].map(async (ask) => {
      const response = await ask(request()).catch(() => null);
      return response && { status: response.status, text: await response.text() };
    }),
  );
  if (!online) return `ask: ${origin}/mcp does not answer.`;
  if (online.status !== 200) return `ask: ${which} is answered with status ${online.status}.`;
  if (/"isError":true/.test(wanted.text)) return `ask: ${which} has no answer here either: ${wanted.text}`;
  return online.text === wanted.text
    ? null
    : `ask: ${which} is answered otherwise than by the server we built. An older version may be online. Send it with --ask.`;
}
