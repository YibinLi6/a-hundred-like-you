// What differs from one Workers AI model to the next.

const NO_THINKING = { chat_template_kwargs: { enable_thinking: false } };

// Hidden reasoning is paid for out of the daily allowance and never shown, so it is
// switched off or turned down.
const SETTINGS = {
  "@cf/google/gemma-4-26b-a4b-it": { extra: NO_THINKING, stream: true },
  "@cf/zai-org/glm-4.7-flash": { extra: NO_THINKING, stream: true },
  // Cloudflare's pages do not say what this one streams, so we ask for the whole
  // answer and send it on as one piece.
  "@cf/openai/gpt-oss-20b": { extra: { reasoning_effort: "low" }, stream: false },
};

export const settingsFor = (model) => SETTINGS[model] || { extra: {}, stream: false };
