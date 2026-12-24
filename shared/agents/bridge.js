// Asks another website of ours something, over the bridge that it has for the agents of any site. No AI
// has a part in it: code words the question, and code answers it.

import { anySignal } from "./any-signal.js";

const BRIDGE = "bridge/action-bridge.html";
const PATIENCE = 40_000; // ms. All desks together can take a while

/** What the bridges of our two desks with cards call their search: it finds the cards for { about: request }. */
export const SEARCH = { evidence: "find_evidence", recovery: "first_weeks" };

/**
 * Runs one action of the site at `address` and returns what it says. It throws when no answer comes,
 * or when the signal stops it.
 *
 * :param label: the name of the site, for the runtime
 */
export async function askBridge({ address, label, action, args, signal }) {
  const { ActionBridgeClient } = await import("../runtime/action-transport.js"); // most visits don't need it
  const client = new ActionBridgeClient(new URL(BRIDGE, address).href, label);
  const enough = anySignal([signal, AbortSignal.timeout(PATIENCE)]), stop = () => client.dispose();
  enough.addEventListener("abort", stop, { once: true });
  try {
    enough.throwIfAborted();
    await client.connect();
    return await client.request("execute", { name: action, args, requestId: crypto.randomUUID(), slyData: {} });
  } catch (error) {
    signal.throwIfAborted(); // the visitor stopped it
    throw error;
  } finally {
    enough.removeEventListener("abort", stop);
    client.dispose();
  }
}
