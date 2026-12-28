// Asks Workers AI and yields the answer as it comes:
//   { text }                          any number of times
//   { done: true, calls, finish, usage }   once, last
//
// onEnd hears once what the call took, also when it failed or the visitor left:
//   refused   Workers AI did not take the call, so no model ran
//   usage     the tokens as Workers AI counted them, or null if it never said
//   written   how many tokens of the answer there may be by then
//
// signal ends the call, wherever it is. A call that we end ourselves has not been refused: Cloudflare
// doesn't say what it costs, so it counts like one that a visitor leaves.

import { settingsFor, withCost } from "./models.js";
import { Reply } from "./normalise.js";

export function beforeDeadline(promise, deadline, signal) {
  let timer, leave;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), Math.max(0, deadline - Date.now()));
    leave = () => reject(signal.reason);
    if (signal?.aborted) leave();
    signal?.addEventListener("abort", leave);
  });
  return Promise.race([promise, late]).finally(() => {
    clearTimeout(timer);
    signal?.removeEventListener("abort", leave);
  });
}

// The data of each server-sent event, parsed.
async function* events(stream, deadline, signal) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { value, done } = await beforeDeadline(reader.read(), deadline, signal);
      buffer += done ? `${decoder.decode()}\n` : decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop();
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") return;
        let parsed;
        try {
          parsed = JSON.parse(data);
        } catch {
          continue;
        }
        yield parsed;
      }
      if (done) return;
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}

export async function* runModel(ai, { model, input, stream }, { deadline, signal, onEnd }) {
  const settings = settingsFor(model);
  const streamed = stream && settings.stream;
  const reply = new Reply();
  let refused = false;
  // Each piece of a stream is about a token. Of a whole answer we see nothing until it is done.
  let written = streamed ? 0 : input.max_tokens;
  let result;
  const running = ai.run(
    model,
    { ...input, ...settings.extra, ...(streamed ? { stream: true, stream_options: { include_usage: true } } : {}) },
    { signal },
  );
  try {
    result = await beforeDeadline(
      running.catch((error) => {
        refused = !signal.aborted;
        throw error;
      }),
      deadline,
      signal,
    );
    if (typeof result?.getReader === "function") {
      for await (const data of events(result, deadline, signal)) {
        written += 1;
        const text = reply.add(data);
        if (text) yield { text };
      }
    } else {
      const text = reply.add(result);
      if (text) yield { text };
    }
  } finally {
    // An answer that begins when nobody waits for it any more.
    if (!result) running.then((late) => late?.cancel?.()).catch(() => {});
    onEnd({ refused, usage: reply.usage, written });
  }
  const { text, usage, ...end } = reply.end();
  if (text) yield { text };
  yield { done: true, ...end, usage: withCost(model, usage) };
}
