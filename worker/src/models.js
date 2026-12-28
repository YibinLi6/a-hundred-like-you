// What differs from one Workers AI model to the next.

const NO_THINKING = { chat_template_kwargs: { enable_thinking: false } };

// Hidden reasoning is paid for out of the daily allowance and never shown, so it is
// switched off or turned down.
//
// price: the neurons for a million tokens, in and out, from Cloudflare's list of December 2026:
// https://developers.cloudflare.com/workers-ai/platform/pricing/
const DOLLARS = 0.011 / 1_000; // for one neuron, from the same list
const SETTINGS = {
  "@cf/google/gemma-4-26b-a4b-it": { extra: NO_THINKING, stream: true, price: { in: 9_091, out: 27_273 } },
  "@cf/zai-org/glm-4.7-flash": { extra: NO_THINKING, stream: true, price: { in: 5_500, out: 36_400 } },
  // Cloudflare's pages do not say what this one streams, so we ask for the whole
  // answer and send it on as one piece.
  "@cf/openai/gpt-oss-20b": { extra: { reasoning_effort: "low" }, stream: false, price: { in: 18_182, out: 27_273 } },
};

// A model that nobody has given a price here counts like the dearest on Cloudflare's list. That
// uses up the day too soon, but it never costs more than we think.
const UNKNOWN = { extra: {}, stream: false, price: { in: 130_000, out: 400_000 } };

export const settingsFor = (model) => SETTINGS[model] || UNKNOWN;

export function neurons(model, tokensIn, tokensOut) {
  const { price } = settingsFor(model);
  return (tokensIn * price.in + tokensOut * price.out) / 1_000_000;
}

/**
 * The tokens of a call, and next to them what it costs in US dollars. Some companies say it in the same
 * place, so our page can add it up and needs no prices of its own. A model without a price has none.
 */
export function withCost(model, usage) {
  if (!usage || !SETTINGS[model]) return usage;
  return {
    ...usage,
    cost: Number((neurons(model, usage.prompt_tokens, usage.completion_tokens) * DOLLARS).toPrecision(6)),
  };
}
