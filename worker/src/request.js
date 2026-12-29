// Reads a chat request and rebuilds it from the few fields we allow. Everything
// else is dropped, so the model only ever sees what is listed here.

import { LIMITS } from "./config.js";
import { bodyHasKey, findsKey } from "./keys.js";
import { KEY_SENT, Refusal } from "./refusal.js";

const TOO_BIG = "This conversation has grown too long for our free AI. Start a new chat, or add your own key.";
const bad = () => new Refusal(400, "Our free AI could not read that request. Start a new chat and try again.");
const isObject = (value) => !!value && typeof value === "object" && !Array.isArray(value);
const NAME = /^[A-Za-z0-9_-]{1,64}$/;

async function readText(request) {
  if (Number(request.headers.get("content-length")) > LIMITS.bodyBytes) throw new Refusal(413, TOO_BIG);
  const reader = request.body?.getReader();
  if (!reader) throw bad();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return { text: text + decoder.decode(), bytes: size };
    size += value.byteLength;
    if (size > LIMITS.bodyBytes) {
      await reader.cancel();
      throw new Refusal(413, TOO_BIG);
    }
    text += decoder.decode(value, { stream: true });
  }
}

function textOf(content) {
  if (content == null) return "";
  if (typeof content === "string") return content;
  if (Array.isArray(content) && content.every((part) => part?.type === "text" && typeof part.text === "string")) {
    const text = content.map((part) => part.text).join("");
    if (findsKey(text)) throw new Refusal(400, KEY_SENT); // each part may hold a piece of it
    return text;
  }
  throw bad(); // pictures, sound and files are not for this relay
}

function cleanCall(call) {
  const fn = call?.function;
  // The name is the model's own, so a misspelt one must still come back to it.
  if (typeof call?.id !== "string" || typeof fn?.name !== "string" || typeof fn.arguments !== "string") throw bad();
  return {
    id: call.id.slice(0, 128),
    type: "function",
    function: { name: fn.name.slice(0, 64), arguments: fn.arguments },
  };
}

function cleanMessage(message) {
  if (!isObject(message)) throw bad();
  const { role } = message;
  const content = textOf(message.content);
  if (role === "system" || role === "user") return { role, content };
  if (role === "tool") {
    if (typeof message.tool_call_id !== "string") throw bad();
    return { role, content, tool_call_id: message.tool_call_id.slice(0, 128) };
  }
  if (role !== "assistant") throw bad();
  const calls = message.tool_calls;
  if (calls == null) return { role, content };
  if (!Array.isArray(calls) || calls.length > LIMITS.tools) throw bad();
  return calls.length ? { role, content, tool_calls: calls.map(cleanCall) } : { role, content };
}

function cleanTool(tool) {
  const fn = tool?.function;
  if (tool?.type !== "function" || typeof fn?.name !== "string" || !NAME.test(fn.name)) throw bad();
  return {
    type: "function",
    function: {
      name: fn.name,
      description: typeof fn.description === "string" ? fn.description : "",
      parameters: isObject(fn.parameters) ? fn.parameters : { type: "object", properties: {} },
    },
  };
}

const within = (value, low, high, fallback) =>
  Number.isFinite(value) ? Math.min(high, Math.max(low, value)) : fallback;

export async function readChatRequest(request, config) {
  // Looked at twice: as it is written, and then every string as it is meant. Each finds keys that the other misses.
  const { text, bytes } = await readText(request);
  if (findsKey(text)) throw new Refusal(400, KEY_SENT);
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    throw bad();
  }
  if (bodyHasKey(body)) throw new Refusal(400, KEY_SENT);
  if (!isObject(body)) throw bad();

  if (!config.models.includes(body.model)) throw new Refusal(400, "Our free AI does not offer that model.");
  if (!Array.isArray(body.messages) || !body.messages.length) throw bad();
  if (body.messages.length > LIMITS.messages) throw new Refusal(413, TOO_BIG);
  const tools = body.tools ?? [];
  if (!Array.isArray(tools) || tools.length > LIMITS.tools) throw bad();

  const messages = body.messages.map(cleanMessage);
  const [first] = messages;
  if (
    !config.marker ||
    first.role !== "system" ||
    !first.content.includes(config.marker) ||
    messages.slice(1).some((message) => message.role === "system")
  ) {
    throw new Refusal(403, "Our free AI only works for the agents of this site.");
  }

  const input = {
    messages,
    temperature: within(body.temperature, 0, LIMITS.temperature, LIMITS.defaultTemperature),
    max_tokens: Math.round(
      within(body.max_tokens ?? body.max_completion_tokens, 1, LIMITS.outputTokens, LIMITS.outputTokens),
    ),
  };
  if (tools.length) {
    input.tools = tools.map(cleanTool);
    input.tool_choice = body.tool_choice === "none" ? "none" : "auto";
  }
  return { model: body.model, input, stream: body.stream === true, bytes };
}
