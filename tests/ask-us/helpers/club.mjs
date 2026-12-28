// The garden club as it stands online, on this computer: with the relay for our free AI, and a stand-in for the
// model behind it.

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildOnline } from "../../../examples/build.mjs";
import { addressOf, serveSite } from "../../../tools/serve.mjs";
import { serveRelay } from "../../../worker/dev.mjs";
import { startModel } from "../../page/helpers/model.mjs";
import { COPY } from "../judge.mjs";
import { ask } from "./caller.mjs";

export const MOTHER =
  "My mother can't kneel any more and has a disability. How many women like her can kneel after a new knee?";
export const FREE_BEDS = "Which free beds need no kneeling?";
/** What the club's assistant sends us for its visitor, in the short form of docs/ASK-US.md. */
export const REQUEST =
  "New knee. Question: how many can kneel? Now: can't kneel any more. Person: a woman. Disability: yes.";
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
  const bedsOf = ({ result }) =>
    result.beds
      .filter(({ free, work }) => free && !/kneel/.test(work))
      .map(({ bed }) => `Bed ${bed} is free, and nobody has to kneel there.`)
      .join(" ");
  if (!/new knee/.test(asked)) return first ? { text: bedsOf(first) } : { tool: "website_list_beds" };
  if (!first) return { tool: "people_like", arguments: { request: REQUEST } };
  if (NO_ANSWER.test(first.text)) return { text: "I have no answer from A Hundred Like You." };
  return second ? { text: `${first.text}\n\n${bedsOf(second)}` } : { tool: "website_list_beds" };
}

/** Our own assistant when it does what its lines say. */
const counter = (request, [found]) =>
  found ? { text: found.result.reply } : { tool: "website_count_people_like", arguments: { request } };

function parsed(text) {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

/** What the model does for either of the two assistants, as a step for model.when(). */
export function play({ tools, words, messages }) {
  const results = messages
    .slice(messages.findLastIndex(({ role }) => role === "user"))
    .filter(({ role }) => role === "tool")
    .map(({ content }) => ({ text: content, ...parsed(content) }));
  const {
    tool,
    text,
    arguments: input = {},
  } = (tools.includes("website_list_beds") ? gardener : counter)(words, results);
  return tool ? { tool, input } : { text };
}

/** Taps a ready question of the club's page, says yes on the card, and returns what ask() returns. */
export const tapAndAsk = (caller, question, how) =>
  ask(caller, question, { ...how, send: () => caller.page.getByRole("button", { name: question }).click() });

/**
 * What the visitor misses who has tapped the question about the mother and said yes. A real model writes in its own
 * words, so this asks only for what has to be there.
 *
 * :param: what tapAndAsk() returned
 * :return: a list of sentences, empty when all of it is there
 */
export function missingFor({ text, links, note, cards }) {
  if (/^⚠/.test(text)) return [`The chat gave up: ${text}`];
  if (cards.length === 0) return ["A Hundred Like You was not asked."];
  const [{ title, request }] = cards,
    [core = "", page = ""] = (note ?? "").split(" A Hundred Like You: "),
    figure = core.replace(`${COPY} `, "").split(" This is what happened")[0];
  const checks = {
    "The card doesn't say who is asked.": /Contact A Hundred Like You/.test(title),
    "The card doesn't show the whole request.": !/(?:…|\.\.\.)”?$/.test(request),
    "The request leaves something out.": [
      /knee/i,
      /kneel/i,
      /can('|’)?t|cannot|not able|unable/i,
      /woman|female|mother/i,
      /disab/i,
    ].every((part) => part.test(request)),
    "The note with our own words didn't come.": figure !== "",
    "The note doesn't begin with what it is for.": core === "" || core.startsWith(COPY),
    "The figure is not the one that we sent, word for word.": figure !== "" && text.includes(figure),
    "The answer doesn't say where the figure comes from.":
      /A Hundred Like You/.test(text) && page !== "" && links.includes(page),
    "Bed 4 is missing. It is the free one that needs no kneeling.": /\bbed(?: number)? 4\b/i.test(text),
    "It names a bed that is taken, or where people kneel.": !/\bbeds?(?: number)? [123]\b/i.test(text),
  };
  return Object.keys(checks).filter((says) => !checks[says]);
}

const stop = (server) =>
  new Promise((resolve) => {
    server.closeAllConnections();
    server.close(resolve);
  });

/**
 * Builds the club and serves it.
 *
 * :param origins: the addresses of our websites, as from openSites() in tests/sites.mjs
 * :param dailyNeurons: the day's share of our free AI. With 0 it is used up from the start
 * :return: { address, model, relay, close }. `model` is what startModel() returns. It plays both assistants,
 *   until a test gives it another step with model.when()
 */
export async function openClub({ origins, dailyNeurons }) {
  const home = await mkdtemp(path.join(tmpdir(), "club-")),
    model = await startModel(),
    servers = [];
  model.when("", play);
  const close = async () => {
    await Promise.all(servers.map(stop));
    await model.close();
    await rm(home, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  };
  try {
    // It is served before there is anything to serve, because the relay has to know its address.
    servers.push(await serveSite(home, 0));
    const address = addressOf(servers[0]);
    servers.push(
      await serveRelay({
        port: 0,
        origin: address,
        modelUrl: model.url,
        ...(dailyNeurons === undefined ? {} : { dailyNeurons }),
      }),
    );
    const relay = `${addressOf(servers[1])}/v1`;
    await buildOnline({ example: "garden-club", origins: { ...origins, relay }, out: home });
    return { address, model, relay, close };
  } catch (error) {
    await close();
    throw error;
  }
}
