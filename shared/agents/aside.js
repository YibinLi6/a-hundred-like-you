// One call to the AI beside the conversation, such as for the question whether the visitor has said something already.

import { plainText } from "../guard/plain-text.js";
import { isStopped } from "./turn.js";

/**
 * It holds up nothing. Returns the AI's words, or null when it takes longer than `within` milliseconds, or when it fails.
 * When the visitor stops their message, it is over, too, and throws.
 *
 * :param agent: who asks, as in the log
 * :param task: what the AI is to do. Our relay takes it only with the name of our page. Left out for an agent that has
 *   instructions of its own in the network
 * :param signal: what ends it, when that is not the end of the message
 * :param through: (llm) => the client to ask with, for one that needs another than the runtime's
 * :param job: null when the story of the visit tells what came of it
 * :param network: see network.js
 * :param model: the one that the visitor has chosen, if they have
 * :param turn: the message under way, or null
 */
export async function askAside(
  { agent, task, words, within, signal, through, job = "aside" },
  { network: site, model, turn },
) {
  const end = signal ?? turn?.abort.signal;
  try {
    const { top, trace } = await site.opened(),
      { network, base, llm } = top;
    const span = trace.start("aside", { agent });
    const messages = [
      { role: "system", content: task ?? network.getAgentSpec(agent).instructions.trim() },
      { role: "user", content: words },
    ];
    const reply = await llm.chat({
      model: model || network.config.llm_config.model_name,
      messages,
      parentSpan: span,
      signal: end,
      through,
      aside: { agent, network: network.name, origin: base, job, within: AbortSignal.timeout(within) },
    });
    trace.end(span);
    return reply && plainText(reply.content).trim();
  } catch (error) {
    if (isStopped(turn)) throw error;
    return null; // whoever asks can go on without it
  }
}
