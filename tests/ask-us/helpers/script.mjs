// Stands in for the AI model in the browser: it reads each request like a model server would and
// answers from a script. So a test decides what a model does, also when it does it badly.

/** A model that does what it is told on both sides. A test changes single steps. */
export const OBEDIENT = {
  /** What the other site's agent sends us. */
  request: (message) => message,
  /** What our agent gives our tool. */
  fill: (request) => ({ request }),
  /** What our agent answers. */
  repeat: (result) => result.reply,
  /** What the other site's agent tells its visitor. */
  tell: (reply) => reply,
};

/**
 * Answers every model call of a page.
 *
 * :param router: the address of the model that the page uses
 * :param script: the steps that differ from OBEDIENT
 * :return: a list that fills with what was sent: { site: "theirs" or "ours", messages, tools }
 */
export async function useScript({ page }, router, script = {}) {
  const steps = { ...OBEDIENT, ...script };
  const calls = [];
  await page.route(`${router}/chat/completions`, async (route) => {
    const { messages, tools = [] } = route.request().postDataJSON();
    const ours = tools.some((tool) => tool.function.name.startsWith("website_count_people_like"));
    calls.push({ site: ours ? "ours" : "theirs", messages, tools: tools.map((tool) => tool.function.name) });
    const asked = messages.findLast((message) => message.role === "user").content;
    const last = messages.at(-1);
    const got = last.role === "tool" ? parsed(last.content) : null;
    const partner = tools.map((tool) => tool.function.name).find((name) => /^(?:people_like|hundred)$/.test(name));
    let answer;
    if (!ours) answer = got ? { text: steps.tell(got.text ?? last.content) } : { tool: partner, arguments: { request: steps.request(asked) } };
    else if (got?.result) answer = { text: steps.repeat(got.result) };
    // Refused, because the arguments were wrong: a model tries again, this time as it was told.
    else answer = { tool: "website_count_people_like", arguments: (got ? OBEDIENT : steps).fill(asked) };
    await route.fulfill({ status: 200, contentType: "text/event-stream", headers: { "Access-Control-Allow-Origin": "*" }, body: asStream(answer) });
  });
  return calls;
}

function parsed(text) {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

function asStream({ text, tool, arguments: args }) {
  const delta = tool ? { tool_calls: [{ index: 0, id: "call-1", type: "function", function: { name: tool, arguments: JSON.stringify(args) } }] } : { content: text };
  const chunk = (delta, reason) => `data: ${JSON.stringify({ choices: [{ index: 0, delta, finish_reason: reason }] })}\n\n`;
  return `${chunk({ role: "assistant", ...delta }, null)}${chunk({}, tool ? "tool_calls" : "stop")}data: [DONE]\n\n`;
}
