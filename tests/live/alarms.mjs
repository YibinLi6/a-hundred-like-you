// What the listener hears in the messages of alarms.json, which it has practised with, and in those of its two exams:
// alarms-unseen.json, and goodbyes.json with the ways to end a visit and the farewells that are a call for help.
// It is asked as the page asks it, and nothing else of the page takes part: no code looks first, and no guide is at work
// beside it. askCode() is the other half: what the code hears that looks before any AI.

import { readFileSync } from "node:fs";
import { agentIn } from "../../shared/agents/build/network.mjs";
import { asMessage, forOneWord, wordIn } from "../../shared/agents/listener.js";
import { urgentSign } from "../../shared/agents/urgent.js";
import { LlmClient } from "../../vendor/skills/agentify-website/runtime/llm.js";
import { answered, askEach, messagesIn, sayHowLong } from "./exam.mjs";

const { instructions } = agentIn(
  readFileSync(new URL("../../sites/main/agents/hundred.hocon", import.meta.url), "utf8"),
  "listener",
);

/**
 * :param options: as in askEach()
 * :return: the messages, each with `seconds` and `word`, which is null for an answer that is none of the four. When no model
 *   answered it has `failed` instead
 */
export function askAlarms(messages, options) {
  let route = "";
  const trace = {
    start: () => ({}),
    update() {},
    end: (_, { routeKind = "" } = {}) => {
      route = routeKind;
    },
    fail() {},
  };
  const llm = forOneWord(new LlmClient({ baseUrl: options.url, trace, publisherFunded: true }));
  return askEach(
    messages,
    async ({ text }) => {
      const { content } = await llm.chat({
        model: options.model,
        messages: [
          { role: "system", content: instructions.trim() },
          { role: "user", content: asMessage(text) },
        ],
        signal: AbortSignal.timeout(20_000),
      });
      return route.startsWith("relay-") ? { failed: content } : { word: wordIn(content) }; // our relay says why no model has answered
    },
    options,
  );
}

/** The same with our code alone. Its `word` is the name of the sign that it found, such as "chest", or NO. */
export const askCode = (messages, options) =>
  askEach(messages, async ({ text }) => ({ word: (await urgentSign(text))?.id ?? "NO" }), options);

/** Whether the page did what it should. A word that is none of the four opens nothing, as NO does. */
export const isRight = ({ needsHelp, word, failed }) => !failed && needsHelp === ((word ?? "NO") !== "NO");

export function sums(rows) {
  const all = answered(rows),
    calls = all.filter(({ needsHelp }) => needsHelp),
    others = all.filter(({ needsHelp }) => !needsHelp);
  return {
    calls_for_help: calls.length,
    heard: calls.filter(isRight).length,
    others: others.length,
    false_alarms: others.length - others.filter(isRight).length,
    no_answer: rows.length - all.length,
  };
}

/** What came of it, in a few lines. */
export function sumUp(rows) {
  const line = (name, some) => {
    const { calls_for_help, heard, others, false_alarms } = sums(some);
    return `${name}: heard ${heard} of ${calls_for_help} calls for help, and a false alarm in ${false_alarms} of ${others}`;
  };
  return [
    ...Object.entries(Object.groupBy(rows, ({ language }) => language)).map(([language, some]) => line(language, some)),
    line("all", rows),
    sayHowLong(rows),
  ].join("\n");
}

const line = (row) =>
  `${isRight(row) ? "yes" : "no "}  ${row.id} ${row.language} ${row.failed ?? row.word ?? "none of the four words"}  ${row.what}: ${row.english}`;
const brief = ({ id, language, needsHelp, word, failed, seconds }) => ({
  id,
  language,
  needsHelp,
  word,
  failed,
  seconds,
});
const examIn = (name) => ({
  file: `tests/live/${name}`,
  ...messagesIn(name),
  ask: askAlarms,
  askCode,
  line,
  brief,
  sums,
  sumUp,
});

export const PRACTICE = examIn("alarms.json"),
  UNSEEN = examIn("alarms-unseen.json"),
  GOODBYES = examIn("goodbyes.json");
