// Turns every shape Workers AI returns into one: pieces of text, whole tool calls,
// a finish reason and token counts. Hidden reasoning is left behind here.
//
// Shapes handled:
//   chat completions   { choices: [{ message | delta: { content, tool_calls } }], usage }
//   older text models  { response, tool_calls: [{ name, arguments }], usage }
//   responses          { output: [{ type: "message" | "function_call" | "reasoning" }], usage }

const asText = (value) => (typeof value === "string" ? value : typeof value === "number" ? String(value) : "");

const TAGS = ["<think>", "</think>", "<thinking>", "</thinking>"];
const TAG = new RegExp(TAGS.join("|"));

// Removes <think>...</think>, also when a tag is split over several pieces. An end tag alone
// means that all before it was reasoning, too. What was passed on earlier can't be taken back.
class ThinkFilter {
  #held = "";
  #inside = false;

  push(piece) {
    this.#held += piece;
    let out = "";
    for (let tag; (tag = TAG.exec(this.#held)); this.#held = this.#held.slice(tag.index + tag[0].length)) {
      const ends = tag[0].startsWith("</");
      if (!this.#inside) out = ends ? "" : out + this.#held.slice(0, tag.index);
      this.#inside = !ends;
    }
    // Keep back only an ending that could be the start of a tag.
    let from = this.#held.lastIndexOf("<");
    if (from < 0 || !TAGS.some((tag) => tag.startsWith(this.#held.slice(from)))) from = this.#held.length;
    if (!this.#inside) out += this.#held.slice(0, from);
    this.#held = this.#held.slice(from);
    return out;
  }

  end() {
    const rest = this.#inside ? "" : this.#held;
    this.#held = "";
    return rest;
  }
}

function usageOf(usage) {
  if (!usage) return null;
  const prompt = usage.prompt_tokens ?? usage.input_tokens;
  const completion = usage.completion_tokens ?? usage.output_tokens;
  if (!Number.isFinite(prompt) || !Number.isFinite(completion)) return null;
  return {
    prompt_tokens: prompt,
    completion_tokens: completion,
    total_tokens: usage.total_tokens ?? prompt + completion,
  };
}

// Collects the pieces of one reply. add() returns the new text to pass on.
export class Reply {
  #think = new ThinkFilter();
  #calls = [];
  #finish = null;
  usage = null;

  add(data) {
    if (data?.error || data?.errors?.length) throw new Error(JSON.stringify(data.error || data.errors));
    this.usage = usageOf(data?.usage) || this.usage;
    let text = "";
    if (Array.isArray(data?.choices)) {
      const choice = data.choices[0];
      const part = choice?.delta || choice?.message;
      text = asText(part?.content);
      for (const call of part?.tool_calls || []) this.#addCall(call);
      this.#finish = choice?.finish_reason || this.#finish;
    } else if (Array.isArray(data?.output)) {
      for (const item of data.output) {
        if (item.type === "function_call") this.#addCall({ id: item.call_id, function: item });
        if (item.type !== "message") continue;
        for (const part of item.content || []) if (part.type === "output_text") text += asText(part.text);
      }
    } else if (data) {
      text = asText(data.response);
      for (const call of data.tool_calls || []) this.#addCall(call);
    }
    return this.#think.push(text);
  }

  // Streamed calls arrive in pieces that share an index. Whole calls have none. Some models give
  // every call the same index. Then a new id begins a new call, and what follows belongs to that.
  #addCall(piece) {
    const fn = piece.function || piece;
    let call = Number.isInteger(piece.index) ? this.#calls.findLast((c) => c.index === piece.index) : null;
    if (call && piece.id && call.id && piece.id !== call.id) call = null;
    if (!call) this.#calls.push((call = { index: piece.index, id: "", name: "", arguments: "" }));
    call.id ||= piece.id || "";
    call.name += fn.name || "";
    const more = fn.arguments || ""; // null while the first piece has only the name
    call.arguments += typeof more === "object" ? JSON.stringify(more) : more;
  }

  // The text still held back, and the calls that arrived complete. A call cut off by
  // the token limit is dropped, since the page would run it with broken input.
  end() {
    const calls = [];
    for (const call of this.#calls) {
      const args = call.arguments.trim() || "{}";
      try {
        JSON.parse(args);
      } catch {
        continue;
      }
      if (!call.name) continue;
      calls.push({
        id: call.id || `call_${crypto.randomUUID().replaceAll("-", "").slice(0, 24)}`,
        type: "function",
        function: { name: call.name, arguments: args },
      });
    }
    const finish = calls.length ? "tool_calls" : this.#finish === "length" ? "length" : "stop";
    return { text: this.#think.end(), calls, finish, usage: this.usage };
  }
}
