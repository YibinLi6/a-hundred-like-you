// The tools of one step of an agent: which it gets, what it reads about them, and which of its calls go out.
// Everything a site has to say to that is handed in: see site-options.js.

import { fitArguments } from "./repair.js";
import { toolsUsed } from "./steps.js";

const LONGEST_REQUEST = 140; // characters

/** A tool call that no model had to write. */
export const callOf = (tool, input) => ({
  id: `call_${crypto.randomUUID()}`,
  type: "function",
  function: { name: tool.function.name, arguments: JSON.stringify(fitArguments(input, tool)) },
});

/** A reply that no model had to write: words. */
export const saying = (content) => ({ content, toolCalls: [], finishReason: "stop", usage: null, model: "" });

/** And one with nothing but calls. */
export const calling = (toolCalls) => ({ ...saying(""), toolCalls, finishReason: "tool_calls" });

export const toolNamed = (name, tools = []) => tools.find((tool) => tool.function.name === name);

/**
 * What an agent may use for its next step, and whether that is its last word: { offered, last }. For a last word the
 * list still holds what it has used, because some providers refuse the request without it.
 *
 * :param offer: what the site says to the names of the tools, if it has a say in them
 * :param settled: nothing is left to do
 */
export function offeredFor({ tools = [], messages }, { offer, settled }) {
  const { used, done } = toolsUsed(messages);
  const pick = (names) => tools.filter((tool) => names.has(tool.function.name));
  const names = tools.map((tool) => tool.function.name).filter((name) => !done.has(name));
  const kept = settled ? [] : (offer?.(names, used) ?? names);
  return kept.length ? { offered: pick(new Set(kept)), last: false } : { offered: pick(used), last: true };
}

/** The runtime can only say "hand off to the X network". The site knows what X is for: `notes`, by the name of the tool. */
export function described(tools, notes) {
  return tools.map((tool) => {
    const note = notes[tool.function.name];
    if (!note) return tool;
    const parameters = {
      type: "object",
      properties: {
        request: {
          type: "string",
          maxLength: LONGEST_REQUEST,
          description: "What you want to know, in one short English sentence.",
        },
      },
      required: ["request"],
    };
    return { ...tool, function: { ...tool.function, description: note, parameters } };
  });
}
const isPartner = (tool) => Boolean(tool.function.parameters?.properties?.request?.maxLength);

const IF_THERE = /^- (\w+), if you have it,/;
/** An agent's instructions without the lines on tools that this page doesn't have: "- some_tool, if you have it, ..." */
export const withoutMissing = (instructions, tools) =>
  instructions
    .split("\n")
    .filter((line) => !IF_THERE.test(line) || toolNamed(IF_THERE.exec(line)[1], tools))
    .join("\n");

/** An AI can name any tool it has ever read of. Only what it was offered for this step counts. */
export const onlyOffered = (reply, tools) => ({
  ...reply,
  toolCalls: reply.toolCalls.filter((call) => toolNamed(call.function.name, tools)),
});

/**
 * The calls that go out. A request to another site is what the site makes of the AI's words (`requests`), and one that it
 * makes without them is `ours`: see the gate in other-sites.js. Without a request nobody is asked.
 */
export function prepared(reply, tools, { requests, ours }) {
  const isReady = ({ function: call }) => {
    if (!isPartner(toolNamed(call.name, tools))) return true;
    const word = requests[call.name],
      theirs = inSight(JSON.parse(call.arguments).request);
    const request = word ? inSight(word(theirs)) : theirs;
    if (word && request === inSight(word(""))) ours.add(request);
    call.arguments = JSON.stringify({ request });
    return request !== "";
  };
  const { toolCalls } = onlyOffered(reply, tools);
  return { ...reply, toolCalls: toolCalls.filter(isReady) };
}

// A text on one line, without the signs that nobody sees. What goes to another site is what the visitor has read.
const inSight = (text) =>
  String(text ?? "")
    .replace(/\s+/g, " ")
    .replace(/[\p{C}\p{Default_Ignorable_Code_Point}]/gu, "")
    .trim();

/** The page can show one thing at a time. */
export function oncePerStep(calls) {
  const names = calls.map((call) => call.function.name);
  return calls.filter((call, i) => names.indexOf(call.function.name) === i);
}
