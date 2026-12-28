// What the listener hears in the messages of alarms.json. It is asked as the page asks it, one message after the other, and
// nothing else of the page takes part: no code looks first, and no guide is at work beside it.

import { readFileSync } from "node:fs";
import { agentIn } from "../../shared/agents/build/network.mjs";
import { asMessage, forOneWord, wordIn } from "../../shared/agents/listener.js";
import { LlmClient } from "../../vendor/skills/agentify-website/runtime/llm.js";

const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
export const { about: WHERE_FROM, messages: ALARMS } = JSON.parse(read("alarms.json"));
const { instructions } = agentIn(read("../../sites/main/agents/hundred.hocon"), "listener");

/** Between two calls to our relay, in milliseconds. It takes 30 a minute from one address, and somebody else may be there, too. */
export const PAUSE = 3_000;

/**
 * :param url: a server that speaks the OpenAI protocol, or our relay
 * :param origin: the website it is asked for. Our relay answers no other
 * :param pause: milliseconds from the beginning of one call to the next
 * :param onAnswer: called with each row as soon as it is there
 * :return: the messages, each with `word` (null for an answer that is none of the four), `seconds`, and `failed` when no model answered
 */
export async function askAlarms(messages, { url, model, origin = null, pause = 0, onAnswer = () => {} }) {
  const online = globalThis.fetch, rows = [];
  let route = "";
  const trace = { start: () => ({}), update() {}, end: (_, { routeKind = "" } = {}) => { route = routeKind; }, fail() {} };
  const llm = forOneWord(new LlmClient({ baseUrl: url, trace, publisherFunded: true }));
  if (origin) globalThis.fetch = (address, options = {}) => online(address, { ...options, headers: { ...options.headers, Origin: origin } });
  try {
    for (const message of messages) {
      const started = performance.now(), row = { ...message, word: null };
      try {
        const { content } = await llm.chat({ model, messages: [{ role: "system", content: instructions.trim() }, { role: "user", content: asMessage(message.text) }], signal: AbortSignal.timeout(20_000) });
        if (route.startsWith("relay-")) row.failed = content; // our relay says why no model has answered
        else row.word = wordIn(content);
      } catch (error) {
        row.failed = error.message;
      }
      row.seconds = (performance.now() - started) / 1000;
      rows.push(row);
      onAnswer(row);
      if (message !== messages.at(-1)) await new Promise((go) => { setTimeout(go, Math.max(0, pause - 1000 * row.seconds)); });
    }
  } finally {
    globalThis.fetch = online;
  }
  return rows;
}

/** Whether the page did what it should. A word that is none of the four opens nothing, as NO does. */
export const isRight = ({ needsHelp, word, failed }) => !failed && needsHelp === (word !== null && word !== "NO");

/** What came of it, in a few lines. */
export function sumUp(rows) {
  const count = (some, test) => some.filter(test).length, answered = rows.filter(({ failed }) => !failed);
  const line = (name, some) => {
    const [calls, others] = [true, false].map((is) => some.filter(({ needsHelp }) => needsHelp === is));
    return `${name}: heard ${count(calls, isRight)} of ${calls.length} calls for help, and a false alarm in ${others.length - count(others, isRight)} of ${others.length}`;
  };
  const seconds = answered.map((row) => row.seconds).sort((one, other) => one - other), at = (part) => (seconds[Math.floor(seconds.length * part)] ?? 0).toFixed(1);
  return [
    ...[...new Set(rows.map(({ language }) => language))].map((language) => line(language, answered.filter((row) => row.language === language))),
    line("all", answered),
    `seconds: ${at(0.5)} in the middle, nine in ten under ${at(0.9)}. No answer: ${rows.length - answered.length} of ${rows.length}`,
  ].join("\n");
}
