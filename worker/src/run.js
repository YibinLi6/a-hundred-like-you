// Asks Workers AI and yields the answer as it comes:
//   { text }                          any number of times
//   { done: true, calls, finish, usage }   once, last

import { settingsFor } from "./models.js";
import { Reply } from "./normalise.js";

function beforeDeadline(promise, deadline) {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("model timeout")), Math.max(0, deadline - Date.now()));
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}

// The data of each server-sent event, parsed.
async function* events(stream, deadline) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await beforeDeadline(reader.read(), deadline);
      buffer += done ? `${decoder.decode()}\n` : decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") return;
        let parsed;
        try { parsed = JSON.parse(data); } catch { continue; }
        yield parsed;
      }
      if (done) return;
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}

export async function* runModel(ai, { model, input, stream }, ms) {
  const settings = settingsFor(model);
  const streamed = stream && settings.stream;
  const deadline = Date.now() + ms;
  const result = await beforeDeadline(
    ai.run(model, {
      ...input,
      ...settings.extra,
      ...(streamed ? { stream: true, stream_options: { include_usage: true } } : {}),
    }),
    deadline,
  );
  const reply = new Reply();
  if (typeof result?.getReader === "function") {
    for await (const data of events(result, deadline)) {
      const text = reply.add(data);
      if (text) yield { text };
    }
  } else {
    const text = reply.add(result);
    if (text) yield { text };
  }
  const { text, ...end } = reply.end();
  if (text) yield { text };
  yield { done: true, ...end };
}
