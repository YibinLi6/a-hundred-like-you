// Turns whatever went wrong with an AI provider into one plain sentence that says what to do.

const SAY = {
  "no-ai": "No AI is set up. You can go on by tapping, or set one up in the AI settings.",
  "key-in-message":
    "That looks like it holds a key or a password, so it was not sent. Keys belong in the AI settings only.",
  nothing: "Please type something first.",
  busy: "The guide is still answering. Please wait a moment, or press Stop.",
  key: "The AI provider did not accept the key. Check it in the AI settings, or sign in again.",
  credit:
    "Your account with the AI provider has no credit left. Add some there, or choose another provider in the AI settings.",
  model: "The AI provider does not have this model. Choose another one in the AI settings.",
  limit: "The AI provider is busy, or your limit there is used up. Wait a minute and try again.",
  refused: "The AI provider refused the request. Try again, or choose another model in the AI settings.",
  provider: "The AI provider has a problem right now. Please try again in a moment.",
  offline: "The page could not reach the AI provider. Check your internet connection and try again.",
  "relay-used-up": "Our free AI allowance for today is used up. You can go on by tapping, or add your own key.",
  "relay-unreachable": "Our free AI can't be reached just now. You can go on by tapping, or add your own key.",
  local:
    "The page could not reach the AI on this computer. Check that it is running and that it allows this page to use it.",
  time: "The AI took too long. Try again, or choose a faster model in the AI settings.",
  stuck: "The AI got stuck on this one. Please ask again in other words.",
  empty: "The AI gave no answer. Please try again.",
  files: "The page could not load all of its own files. Check your connection and try again.",
  unknown: "Something went wrong with the AI. Please try again, or go on by tapping.",
};

/** An error whose message is meant for the visitor. */
export class PlainFailure extends Error {
  constructor(code, message = SAY[code] || SAY.unknown, cause = undefined) {
    super(message, { cause });
    this.name = "PlainFailure";
    this.code = code;
  }
}

const BY_STATUS = {
  400: "refused",
  401: "key",
  402: "credit",
  403: "key",
  404: "model",
  408: "time",
  413: "refused",
  422: "refused",
  429: "limit",
};

function codeOf(error, { local, free }) {
  const isLate = error?.name === "TimeoutError";
  // Our own allowance: the visitor has no account to check and no model to choose.
  if (free && (isLate || /^LLM_(?:HTTP|NETWORK)_ERROR$/.test(error?.code))) return "relay-unreachable";
  if (isLate) return "time";
  if (error?.code === "LLM_HTTP_ERROR") {
    if (
      /model/i.test(error.body) &&
      /not (?:found|exist)|does not exist|unknown|invalid model|no such/i.test(error.body)
    )
      return "model";
    if (/credit|billing|balance|quota/i.test(error.body) && error.status !== 429) return "credit";
    return BY_STATUS[error.status] || (error.status >= 500 ? "provider" : "refused");
  }
  if (error?.code === "LLM_NETWORK_ERROR") return local ? "local" : "offline";
  const message = String(error?.message || error);
  if (/used all \d+ of its steps/.test(message)) return "stuck";
  if (/provider key is required/i.test(message)) return "no-ai";
  if (/A model is required/i.test(message)) return "model";
  if (/manifest fetch|^fetch \d|failed validation|dynamically imported|importing a module/i.test(message))
    return "files";
  return "unknown";
}

/**
 * The visitor's version of an error. `local` is true when the AI runs on their own computer,
 * `free` when it is this site's allowance.
 */
export function plainFailure(error, { local = false, free = false } = {}) {
  if (error instanceof PlainFailure) return error;
  return new PlainFailure(codeOf(error, { local, free }), undefined, error);
}
