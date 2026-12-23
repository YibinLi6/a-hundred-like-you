// Stands in for the language model behind our relay, so that a test decides what the AI does and
// also when it does it badly.

import { createServer } from "node:http";
import { addressOf } from "../../../tools/serve.mjs";

/** What a well-behaved model gives each tool. `words` is what the visitor wrote last. */
const ARGUMENTS = {
  website_propose_goals: () => ({ joint: "not said", goals: [], unasked: [] }),
  website_find_evidence: (words) => ({ joint: "not said", about: words }),
  website_first_weeks: (words) => ({ joint: "not said", about: words }),
  website_how_did_it_go: (words) => ({ joint: "not said", about: words }),
  website_write_sheet: () => ({ language: "en", questions: [] }),
  website_show_answer: () => ({ question: "" }),
  website_look: () => ({}),
};

/** Uses the first tool it is offered. Then it says what the tool reported. */
function obey({ tools, words, last }) {
  if (last.role === "tool") return { text: reportIn(last.content) };
  const [tool] = tools;
  return tool ? { tool, input: (ARGUMENTS[tool] ?? (() => ({ request: words })))(words) } : { text: "You are welcome." };
}

/** The sentence for the visitor in what a tool sent back. */
function reportIn(content) {
  let text = content;
  try {
    text = JSON.parse(content).report ?? content;
  } catch { /* it is a sentence already */ }
  return text.replace(/^Tell the visitor this: /, "");
}

const isAbout = ({ messages }, words) => messages.some(({ role, content }) => role === "user" && String(content).includes(words));

/**
 * Starts the model.
 *
 * Tests run side by side, so each of them knows its own requests by the visitor's words.
 *
 * :return: { url, askedAbout(words), when(words, step), close }. `step` gets { tools, words, last, messages }
 *   and returns { text }, { tool, input }, { status, says } for a server that fails, or null for the
 *   usual answer. It may be async.
 */
export async function startModel() {
  const asked = [], script = [];
  const server = createServer(async (request, response) => {
    let body = "";
    for await (const part of request) body += part;
    const { messages, tools = [], stream } = JSON.parse(body);
    const question = {
      messages, tools: tools.map((tool) => tool.function.name),
      words: messages.findLast((message) => message.role === "user")?.content ?? "",
      last: messages.at(-1),
    };
    asked.push(question);
    const step = script.findLast(({ words }) => isAbout(question, words))?.step;
    const answer = await step?.(question) ?? obey(question);
    if (response.destroyed) return;
    if (answer.status) return response.writeHead(answer.status, { "Content-Type": "application/json" }).end(JSON.stringify({ error: { message: answer.says ?? "out of order" } }));
    const { text = "", tool, input } = answer;
    const message = { role: "assistant", content: text, ...(tool ? { tool_calls: [{ index: 0, id: `call-${messages.length}`, type: "function", function: { name: tool, arguments: JSON.stringify(input) } }] } : {}) };
    const finish_reason = tool ? "tool_calls" : "stop";
    if (!stream) return response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ choices: [{ index: 0, message, finish_reason }] }));
    response.writeHead(200, { "Content-Type": "text/event-stream" });
    for (const [delta, reason] of [[message, null], [{}, finish_reason]]) response.write(`data: ${JSON.stringify({ choices: [{ index: 0, delta, finish_reason: reason }] })}\n\n`);
    response.end("data: [DONE]\n\n");
  });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "localhost", resolve);
  });
  return {
    url: addressOf(server),
    askedAbout: (words) => asked.filter((question) => isAbout(question, words)),
    when: (words, step) => script.push({ words, step }),
    close: () => { server.closeAllConnections(); return new Promise((resolve) => server.close(resolve)); },
  };
}
