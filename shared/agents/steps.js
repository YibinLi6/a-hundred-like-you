// Reads one agent's work out of the messages the runtime sends: which tools it has used in
// this turn, what they reported, and what a model really needs to see of that.
//
// An action may return { report }: a sentence for the visitor that ends the work. A
// specialist that gets one is done, and it goes to the visitor as it is. With { more: true }
// next to it the guide may still use other tools. With { isSeen: true } the page shows the same
// already, so nobody waits for a translation.
//
// On every page of ours, the first tool a model calls must be able to lead to a second request. The
// challenge's own check calls one with the text "Stage 1 check" and waits for the request that carries
// the result. So an action that can make nothing of what it got gives no report, and says in `next` what
// to do. tests/agents/first-tool.test.mjs calls each of them that way.

const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/** The messages of this turn: everything after the last message of the user. */
const thisTurn = (messages) => messages.slice(messages.findLastIndex((message) => message.role === "user") + 1);

/** The results that came in since the agent spoke last: [{ name, result }]. */
export function newResults(messages) {
  const from = messages.findLastIndex((message) => message.role === "assistant");
  const calls = messages[from]?.tool_calls || [];
  return messages
    .slice(from + 1)
    .filter((message) => message.role === "tool")
    .map((message) => ({
      name: calls.find((call) => call.id === message.tool_call_id)?.function.name || "",
      result: parse(message.content)?.result ?? null,
    }));
}

/** The reports among the new results: { text, more, isSeen }, or null. */
export function newReport(messages) {
  const reports = newResults(messages)
    .map(({ result }) => result)
    .filter((result) => typeof result?.report === "string");
  if (!reports.length) return null;
  const all = (field) => reports.every((result) => result[field] === true);
  return {
    text: [...new Set(reports.map((result) => result.report))].join(" "),
    more: all("more"),
    isSeen: all("isSeen"),
  };
}

/**
 * The tools an agent called in this turn, and those among them it is done with. A page
 * action may be called again until it reports, for example with a better id, but not twice
 * with the same input. A specialist or another site is asked once.
 */
export function toolsUsed(messages) {
  const used = new Set();
  const done = new Set();
  const calls = new Map();
  const inputs = new Set();
  for (const message of thisTurn(messages)) {
    for (const call of message.tool_calls || []) calls.set(call.id, call.function);
    if (message.role !== "tool" || !calls.has(message.tool_call_id)) continue;
    const { name, arguments: input } = calls.get(message.tool_call_id);
    used.add(name);
    const again = inputs.has(`${name} ${input}`) || !/"/.test(input);
    inputs.add(`${name} ${input}`);
    if (!name.startsWith("website_") || again || typeof parse(message.content)?.result?.report === "string")
      done.add(name);
  }
  return { used, done };
}

/**
 * The same conversation with the results of this turn as plain text, so that it can go out
 * without any tools: some providers refuse tool messages then.
 */
export function inPlainText(messages) {
  const at = messages.findLastIndex((message) => message.role === "user");
  const results = messages
    .slice(at + 1)
    .filter((message) => message.role === "tool")
    .map((message) => message.content);
  const lookedUp = results.length ? ["What you looked up:", ...results] : [];
  return [...messages.slice(0, at), { ...messages[at], content: [messages[at].content, ...lookedUp].join("\n\n") }];
}

/**
 * Leaves out what the runtime wraps around a result: addresses, ids and empty fields. Small
 * models get lost in them, and they cost tokens. `tell` words a report for the agent.
 */
export function tidy(messages, tell) {
  return messages.map((message) => {
    if (message.role !== "tool") return message;
    const full = parse(message.content);
    if (full?.cruse && typeof full.text === "string") return { ...message, content: full.text };
    if (!full?.action || !full.status) return message;
    const { status, result, error } = full;
    const said = typeof result?.report === "string" ? tell(result.report) : result;
    return {
      ...message,
      content: JSON.stringify({
        status,
        ...(said === undefined ? {} : { result: said }),
        ...(error === undefined ? {} : { error }),
      }),
    };
  });
}
