// Writes answers in the OpenAI chat completions form, streamed or whole.

import { CUT_SHORT, NOTICES, statusFor } from "./notices.js";

const encoder = new TextEncoder();

// The page's model client records X-Nsdeploy-LLM-Route with each call, so the page
// can tell a notice from an answer without any change to the runtime.
const statusHeaders = (status) => ({
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "X-Relay-Status": status,
  ...(status === "ok" ? {} : { "X-Nsdeploy-LLM-Route": `relay-${status}` }),
});

// A notice names no model, so the page never counts it as a model's reply.
const envelope = (object, model, status) => ({
  id: `chatcmpl-${crypto.randomUUID()}`,
  object,
  created: Math.floor(Date.now() / 1000),
  ...(status === "ok" ? { model } : {}),
  relay_status: status,
});

export function notice(status) {
  return (async function* () {
    yield { text: NOTICES[status] };
    yield { done: true, calls: [], finish: "stop", usage: null };
  })();
}

// Waits for the first real output, so that the headers can say what happened.
async function open(answer) {
  try {
    const first = await answer.next();
    if (first.value.done && !first.value.calls.length) {
      return open(notice("no-answer")).then((opened) => ({ ...opened, status: "no-answer" }));
    }
    return { status: "ok", first: first.value, rest: answer };
  } catch (error) {
    const status = statusFor(error);
    return { ...(await open(notice(status))), status };
  }
}

async function* joined(first, rest) {
  try {
    yield first;
    if (!first.done) yield* rest;
  } finally {
    await rest.return(); // a visitor may leave before anybody has asked for the rest
  }
}

/** onLeave hears when the visitor goes in the middle of a stream. */
export async function respond(answer, { model, stream, status: known, onLeave = () => {} }) {
  const opened = await open(answer);
  const status = known || opened.status;
  const events = joined(opened.first, opened.rest);
  return stream ? streamed(events, model, status, onLeave) : whole(events, model, status);
}

async function whole(events, model, status) {
  let content = "";
  let end;
  try {
    for await (const event of events) {
      if (event.done) end = event;
      else content += event.text;
    }
  } catch {
    content += CUT_SHORT;
    end = { calls: [], finish: "stop", usage: null };
  }
  const message = { role: "assistant", content: content || null };
  if (end.calls.length) message.tool_calls = end.calls;
  return Response.json(
    {
      ...envelope("chat.completion", model, status),
      choices: [{ index: 0, message, finish_reason: end.finish }],
      ...(end.usage ? { usage: end.usage } : {}),
    },
    { headers: statusHeaders(status) },
  );
}

function streamed(events, model, status, onLeave) {
  const head = envelope("chat.completion.chunk", model, status);
  let started = false;
  const chunk = (delta, finish = null, extra = {}) => {
    const role = started ? {} : { role: "assistant" };
    started = true;
    return `data: ${JSON.stringify({ ...head, choices: [{ index: 0, delta: { ...role, ...delta }, finish_reason: finish }], ...extra })}\n\n`;
  };
  const closing = ({ calls, finish, usage }) => {
    let out = "";
    if (calls.length) out += chunk({ tool_calls: calls.map((call, index) => ({ index, ...call })) });
    out += chunk({}, finish, usage ? { usage } : {});
    return `${out}data: [DONE]\n\n`;
  };
  const body = new ReadableStream({
    async pull(controller) {
      let out;
      let last = false;
      try {
        const { value } = await events.next();
        last = value.done === true;
        out = last ? closing(value) : chunk({ content: value.text });
      } catch {
        last = true;
        out = chunk({ content: CUT_SHORT }) + closing({ calls: [], finish: "stop", usage: null });
      }
      controller.enqueue(encoder.encode(out));
      if (last) controller.close();
    },
    // The visitor has left, so the model need not go on.
    cancel() {
      onLeave();
      return events.return();
    },
  });
  return new Response(body, {
    headers: { ...statusHeaders(status), "Content-Type": "text/event-stream; charset=utf-8" },
  });
}
