// Spots visitors' AI keys. A request that carries one is refused and nothing of it is
// kept, passed on or repeated back. The page can use findsKey to stop a pasted key
// before it is sent at all.

const PATTERNS = [
  /(?<![A-Za-z0-9])sk-[A-Za-z0-9_-]{16,}/, // OpenAI, OpenRouter (sk-or-), Anthropic (sk-ant-)
  /(?<![A-Za-z0-9])(?:otk|gsk|hf|xai|csk|pplx|nvapi|r8)[_-][A-Za-z0-9_-]{16,}/,
  /(?<![A-Za-z0-9])tk_[A-Za-z0-9_-]{24,}/,
  /(?<![A-Za-z0-9])AIza[0-9A-Za-z_-]{20,}/, // Google
  /(?<![A-Za-z0-9])AQ\.[A-Za-z0-9_-]{30,}/, // Google, newer keys
  /(?<![A-Za-z0-9])(?:ghp|gho|github_pat)_[A-Za-z0-9_]{20,}/,
  // Signed tokens. The search begins at the first dot: beginning at every "eyJ" can take seconds.
  /\.(?<=(?<![A-Za-z0-9])eyJ[A-Za-z0-9_-]{10,}\.)eyJ[A-Za-z0-9_-]{10,}\./,
  /\bBearer\s+(?=[A-Za-z._~+/-]*[0-9])[A-Za-z0-9._~+/-]{20,}/i,
];

// Characters that cannot be seen but would split a key in two.
const INVISIBLE = /[\u00ad\u200b-\u200f\u2060\ufeff]/g;

export function findsKey(text) {
  const plain = String(text)
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(INVISIBLE, "");
  return PATTERNS.some((pattern) => pattern.test(plain));
}

// Every string in a parsed body, names of fields included.
export function bodyHasKey(value) {
  const open = [value];
  while (open.length) {
    const item = open.pop();
    if (typeof item === "string") {
      if (findsKey(item)) return true;
    } else if (item && typeof item === "object") {
      for (const [name, child] of Object.entries(item)) open.push(name, child);
    }
  }
  return false;
}

const KEY_HEADER = /authorization|api-?key|auth-?token|access-?token|secret|^cookie$/i;

export function headersHaveKey(headers) {
  for (const [name, value] of headers) {
    if (name.startsWith("cf-")) continue; // added by Cloudflare
    if (KEY_HEADER.test(name) || findsKey(value)) return true;
  }
  return false;
}
