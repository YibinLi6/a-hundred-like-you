// What a visit has taken from an AI, counted from the log of the agents (Agents.log). The log has the size
// of each request, and with each answer what the company behind the model said about it: the tokens, and
// sometimes the price. Our own relay always says the price (worker/src/models.js), so none stands here.

const CHARACTERS = 4; // for a token, about. An answer that the page has cut off comes without a count

/**
 * What the answers in a log, or in a part of it, have taken: { answers, sent, received, tokensIn, tokensOut,
 * measured, dollars }. sent and received count characters. The tokens are partly estimates unless measured
 * is true. dollars is null when no answer came with a price. When only some did, the others count at theirs.
 */
export function spentIn(log) {
  const sum = { answers: 0, sent: 0, received: 0, tokensIn: 0, tokensOut: 0, measured: true, dollars: null };
  let priced = 0; // tokens
  for (const { kind, size, reply, usage } of log) {
    if (kind !== "model" || !reply) continue;
    const received = [reply.text, ...reply.calls.flatMap((call) => [call.name, call.arguments])].join("").length;
    const {
      prompt_tokens: tokensIn = Math.ceil(size / CHARACTERS),
      completion_tokens: tokensOut = Math.ceil(received / CHARACTERS),
      cost,
    } = usage ?? {};
    sum.answers += 1;
    sum.sent += size;
    sum.received += received;
    sum.tokensIn += tokensIn;
    sum.tokensOut += tokensOut;
    sum.measured &&= Boolean(usage);
    if (!Number.isFinite(cost)) continue;
    sum.dollars += cost;
    priced += tokensIn + tokensOut;
  }
  if (priced) sum.dollars *= (sum.tokensIn + sum.tokensOut) / priced;
  return sum;
}
