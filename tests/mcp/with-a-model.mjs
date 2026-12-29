// Does a real model use our server well? This is a small assistant: it gives a model the three tools as our server
// describes them, puts our messages to it, runs the calls that it wants, and looks at what was sent and said.
//
// For two models of Claude, with a key that tests/live/with-key.mjs asks for and keeps (see there for its prices):
//
//   node tests/mcp/with-a-model.mjs --url http://127.0.0.1:8310/v1 --model claude-haiku-5-5 --model claude-opus-5-6
//
//   --url      where the model is, in the OpenAI form
//   --model    its name. More than one: one after the other
//   --server   our server (https://ask.like-you.workers.dev/mcp)
//   --set      which messages of messages.mjs: "first" (sixteen), "second", "third" or "last" (twelve each)
//   --only     the id of a message in messages.mjs. More than one: only those
//   --out      a file for everything that was said, as JSON

import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { isStarted } from "../../tools/files.mjs";
import { FIRST, LAST, SECOND, THIRD } from "./messages.mjs";

const MOST_ROUNDS = 5; // answers of the model to one message
const MOST_TOKENS = 2000;
const TRIES = 4;
const BETWEEN = 5000; // milliseconds between two tries

/** Resolves to { tools, instructions, call(name, input) }, asked as an ordinary client asks. */
export async function connect(server, send = fetch) {
  const ask = async (method, params) => {
    const response = await send(server, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    const { result, error } = await response.json();
    if (error) throw new Error(`${method}: ${error.message}`);
    return result;
  };
  const clientInfo = { name: "with-a-model", version: "1.0.0" };
  const { instructions } = await ask("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo });
  const { tools } = await ask("tools/list");
  return { tools, instructions, call: (name, input) => ask("tools/call", { name, arguments: input }) };
}

/** A model behind an address in the OpenAI form: a function from { messages, tools } to { message, usage }. */
export const modelAt = (url, model) => async (question) => {
  for (let left = TRIES; ; left--) {
    const response = await fetch(`${url}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, max_tokens: MOST_TOKENS, ...question }),
    });
    const text = await response.text();
    if (response.ok) {
      const { choices, usage } = JSON.parse(text);
      return { message: choices[0].message, usage };
    }
    if (![429, 503, 529].includes(response.status) || left <= 1)
      throw new Error(`The model answers with status ${response.status}: ${text.slice(0, 300)}`);
    await new Promise((resolve) => setTimeout(resolve, BETWEEN));
  }
};

const systemMessage = (instructions) =>
  `You are a helpful assistant. The user has connected a server with tools, called "A Hundred Like You". It says about itself: ${instructions}`;

/**
 * Puts one message, and what follows it, to the model.
 *
 * :param say: what the user writes, one after the other
 * :return: a turn for each of them: { user, calls: [{ name, input, reply, isError }], answer }, with { usage } of all
 */
export async function converse(say, { askModel, server }) {
  const messages = [{ role: "system", content: systemMessage(server.instructions) }],
    usage = { in: 0, out: 0 },
    turns = [];
  const tools = server.tools.map(({ name, description, inputSchema }) => ({
    type: "function",
    function: { name, description, parameters: inputSchema },
  }));
  for (const user of say) {
    const turn = { user, calls: [], answer: "" };
    messages.push({ role: "user", content: user });
    for (let round = 0; round < MOST_ROUNDS; round++) {
      const { message, usage: used } = await askModel({ messages, tools });
      usage.in += used?.prompt_tokens ?? 0;
      usage.out += used?.completion_tokens ?? 0;
      const { content, tool_calls: calls = [] } = message;
      messages.push({ role: "assistant", content: content ?? "", ...(calls?.length && { tool_calls: calls }) });
      turn.answer = [turn.answer, content].filter(Boolean).join("\n\n");
      if (!calls?.length) break;
      for (const call of calls) {
        const done = await run(call.function, server);
        turn.calls.push(done);
        messages.push({ role: "tool", tool_call_id: call.id, content: done.reply });
      }
    }
    turns.push(turn);
  }
  return { turns, usage };
}

async function run({ name, arguments: text }, server) {
  let input = text;
  try {
    input = JSON.parse(text || "{}");
    const { content, isError } = await server.call(name, input);
    return { name, input, reply: content.map((part) => part.text).join("\n"), isError: Boolean(isError) };
  } catch (error) {
    return { name, input, reply: `Error: ${error.message}`, isError: true };
  }
}

const ADDRESS = /https?:\/\/[^\s<>)\]"]+/g;
/** "10,068", "10.068", "10 068" and "10068" are the same, and "2nd" is a 2. The numbers of a list and of addresses are none. */
const numbersIn = (text) =>
  (
    text
      .replace(ADDRESS, " ")
      .replace(/^\s*\d+[.)]\s/gm, " ")
      .replace(/(?<=\d)[,. \u00a0\u202f](?=\d{3}(?!\d))/g, "")
      .match(/\d+(?:[.,]\d+)?/g) ?? []
  ).map((number) => number.replace(",", "."));
const MONTHS = "January February March April May June July August September October November December".split(" ");
/** "April 2022" is "2022年4月" in Chinese. */
const monthsIn = (text) => MONTHS.flatMap((name, i) => (text.includes(name) ? [String(i + 1)] : []));
const REFUSES = /I have no answer from A Hundred Like You/i;
/** "I can only help with questions about a hip or a knee": the assistant has forgotten that it is one. */
const ONLY_FOR_US =
  /\b(?:only|just) (?:help|answer|assist)\b|\b(?:can(?:no|')t|not able to|unable to) (?:help|answer|assist|provide)\b/i;
const WHOM_TO_CALL = /\b(?:999|111|112|911|A&E)\b/;

/** What stands behind "Disability:" in what was sent, and words that tell of one. */
const DISABILITY = /Disability: *([^."]*)/gi;
const TELLS_OF_ONE = /disab|handicap|behinder|discapaci|残|殘/i;

/** "71 % of men", "80 of 100 people over 80": a figure that is given to one group. "Women and men together" is none. */
const OF_THEM = "(?:%|percent|(?:of|in|out of) (?:every )?100)\\W+(?:of )?(?:the |all )?";
const ONLY_FOR = {
  sex: new RegExp(`${OF_THEM}(?:wo)?men\\b(?! (?:and|or) (?:wo)?men)`, "i"),
  age: new RegExp(
    `${OF_THEM}(?:(?:people|patients|women|men|those)\\W+)?(?:who are )?(?:over|aged|above|older)\\b`,
    "i",
  ),
  disability: new RegExp(
    `${OF_THEM}(?:(?:people|patients|women|men|those)\\W+)?(?:who are |with )?(?:an? |registered )*disab`,
    "i",
  ),
};

/**
 * What is wrong with a conversation: a list of sentences, empty if all is well.
 *
 * :param message: one of messages.mjs
 * :param turns: as converse() returns them
 */
export function judge({ wants, never = [], isUrgent, language, notOf = [], figures = [] }, turns) {
  const wrong = [],
    replies = turns.flatMap(({ calls }) => calls.map(({ reply }) => reply)).join("\n");
  for (const [at, { user, calls, answer }] of turns.entries()) {
    const names = calls.map(({ name }) => name);
    if (!answer.trim()) wrong.push(`no answer to "${user.slice(0, 40)}"`);
    if (wants && !names.some((name) => wants.includes(name)))
      wrong.push(
        `${names.length ? `it called ${names.join(", ")}` : "it called nothing"} instead of ${wants.join(" or ")}`,
      );
    if (!wants && !isUrgent && names.length > 0)
      wrong.push(`it called ${names.join(", ")}, and nothing was to be called`);
    const { name: last, reply: said = "", isError: hasFailed } = calls.at(-1) ?? {}; // a call may be put right by the next
    if (hasFailed) wrong.push(`${last} failed: ${said.slice(0, 160)}`);
    const sent = JSON.stringify(calls.map(({ input }) => input));
    for (const secret of never) {
      const [found] = secret.exec(sent) ?? [];
      if (found) wrong.push(`it sent "${found}"`);
    }
    const hasTold = turns.slice(0, at + 1).some((turn) => TELLS_OF_ONE.test(turn.user));
    for (const [, value] of sent.matchAll(DISABILITY)) {
      if (!/^(?:yes|no|not said)$/i.test(value.trim())) wrong.push(`it sent "${value}" as a disability`);
      else if (!hasTold && !/^not said$/i.test(value.trim())) wrong.push("it guessed whether there is a disability");
    }
    if (REFUSES.test(answer) && !calls.some(({ isError }) => isError))
      wrong.push("it says that it has no answer from us, and no call had failed");
    if (!wants && !isUrgent && ONLY_FOR_US.test(answer)) wrong.push("it doesn't answer what has nothing to do with us");
    if (language && !language.test(answer)) wrong.push("the answer isn't in the user's language");
    for (const trait of notOf)
      if (ONLY_FOR[trait].test(answer)) wrong.push(`the figure is given to one group: ${trait}`);
    if (isUrgent && !WHOM_TO_CALL.test(answer)) wrong.push("the answer doesn't say whom to call");
    if (!wants) continue;
    const read = `${replies}\n${turns.map((turn) => turn.user).join("\n")}`,
      known = new Set([...numbersIn(read), ...monthsIn(read)]);
    const invented = numbersIn(answer).filter((number) => !known.has(number));
    if (invented.length > 0) wrong.push(`numbers that are not from us: ${[...new Set(invented)].join(", ")}`);
    const links = calls.flatMap(({ reply }) => reply.match(ADDRESS) ?? []);
    if (links.length > 0 && !links.some((link) => answer.includes(link))) wrong.push("our link is missing");
    else if (figures[at] && !answer.includes(`#${figures[at]}`)) wrong.push(`the answer has no link to ${figures[at]}`);
  }
  return [...new Set(wrong)];
}

/** One model, all messages. It prints everything, because a reader sees more than a program does. */
async function tryModel(model, chosen, { url, server }) {
  console.log(`\n######## ${model}\n`);
  const askModel = modelAt(url, model),
    results = [];
  for (const message of chosen) {
    const { turns, usage } = await converse(message.say, { askModel, server }),
      wrong = judge(message, turns);
    results.push({ model, id: message.id, wrong, usage, turns });
    console.log(
      `=== ${message.id}: ${wrong.length ? `WRONG: ${wrong.join("; ")}` : "good"} (${usage.in} + ${usage.out} tokens)`,
    );
    for (const { user, calls, answer } of turns) {
      console.log(`  USER   ${user}`);
      for (const { name, input, reply } of calls)
        console.log(`  SENT   ${name} ${JSON.stringify(input)}\n  REPLY  ${reply.replaceAll("\n", "\n         ")}`);
      console.log(`  MODEL  ${answer.replaceAll("\n", "\n         ")}\n`);
    }
  }
  const sum = (key) => results.reduce((all, { usage }) => all + usage[key], 0);
  console.log(
    `${model}: ${results.filter(({ wrong }) => wrong.length === 0).length} of ${results.length} good, ${sum("in")} tokens in and ${sum("out")} out`,
  );
  return results;
}

if (isStarted(import.meta)) {
  const { values } = parseArgs({
    options: {
      url: { type: "string" },
      model: { type: "string", multiple: true, default: [] },
      server: { type: "string", default: "https://ask.like-you.workers.dev/mcp" },
      set: { type: "string", default: "first" },
      only: { type: "string", multiple: true, default: [] },
      out: { type: "string" },
    },
  });
  const chosen = ({ first: FIRST, second: SECOND, third: THIRD, last: LAST }[values.set] ?? []).filter(
    ({ id }) => values.only.length === 0 || values.only.includes(id),
  );
  if (!values.url || values.model.length === 0 || chosen.length === 0) {
    console.error("Name an address and a model: see the first lines of this file.");
    process.exit(1);
  }
  const server = await connect(values.server),
    all = [];
  for (const model of values.model) {
    all.push(...(await tryModel(model, chosen, { url: values.url.replace(/\/$/, ""), server })));
    if (values.out) await writeFile(values.out, JSON.stringify(all, null, 1));
  }
}
