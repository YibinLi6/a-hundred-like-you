// The headers our web addresses send, written the way Cloudflare and Netlify read them from a file
// called _headers. tools/serve.mjs reads the same file, so what works here works there.
//
// A few general rules do for all of them. A host takes at most 100, and a region can have so many desks
// that rules for each would not fit.

/** An AI the visitor chooses may be any company, or a model on their own computer. */
const ANY_SERVICE = "'self' https: http://localhost:* http://127.0.0.1:*";

const PAGE_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'", // the official chat window brings its own styles
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  `connect-src ${ANY_SERVICE}`,
  `frame-src ${ANY_SERVICE}`, // partner sites answer from a hidden frame
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  // Text from a model can never become part of the page as HTML: the browser refuses it.
  "require-trusted-types-for 'script'",
  "trusted-types agentify-website",
].join("; ");

/** The official policy for the worker that runs agents' tools: no network, no further workers. */
const WORKER_POLICY = "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'";

/** A header that a broader rule has set already must be taken off first, or both would apply. */
const instead = (name, value) => [`! ${name}`, `${name}: ${value}`];

/**
 * Other sites load a bridge in a hidden frame, so framing is allowed there. And they may read its files:
 * these say which of our actions we share, and with whom. Whoever looks after agentic websites, such as
 * a search engine for them, reads that in a visitor's browser before it sends anybody to us. Where a frame can't
 * be loaded, the official program opens the bridge in a window and talks to that, so a bridge keeps its opener.
 */
const BRIDGE = [
  ...instead("Content-Security-Policy", PAGE_POLICY),
  ...instead("Access-Control-Allow-Origin", "*"),
  "! Cross-Origin-Opener-Policy",
];

const RULES = {
  "/*": [
    `Content-Security-Policy: ${PAGE_POLICY}; frame-ancestors 'self'`,
    "Strict-Transport-Security: max-age=31536000",
    "X-Content-Type-Options: nosniff",
    "Referrer-Policy: no-referrer",
    "Permissions-Policy: camera=(), display-capture=(), payment=(), usb=(), serial=(), bluetooth=(), hid=()",
    // A page that has opened ours could otherwise lead the visitor's tab to a copy of it later on.
    "Cross-Origin-Opener-Policy: same-origin",
  ],
  // The letters are the same from one visit to the next, and nobody has to ask for them again for a week.
  "/ui/fonts/*": instead("Cache-Control", "public, max-age=604800"),
  // Public files that other sites and their agents read.
  "/*.bin": ["Access-Control-Allow-Origin: *"],
  "/*.json": ["Access-Control-Allow-Origin: *"],
  "/llms.txt": ["Access-Control-Allow-Origin: *"],
  // The manifest names it as the module with a page's actions. Checkers compare the two.
  "/agents/page-actions.js": ["Access-Control-Allow-Origin: *"],
  // The official program that runs our agents. Some of them look whether it is there.
  "/runtime/index.js": ["Access-Control-Allow-Origin: *"],
  // A region has these folders once more for each desk, one level down.
  "/bridge/*": BRIDGE,
  "/:desk/bridge/*": BRIDGE,
  "/runtime/sandbox-worker.js": instead("Content-Security-Policy", WORKER_POLICY),
  "/:desk/runtime/sandbox-worker.js": instead("Content-Security-Policy", WORKER_POLICY),
};

export function headersFile() {
  return Object.entries(RULES)
    .map(([pattern, lines]) => [pattern, ...lines.map((line) => `  ${line}`), ""].join("\n"))
    .join("\n");
}

/** Reads a _headers file into rules, in the order the host applies them: by the bytes of their patterns. */
export function parseHeaders(text) {
  const rules = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) rules.push({ pattern: line.trim(), remove: [], set: [] });
    else if (line.trim().startsWith("! ")) rules.at(-1).remove.push(line.trim().slice(2).toLowerCase());
    else {
      const [, name, value] = line.trim().match(/^([^:]+):\s*(.*)$/);
      rules.at(-1).set.push([name, value]);
    }
  }
  return rules
    .sort((a, b) => Buffer.compare(Buffer.from(a.pattern), Buffer.from(b.pattern)))
    .map((rule) => ({ ...rule, matches: matcher(rule.pattern) }));
}

/** In a pattern, `*` stands for anything and `:name` for one part between two slashes. */
function matcher(pattern) {
  const source = pattern.split(/(\*|:\w+)/).map((part) => {
    if (part === "*") return ".*";
    return /^:\w+$/.test(part) ? "[^/]+" : part.replace(/[\\^$.|?+()[\]{}]/g, "\\$&");
  });
  const expression = new RegExp(`^${source.join("")}$`);
  return (path) => expression.test(path);
}

/** The headers for one path. When two rules set the same header, a host sends both values. */
export function headersFor(rules, path, defaults = {}) {
  const headers = new Map(Object.entries(defaults).map(([name, value]) => [name.toLowerCase(), value]));
  for (const { matches, remove, set } of rules) {
    if (!matches(path)) continue;
    remove.forEach((name) => headers.delete(name));
    for (const [name, value] of set) {
      const key = name.toLowerCase();
      headers.set(key, headers.has(key) ? `${headers.get(key)}, ${value}` : value);
    }
  }
  return Object.fromEntries(headers);
}
