// The garden club as it stands online, with everything that belongs to it, on this computer: our websites,
// the relay for our free AI, and a stand-in for the model behind it.

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildOnline } from "../../../examples/build.mjs";
import { addressOf, serveSite } from "../../../tools/serve.mjs";
import { serveRelay } from "../../../worker/dev.mjs";
import { startModel } from "../../page/helpers/model.mjs";
import { openSites } from "../../sites.mjs";

export const MOTHER = "My mother can't kneel any more and has a disability. How many women like her can kneel after a new knee?";
export const FREE_BEDS = "Which free beds need no kneeling?";
/** What the club's assistant sends us for its visitor, in the short form of docs/ASK-US.md. */
export const REQUEST = "New knee. Question: how many can kneel? Now: can't kneel any more. Person: a woman. Disability: yes.";
/** How a reply begins that is none, in the toolkit's own rules for partners. */
export const NO_ANSWER = /^(?:The user declined|Skipped|Error from)/;

/**
 * The club's assistant when it does what its lines say.
 *
 * :param asked: what its visitor wrote
 * :param results: what its tools have answered since then, in order: { text } and the parts of a JSON answer
 * :return: what it does next, { text } or { tool, arguments }
 */
export function gardener(asked, [first, second]) {
  const bedsOf = ({ result }) => result.beds.filter(({ free, work }) => free && !/kneel/.test(work)).map(({ bed }) => `Bed ${bed} is free, and nobody has to kneel there.`).join(" ");
  if (!/new knee/.test(asked)) return first ? { text: bedsOf(first) } : { tool: "website_list_beds" };
  if (!first) return { tool: "people_like", arguments: { request: REQUEST } };
  if (NO_ANSWER.test(first.text)) return { text: "I have no answer from A Hundred Like You." };
  return second ? { text: `${first.text}\n\n${bedsOf(second)}` } : { tool: "website_list_beds" };
}

/** Our own assistant when it does what its lines say. */
const counter = (request, [found]) => (found ? { text: found.result.reply } : { tool: "website_count_people_like", arguments: { request } });

function parsed(text) {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

/** What the model does for either of the two assistants, as a step for model.when(). */
export function play({ tools, words, messages }) {
  const results = messages.slice(messages.findLastIndex(({ role }) => role === "user")).filter(({ role }) => role === "tool").map(({ content }) => ({ text: content, ...parsed(content) }));
  const { tool, text, arguments: input = {} } = (tools.includes("website_list_beds") ? gardener : counter)(words, results);
  return tool ? { tool, input } : { text };
}

const stop = (server) => new Promise((resolve) => {
  server.closeAllConnections();
  server.close(resolve);
});

/**
 * Builds and serves it all.
 *
 * :param dailyNeurons: the day's share of our free AI. With 0 it is used up from the start
 * :return: { address, ours, model, relay, close }. `ours` is what openSites() returns, and `model` what startModel()
 *   does. It plays both assistants, until a test gives it another step with model.when()
 */
export async function openClub({ dailyNeurons } = {}) {
  const home = await mkdtemp(path.join(tmpdir(), "club-")), model = await startModel(), servers = [];
  model.when("", play);
  let ours;
  const close = async () => {
    await Promise.all(servers.map(stop));
    await ours?.close();
    await model.close();
    await rm(home, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  };
  try {
    // It is served before there is anything to serve, because the relay has to know its address.
    const club = await serveSite(home, 0);
    servers.push(club);
    const relay = await serveRelay({ port: 0, origin: addressOf(club), modelUrl: model.url, ...(dailyNeurons === undefined ? {} : { dailyNeurons }) });
    servers.push(relay);
    ours = await openSites();
    await buildOnline({ example: "garden-club", origins: { ...ours.origins, relay: `${addressOf(relay)}/v1` }, out: home });
    return { address: addressOf(club), ours, model, relay: addressOf(relay), close };
  } catch (error) {
    await close();
    throw error;
  }
}
