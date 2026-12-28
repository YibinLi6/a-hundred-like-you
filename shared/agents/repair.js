// Small models often mean the right thing and write it down badly: a tool call as plain
// text, a list as a string, a name with a piece missing, JSON that stops half way. This
// puts such calls into the form the runtime expects. It never invents a value: what is missing is
// empty, or the schema's own default.

const squash = (name) =>
  String(name ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

/** Parses JSON that may be cut off, fenced or wrapped in text. Returns undefined when hopeless. */
export function readJson(text) {
  const source = String(text ?? "").trim();
  if (!source) return undefined;
  try {
    return JSON.parse(source);
  } catch {
    /* repaired below */
  }
  const start = source.search(/[{[]/);
  if (start < 0) return undefined;
  const straight = source.slice(start).replace(/[“”]/g, '"');
  return (
    closeJson(straight) ??
    closeJson(
      straight.replace(/(?<=[{[,:]\s*)'|'(?=\s*[}\],:])/g, '"').replace(/([{,]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":'),
    )
  );
}

// Reads up to the end of the first value. When the text stops early, it closes what is open
// at the last place where that makes valid JSON.
function closeJson(text) {
  const open = [];
  let inString = false;
  const cuts = [];
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (inString) {
      if (char === "\\") i += 1;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === "{" || char === "[") open.push(char === "{" ? "}" : "]");
    else if (char === "}" || char === "]") {
      open.pop();
      cuts.push([i + 1, [...open]]);
      if (!open.length) break;
    } else if (char === ",") cuts.push([i, [...open]]);
  }
  const attempts = [[text.length, open, inString ? '"' : ""], ...cuts.reverse().map(([end, left]) => [end, left, ""])];
  for (const [end, left, quote] of attempts) {
    const whole = `${text.slice(0, end)}${quote}${[...left].reverse().join("")}`.replace(/,\s*([}\]])/g, "$1");
    try {
      return JSON.parse(whole);
    } catch {
      /* try an earlier place */
    }
  }
  return undefined;
}

/** The offered tool a model meant, or null. */
export function nearestTool(name, tools) {
  const names = tools.map((tool) => tool.function.name);
  if (names.includes(name)) return name;
  const wanted = squash(String(name ?? "").replace(/^(?:functions?|tools?|default_api)[.:/]/i, ""));
  if (!wanted) return null;
  const same = names.filter((one) => squash(one) === wanted || squash(one.replace(/^website_/, "")) === wanted);
  if (same.length === 1) return same[0];
  const alike = names.filter(
    (one) => wanted.length >= 5 && (squash(one).includes(wanted) || wanted.includes(squash(one))),
  );
  return alike.length === 1 ? alike[0] : null;
}

const shorten = (text, most) => {
  if (text.length <= most) return text;
  const cut = text.lastIndexOf(" ", most);
  return text.slice(0, cut > most * 0.6 ? cut : most).trim();
};

/** Makes a value fit its schema where that needs no guessing. */
export function fit(value, schema) {
  if (!schema?.type) return value;
  if (schema.type === "object") {
    const given = typeof value === "string" ? readJson(value) : value;
    const known = schema.properties || {};
    if (!isObject(given)) {
      // A bare text where { quote: ... } was wanted goes to the first text field.
      const first = (schema.required || Object.keys(known)).find((name) => known[name]?.type === "string");
      return first && typeof value === "string" ? fit({ [first]: value }, schema) : value;
    }
    const fitted = {};
    for (const [name, part] of Object.entries(given)) {
      const key = Object.hasOwn(known, name) ? name : Object.keys(known).find((one) => squash(one) === squash(name));
      if (!key || part === null || part === undefined) continue;
      const value = fit(part, known[key]);
      // An optional choice that is none of the options, such as "" or "not said", is left out.
      if (known[key].enum && !known[key].enum.includes(value) && !schema.required?.includes(key)) continue;
      fitted[key] = value;
    }
    for (const name of schema.required || []) {
      if (Object.hasOwn(fitted, name)) continue;
      if (known[name]?.default !== undefined) fitted[name] = known[name].default;
      else if (known[name]?.type === "array") fitted[name] = [];
      else if (known[name]?.type === "string" && !known[name].enum) fitted[name] = "";
    }
    return fitted;
  }
  if (schema.type === "array") {
    let items = value;
    if (typeof items === "string")
      items =
        readJson(items) ??
        items
          .split(/[;\n]+/)
          .map((item) => item.trim())
          .filter(Boolean);
    if (!Array.isArray(items)) items = [items];
    return items.slice(0, schema.maxItems ?? items.length).map((item) => fit(item, schema.items));
  }
  if (schema.type === "string") {
    const text =
      typeof value === "string"
        ? value
        : Array.isArray(value)
          ? value.join("; ")
          : isObject(value)
            ? JSON.stringify(value)
            : String(value);
    if (schema.enum) {
      const named = schema.enum.filter((option) => squash(text).includes(squash(option)));
      return (
        schema.enum.find((option) => squash(option) === squash(text)) ??
        (named.length === 1 ? named[0] : (schema.default ?? text))
      );
    }
    return schema.maxLength ? shorten(text, schema.maxLength) : text;
  }
  if (
    (schema.type === "number" || schema.type === "integer") &&
    typeof value === "string" &&
    value.trim() &&
    Number.isFinite(Number(value))
  )
    return Number(value);
  if (schema.type === "boolean" && /^(?:true|false)$/i.test(value)) return /^true$/i.test(value);
  return value;
}

// {"arguments": {...}} and {"request": {...}} hold the real arguments one level down.
function unwrap(args, schema) {
  const known = Object.keys(schema?.properties || {});
  if (
    !isObject(args) ||
    Object.keys(args).some((name) => known.includes(name) && !(name === "request" && isObject(args.request)))
  )
    return args;
  for (const name of ["arguments", "parameters", "args", "input", "request", "params"]) {
    const inner = typeof args[name] === "string" ? readJson(args[name]) : args[name];
    if (isObject(inner) && Object.keys(inner).some((key) => known.includes(key))) return inner;
  }
  return args;
}

/** The arguments of one call, fitted to the tool's schema. */
export function fitArguments(raw, tool) {
  const schema = tool.function.parameters;
  const parsed = isObject(raw) ? raw : readJson(raw);
  if (!isObject(parsed)) {
    // A list on its own belongs in the only list the tool takes, a text in the only text.
    const [only] = Object.entries(schema.properties || {}).filter(
      ([, part]) => part.type === (Array.isArray(parsed) ? "array" : "string"),
    );
    return fit(only ? { [only[0]]: parsed ?? String(raw ?? "") } : {}, schema);
  }
  return fit(unwrap(parsed, schema), schema);
}

const CALL_FORMS = [
  /<tool_call>\s*([\s\S]*?)(?:<\/tool_call>|$)/gi,
  /\[TOOL_CALLS\]\s*([\s\S]*)$/gi,
  /<\|python_tag\|>\s*([\s\S]*)$/gi,
  /```(?:json|tool_code|tool_call|python)?\s*([\s\S]*?)(?:```|$)/gi,
  /\[\s*(?:(?:request|call|tool|use)\s*:\s*|(?=website_))([^\]]*)(?:\]|$)/gi,
];
// Calls that could not be read are still no words for the visitor.
const LEFT_OVER = CALL_FORMS.at(-1);
const NAMED = /^\s*<?(?:function=)?([A-Za-z_][\w.-]*)>?\s*(?:\[ARGS\])?\s*(\{[\s\S]*)$/;
const PYTHON = /^\s*(?:print\()?([A-Za-z_][\w.]*)\(([\s\S]*)\)\)?\s*$/;
// "website_show_answer with question: knee-kneel and group: like_me"
const IN_WORDS = /^\s*([A-Za-z_][\w.-]*)(?:\s*[,:]?\s*(?:with\s+)?((?:\w+\s*:\s*)[\s\S]*))?$/;

function pythonArguments(text) {
  const args = {};
  for (const [, name, value] of text.matchAll(
    /([A-Za-z_]\w*)\s*=\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\[[\s\S]*?\](?=\s*(?:,\s*[A-Za-z_]\w*\s*=|$))|[^,]+)/g,
  )) {
    args[name] = /^["']/.test(value) ? value.slice(1, -1) : (readJson(value) ?? value.trim());
  }
  return args;
}

function wordedArguments(text = "") {
  const pairs = text
    .split(/\s*(?:,|;|\band\b)\s*(?=\w+\s*:)/)
    .map((pair) => /^(\w+)\s*:\s*([\s\S]*)$/.exec(pair.trim()))
    .filter(Boolean);
  return Object.fromEntries(pairs.map(([, name, value]) => [name, value.trim().replace(/^["']|["']$/g, "")]));
}

function callsIn(piece, tools) {
  const named = NAMED.exec(piece);
  if (named && nearestTool(named[1], tools)) return [[named[1], readJson(named[2])]];
  const python = PYTHON.exec(piece.trim());
  if (python && nearestTool(python[1], tools)) return [[python[1], pythonArguments(python[2])]];
  const worded = IN_WORDS.exec(piece);
  if (worded && tools.some((tool) => tool.function.name === worded[1]))
    return [[worded[1], wordedArguments(worded[2])]];
  const json = /[{[]/.test(piece) ? readJson(piece) : undefined;
  const found = [];
  for (const item of Array.isArray(json) ? json : [json]) {
    if (!isObject(item)) continue;
    const call = isObject(item.function) ? item.function : item;
    const name = call.name ?? call.tool ?? (typeof item.function === "string" ? item.function : undefined);
    if (typeof name === "string" && nearestTool(name, tools))
      found.push([name, call.arguments ?? call.parameters ?? call.args ?? {}]);
    else if (tools.length === 1) {
      // The arguments alone, when there is only one tool they can be for.
      const known = Object.keys(tools[0].function.parameters?.properties || {});
      if (Object.keys(item).some((key) => known.includes(key) && key !== "request"))
        found.push([tools[0].function.name, item]);
    }
  }
  return found;
}

/** Finds tool calls a model wrote into its text. Returns { calls: [[name, args]], rest }. */
export function callsInText(text, tools) {
  if (!text || !tools?.length) return { calls: [], rest: text };
  for (const form of CALL_FORMS) {
    const calls = [];
    const rest = text.replace(form, (whole, piece) => {
      const found = callsIn(piece, tools);
      calls.push(...found);
      return found.length ? "" : whole;
    });
    if (calls.length) return { calls, rest: rest.trim() };
  }
  const calls = callsIn(text.trim(), tools);
  return calls.length ? { calls, rest: "" } : { calls, rest: text };
}

/**
 * Repairs one reply of a model. `reply` is what LlmClient.chat returned, `tools` what the
 * model was offered. Returns the reply with tool calls the runtime can run.
 */
export function repairReply(reply, tools = []) {
  let content = String(reply.content ?? "")
    .replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, "")
    .replace(/^\s+/, "");
  let calls = reply.toolCalls || [];
  if (!calls.length) {
    const written = callsInText(content, tools);
    if (written.calls.length) {
      calls = written.calls.map(([name, args]) => ({
        type: "function",
        function: { name, arguments: JSON.stringify(args ?? {}) },
      }));
    }
    content = content.replace(LEFT_OVER, "").trim();
  }
  const seen = new Set();
  const repaired = [];
  for (const call of calls) {
    const name = nearestTool(call.function.name, tools) || call.function.name;
    const tool = tools.find((one) => one.function.name === name);
    const args = tool ? JSON.stringify(fitArguments(call.function.arguments, tool)) : call.function.arguments || "{}";
    if (seen.has(`${name} ${args}`)) continue;
    seen.add(`${name} ${args}`);
    repaired.push({
      ...call,
      id: call.id || `call_${repaired.length + 1}_${Math.random().toString(36).slice(2, 8)}`,
      function: { ...call.function, name, arguments: args },
    });
  }
  // Words next to a tool call are a guess at its result. The answer comes after it.
  return { ...reply, content: repaired.length ? "" : content, toolCalls: repaired };
}
