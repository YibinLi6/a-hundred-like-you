// Settings from wrangler.jsonc, and the limits on what one request may ask for.

export const LIMITS = {
  bodyBytes: 64 * 1024,
  messages: 60,
  tools: 12,
  outputTokens: 1200,
  temperature: 1,
  defaultTemperature: 0.3,
  // The page gives a whole turn 90 seconds, so one model call must give up well before.
  modelMs: 45_000,
};

const list = (value) => String(value || "").split(",").map((item) => item.trim()).filter(Boolean);

export function readConfig(env) {
  return {
    origins: list(env.ALLOWED_ORIGINS),
    models: list(env.MODELS),
    marker: String(env.MARKER || "").trim(),
    modelMs: Number(env.MODEL_TIMEOUT_MS) || LIMITS.modelMs,
  };
}
