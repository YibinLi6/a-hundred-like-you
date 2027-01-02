// Stands in for the language model behind our relay, so that a test decides what the AI does and
// also when it does it badly.

import { createServer } from "node:http";
import { addressOf } from "../../../tools/serve.mjs";

/**
 * The first example of the first screen says neither "kneel" nor "alone", so our key words find no wish in it. Only an AI
 * hears it, as on the live page, and this one stands in for that.
 */
const FIRST_EXAMPLE = {
  words: "My knee won't let me get down to plant my sunflowers any more",
  heard: {
    joint: "knee",
    goals: [{ quote: "My knee won't let me get down to plant my sunflowers any more", question: "knee-kneel" }],
    unasked: [],
    also: [{ quote: "there's nobody in the house to help me up", about: "lives alone" }],
  },
};

/** What a well-behaved model gives each tool. `words` is what the visitor wrote last. */
const ARGUMENTS = {
  website_propose_goals: (words) =>
    words.includes(FIRST_EXAMPLE.words) ? FIRST_EXAMPLE.heard : { joint: "not said", goals: [], unasked: [] },
  website_find_evidence: (words) => ({ joint: "not said", about: words }),
  website_first_weeks: (words) => ({ joint: "not said", about: words }),
  website_how_did_it_go: (words) => ({ joint: "not said", about: words }),
  website_compare: () => ({ by: "why theirs is different" }),
  website_write_sheet: () => ({ language: "en", questions: [] }),
  website_show_answer: () => ({ question: "" }),
  website_look: () => ({}),
};

/** Uses the first tool it is offered. Then it says what the tool reported. */
function obey({ tools, words, last }) {
  if (last.role === "tool") return { text: reportIn(last.content) };
  const [tool] = tools;
  return tool
    ? { tool, input: (ARGUMENTS[tool] ?? (() => ({ request: words })))(words) }
    : { text: "You are welcome." };
}

/** The sentence for the visitor in what a tool sent back. Without one the model asks a question of its own. */
function reportIn(content) {
  let text = content;
  try {
    const { report, result } = JSON.parse(content);
    text = report ?? result?.report ?? "What else would you like to know?";
  } catch {
    /* it is a sentence already */
  }
  return text.replace(/^Tell the visitor this: /, "");
}

// The page asks the listener (shared/agents/listener.js) about every message that somebody types. It is a request of its own.
const isListener = ({ messages }) => String(messages[0]?.content).startsWith("You are the listener");
const isAbout = ({ messages }, words) =>
  messages.some(({ role, content }) => role === "user" && String(content).includes(words));

/** What each of its answers says that it took, as the AIs online do. */
export const USAGE = { prompt_tokens: 1000, completion_tokens: 50, total_tokens: 1050 };

/** A step for when() that waits until the test lets it go on, and then gives this answer. */
export function gate(answer = null) {
  let open;
  const opened = new Promise((resolve) => {
    open = resolve;
  });
  return {
    open,
    step: async () => {
      await opened;
      return answer;
    },
  };
}

/**
 * Starts the model.
 *
 * Tests run side by side, so each of them knows its own requests by the visitor's words.
 *
 * :return: { url, askedAbout(words), when(words, step), heardAbout(words), hears(words, answer), close }. `step` gets
 *   { tools, words, last, messages } and returns { text }, { tool, input }, { calls } with several of these, { status, says }
 *   for a server that fails, or null for the usual answer. It may be async. With `thinks`, a promise, an AI that streams
 *   shows a sign of life at once and says its words only when that settles.
 *   The listener is left out of the first two and has two of its own. It says NO at once, unless hears() has given it
 *   another `answer`, such as "TODAY", or a step like the ones above.
 */
export async function startModel() {
  const asked = [],
    script = [],
    heard = [];
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const part of request) body += part;
    const { messages, tools = [], stream, temperature, max_tokens: most } = JSON.parse(body);
    const question = {
      messages,
      tools: tools.map((tool) => tool.function.name),
      words: messages.findLast((message) => message.role === "user")?.content ?? "",
      last: messages.at(-1),
      temperature,
      most,
    };
    asked.push(question);
    const { step } = (isListener(question) ? heard : script).findLast(({ words }) => isAbout(question, words)) ?? {};
    const answer = (await step?.(question)) ?? (isListener(question) ? { text: "NO" } : obey(question));
    if (response.destroyed) return;
    if (answer.status)
      return response
        .writeHead(answer.status, { "Content-Type": "application/json" })
        .end(JSON.stringify({ error: { message: answer.says ?? "out of order" } }));
    const { text = "", tool, input, calls = tool ? [{ tool, input }] : [] } = answer;
    const message = { role: "assistant", content: text };
    if (calls.length)
      message.tool_calls = calls.map(({ tool: name, input: own }, index) => ({
        index,
        id: `call-${messages.length}-${index}`,
        type: "function",
        function: { name, arguments: JSON.stringify(own) },
      }));
    const finish_reason = calls.length ? "tool_calls" : "stop";
    if (!stream)
      return response
        .writeHead(200, { "Content-Type": "application/json" })
        .end(JSON.stringify({ choices: [{ index: 0, message, finish_reason }], usage: USAGE }));
    response.writeHead(200, { "Content-Type": "text/event-stream" });
    if (answer.thinks) {
      response.write(`data: ${JSON.stringify({ choices: [{ index: 0, delta: { reasoning: "Hm." } }] })}\n\n`);
      await answer.thinks;
      if (response.destroyed) return;
    }
    for (const [delta, reason] of [
      [message, null],
      [{}, finish_reason],
    ])
      response.write(
        `data: ${JSON.stringify({ choices: [{ index: 0, delta, finish_reason: reason }], ...(reason && { usage: USAGE }) })}\n\n`,
      );
    response.end("data: [DONE]\n\n");
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "localhost", resolve);
  });
  return {
    url: addressOf(server),
    askedAbout: (words) => asked.filter((question) => !isListener(question) && isAbout(question, words)),
    when: (words, step) => script.push({ words, step }),
    heardAbout: (words) => asked.filter((question) => isListener(question) && isAbout(question, words)),
    hears: (words, answer) =>
      heard.push({ words, step: typeof answer === "string" ? () => ({ text: answer }) : answer }),
    close: () => {
      server.closeAllConnections();
      return new Promise((resolve) => server.close(resolve));
    },
  };
}
