// The companies whose AI a visitor can use here with a key of their own. It is the list of the official runtime,
// line by line. There it stands in ui.js, in the middle of a whole page that we don't use, and with everything
// that this page needs, the settings took a second longer to open on a slow phone. tests/agents/setup.test.mjs makes
// sure that both are the same.

export const COMPANIES = [
  {
    name: "Otari",
    keyUrl: "https://otari.ai/dashboard#/keys",
    router: "https://api.otari.ai/api/v1",
    model: "alibaba/qwen3.8-flash",
    keyPrefixes: ["otk_"],
    accessNote: "Billing may be required",
  },
  // A key of the EU belongs to another address of the same company, so it has no name to choose.
  {
    name: "Otari EU",
    keyUrl: "https://otari.ai/dashboard#/keys",
    router: "https://eu.api.otari.ai/api/v1",
    model: "alibaba/qwen3.8-flash",
    keyPrefixes: ["otk_v1_eu_"],
    accessNote: "Billing may be required",
    button: false,
  },
  {
    name: "Google AI Studio",
    keyUrl: "https://aistudio.google.com/apikey",
    router: "https://generativelanguage.googleapis.com/v1beta/openai",
    model: "models/gemini-3.8-flash",
    keyPrefixes: ["AIza", "AQ."],
    accessNote: "Free tier",
  },
  {
    name: "Groq",
    keyUrl: "https://console.groq.com/keys",
    router: "https://api.groq.com/openai/v1",
    model: "openai/gpt-oss-120b",
    keyPrefixes: ["gsk_"],
    accessNote: "Free tier",
  },
  {
    name: "OpenRouter",
    keyUrl: "https://openrouter.ai/settings/keys",
    router: "https://openrouter.ai/api/v1",
    model: "google/gemma-4-31b-it:free",
    keyPrefixes: ["sk-or-"],
    accessNote: "Free tier",
  },
  {
    name: "OpenAI",
    keyUrl: "https://platform.openai.com/api-keys",
    router: "https://api.openai.com/v1",
    model: "gpt-5.5",
    keyPrefixes: ["sk-proj-", "sk-svcacct-"],
    accessNote: "Billing may be required",
  },
  {
    name: "Anthropic",
    keyUrl: "https://console.anthropic.com/settings/keys",
    router: "https://api.anthropic.com/v1",
    model: "claude-sonnet-4-6",
    keyPrefixes: ["sk-ant-"],
    accessNote: "Billing may be required",
  },
];

/** The company whose keys begin like this one, or undefined. One of Otari's EU begins like those of Otari, too, so the longest beginning counts. */
export function companyOf(key) {
  const beginning = ({ keyPrefixes }) =>
    Math.max(0, ...keyPrefixes.filter((start) => key.startsWith(start)).map(({ length }) => length));
  return COMPANIES.filter(beginning).sort((one, other) => beginning(other) - beginning(one))[0];
}
