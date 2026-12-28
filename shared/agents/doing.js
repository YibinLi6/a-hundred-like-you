// What the agents are doing, for a page that shows it: the runtime tells of everything, and the visitor cares for two kinds.

const PAGE_ACTION = "website_";

/** What one event of the runtime means for the visitor: an agent begins or ends, or an action of the page does. Else null. */
export function stepOf({ phase, kind, id, status, ...span }) {
  if (phase !== "start" && phase !== "end") return null;
  const state = phase === "start" ? "working" : status === "error" ? "failed" : "done";
  const step = { id, kind, site: span.origin, state, ms: span.durationMs };
  if (kind === "agent") return { ...step, agent: span.agent, network: span.network };
  if (kind === "tool" && String(span.tool).startsWith(PAGE_ACTION))
    return { ...step, kind: "action", action: span.tool.slice(PAGE_ACTION.length) };
  return null;
}
