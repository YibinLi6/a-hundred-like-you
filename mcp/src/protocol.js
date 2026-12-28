// The Model Context Protocol, as far as a server needs it that has three tools, no sessions and no streams.
//
// It speaks two dialects. Since the revision of July 2026 every request says for itself which revision it is in, and
// what the client can do. Before that a client said it once, with "initialize". Here nothing is remembered in either
// case: an older client names its revision in a header, and all of them get the same answers.
// https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http

import { SITES } from "./sites.js"; // written by build.mjs
import { callTool, INSTRUCTIONS, TOOLS } from "./tools.js";

/** Newest first. */
export const STATELESS = ["2026-07-28"];
export const WITH_A_HANDSHAKE = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const META = "io.modelcontextprotocol/";
const SERVER = {
  name: "a-hundred-like-you",
  title: "A Hundred Like You",
  version: "1.0.0",
  websiteUrl: SITES.main,
  icons: [{ src: `${SITES.ask}/ui/icon-180.png`, mimeType: "image/png", sizes: ["180x180"] }],
};
const CAN = { tools: {} };
/** Tools and what they are for change only with a new version of this server. */
const KEEP = { ttlMs: 3_600_000, cacheScope: "public" };

export const PLAIN_ERRORS = {
  type: { code: -32600, message: "Send the message as application/json." },
  json: { code: -32700, message: "This is not JSON." },
  long: { code: -32600, message: "The message is too long." },
  ours: { code: -32603, message: "Something went wrong here. Please try again." },
};
const invalid = (message) => ({ code: -32600, message });
const wrongParams = (message) => ({ code: -32602, message });
const headerMismatch = (name) => ({
  code: -32020,
  message: `Header mismatch: ${name} does not say what the message says.`,
});
const unsupported = (requested, supported) => ({
  code: -32022,
  message: "Unsupported protocol version",
  data: { supported, requested },
});

/** An error as answer() returns it. Without an id when nobody can tell which request it belongs to. */
export const problem = (status, error, id) => ({
  status,
  body: { jsonrpc: "2.0", ...(id === undefined ? {} : { id }), error },
});

const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const isId = (id) => typeof id === "string" || Number.isInteger(id);

/**
 * Answers what came in one POST.
 *
 * :param message: the JSON of the request
 * :param from: { request, env }, as Cloudflare hands them over
 * :return: { status, body }, the HTTP status and the JSON to send. Whatever wants no answer has no body
 */
export async function answer(message, from) {
  // The revision of March 2025 let a client send several. We know of none that does, and every other revision has one.
  if (Array.isArray(message)) return problem(400, invalid("Send one message at a time."));
  if (!isObject(message) || message.jsonrpc !== "2.0")
    return problem(400, invalid("This is not a JSON-RPC 2.0 message."));
  const { id, method, params = {} } = message;
  // Older clients may send answers. Nobody here has asked them anything.
  if (method === undefined && ("result" in message || "error" in message)) return { status: 202 };
  if (typeof method !== "string") return problem(400, invalid("The message has no method."));
  const isNotification = !("id" in message);
  if (!isNotification && !isId(id)) return problem(400, invalid("The id must be a string or a whole number."));
  if (!isObject(params)) return problem(400, wrongParams("params must be an object."), id);
  if (isNotification) return { status: 202 };

  const { isStateless, wrong } = revisionOf(message, from.request.headers);
  if (wrong) return problem(400, wrong, id);
  const methods = { ...ALWAYS, ...(isStateless ? NOW : BEFORE) };
  const does = Object.hasOwn(methods, method) && methods[method];
  if (!does) return problem(isStateless ? 404 : 200, { code: -32601, message: "Method not found" }, id);
  const { error, ...result } = await does(params, from);
  if (error) return problem(200, error, id);
  const about = { resultType: "complete", _meta: { [`${META}serverInfo`]: SERVER } };
  return { status: 200, body: { jsonrpc: "2.0", id, result: isStateless ? { ...about, ...result } : result } };
}

/** What a method answers: the fields of its result, or { error }. */
const ALWAYS = { "tools/list": () => ({ tools: TOOLS, ...KEEP }), "tools/call": callOne };
const NOW = {
  "server/discover": () => ({ supportedVersions: STATELESS, capabilities: CAN, instructions: INSTRUCTIONS, ...KEEP }),
};
const BEFORE = {
  initialize: ({ protocolVersion }) => ({
    protocolVersion: WITH_A_HANDSHAKE.includes(protocolVersion) ? protocolVersion : WITH_A_HANDSHAKE[0],
    capabilities: CAN,
    serverInfo: SERVER,
    instructions: INSTRUCTIONS,
  }),
  ping: () => ({}),
};

async function callOne({ name, arguments: input = {} }, from) {
  const names = TOOLS.map((tool) => tool.name);
  if (!names.includes(name)) return { error: wrongParams(`Unknown tool. There are: ${names.join(", ")}.`) };
  return callTool(name, input, from);
}

/**
 * Which dialect a request is in: { isStateless }, or { wrong } with the error when it fits neither. What the
 * newer one says in a header it says in the message, too, and both have to be the same.
 */
function revisionOf({ method, params }, headers) {
  const meta = params?._meta ?? {},
    said = meta[`${META}protocolVersion`],
    header = headers.get("mcp-protocol-version");
  if (said === undefined && !STATELESS.includes(header) && !Object.hasOwn(NOW, method)) {
    const isKnown = method === "initialize" || header === null || WITH_A_HANDSHAKE.includes(header);
    return isKnown ? { isStateless: false } : { wrong: unsupported(header, [...STATELESS, ...WITH_A_HANDSHAKE]) };
  }
  if (said === undefined) return { wrong: wrongParams(`Missing _meta["${META}protocolVersion"].`) };
  if (header !== said) return { wrong: headerMismatch("MCP-Protocol-Version") };
  if (!STATELESS.includes(said)) return { wrong: unsupported(said, STATELESS) };
  if (!isObject(meta[`${META}clientCapabilities`]))
    return { wrong: wrongParams(`Missing _meta["${META}clientCapabilities"].`) };
  if (method === "tools/call" && typeof params.name !== "string")
    return { wrong: wrongParams("tools/call needs the name of a tool.") };
  const mirrored = { "Mcp-Method": method, ...(method === "tools/call" && { "Mcp-Name": params.name }) };
  for (const [name, value] of Object.entries(mirrored)) {
    if (plain(headers.get(name)) !== value) return { wrong: headerMismatch(name) };
  }
  return { isStateless: true };
}

/** A header can only have plain letters. A name with others comes as "=?base64?...?=". */
function plain(header) {
  const [, packed] = /^=\?base64\?(.*)\?=$/.exec(header ?? "") ?? [];
  if (packed === undefined) return header;
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(packed), (letter) => letter.codePointAt(0)));
  } catch {
    return null;
  }
}
