// The way from a visitor's page to the AI and back. Every reply of the AI is kept until the visit is over.
// So a visit that was cut short can start again without asking, or paying for, the same thing twice: it gets
// the same replies after the same time, until it is where it was. ai_asks_us.mjs uses this.

import { appendFile, readFile, rm } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { exists, sha256 } from "../tools/files.mjs";

const MOST_TOKENS = 4000; // in one reply, as in ai_ask.py. If the AI thinks before it answers, that counts, too
const LONGEST = 100_000; // milliseconds for one reply. The official chat itself gives up after 90 seconds
const NOT_NOW = [408, 429]; // too slow, too many questions. So a server says no, but not to the question
const COMPLETE = ["stop", "tool_calls"]; // why a reply ends if nothing is missing
/** The toolkit makes up such a number for every request from one page to another. The AI gets to read it, too. */
const MADE_UP = /\b[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/g;

/**
 * What the AI has replied in visits that are not over yet.
 *
 * :param file: where it is written down as well, so that it outlives this program. Without one it is only remembered
 * :param done: the names of the visits that are over
 * :return: { of(visit), keep(visit, reply), over(visit), close() }
 */
export async function openReplies(file, done = new Set()) {
  const kept = new Map(),
    of = (visit) => kept.get(visit) ?? [];
  const remember = (visit, reply) => kept.set(visit, [...of(visit), reply]);
  const lines = file && (await exists(file)) ? (await readFile(file, "utf8")).split("\n").filter(Boolean) : [];
  for (const { visit, ...reply } of lines.map((line) => JSON.parse(line))) {
    if (!done.has(visit)) remember(visit, reply);
  }
  return {
    of,
    async keep(visit, reply) {
      remember(visit, reply);
      if (file) await appendFile(file, `${JSON.stringify({ visit, ...reply })}\n`, { flush: true });
    },
    over: (visit) => kept.delete(visit),
    async close() {
      if (file && kept.size === 0) await rm(file, { force: true });
    },
  };
}

/**
 * Lets the page of one visit talk to the AI.
 *
 * :param address: where the page sends its questions to the AI
 * :param replies: from openReplies
 * :return: { asked, ended, broken, no }, and all of it changes while the visit goes on. `asked` is what was sent to the
 *   AI, and `ended` why replies ended that are not complete. `broken` says how the AI broke down, if it did. Then nothing
 *   more is asked, and the visit has to start again. `no` is what its server says if asking again won't help
 */
export async function connect(page, address, visit, replies) {
  const calls = { asked: [], ended: [], broken: null, no: null },
    times = new Map();
  await page.route(address, async (route) => {
    const reply = (status, contentType, body) =>
      route.fulfill({ status, contentType, headers: { "Access-Control-Allow-Origin": "*" }, body });
    if (calls.broken) return reply(503, "text/plain", calls.broken);
    const request = route.request().postDataJSON();
    calls.asked.push(request);
    const sent = JSON.stringify({ ...request, max_completion_tokens: MOST_TOKENS }),
      name = sha256(sent.replace(MADE_UP, ""));
    const before = times.get(name) ?? 0; // one visit may ask the same thing twice
    times.set(name, before + 1);

    const known = replies.of(visit).filter((reply) => reply.request === name)[before];
    if (known) await wait(known.seconds * 1000);
    const { status, type, text, seconds } = known ? { status: 200, ...known } : await fetchReply(route, sent);
    const end = status === 200 ? whyItEnded(text) : null;
    if (end) {
      if (!known) await replies.keep(visit, { request: name, seconds, type, text });
      if (!COMPLETE.includes(end)) calls.ended.push(end);
    } else if (status === 200) {
      calls.broken = "Its reply broke off.";
    } else {
      calls[status >= 500 || NOT_NOW.includes(status) ? "broken" : "no"] = `${status}: ${messageIn(text)}`;
    }
    return reply(status, type, text);
  });
  return calls;
}

/** Asks the AI. If nobody is there, or the line breaks, it looks as if the server were out of order. */
async function fetchReply(route, sent) {
  const start = performance.now();
  try {
    const response = await route.fetch({ postData: sent, timeout: LONGEST });
    const text = await response.text(),
      seconds = Math.round(performance.now() - start) / 1000;
    return { status: response.status(), type: response.headers()["content-type"], text, seconds };
  } catch {
    return { status: 503, type: "text/plain", text: "Nobody answers there." };
  }
}

/** Why a streamed reply ended, or null if it broke off. */
function whyItEnded(text) {
  const chunks = text
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => parsed(line.slice(5)));
  return chunks.map((chunk) => chunk?.choices?.[0]?.finish_reason).findLast(Boolean) ?? null;
}

const messageIn = (text) => parsed(text)?.error?.message ?? text.slice(0, 300);

function parsed(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
