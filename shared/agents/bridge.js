// Asks another website something, over the bridge that it has for the agents of any site. No AI has a part in
// it: code words the question, and code answers it.

import { anySignal } from "./any-signal.js";

const BRIDGE = "bridge/action-bridge.html";
const PATIENCE = 40_000; // ms. All desks together can take a while

/** What the bridges of our two desks with cards call their search: it finds the cards for { about: request }. */
export const SEARCH = { evidence: "find_evidence", recovery: "first_weeks" };

/** Where the bridge of the site at `address` is. */
export const bridgeAt = (address) => new URL(BRIDGE, address).href;

/**
 * Opens the bridge of the site at `address`, to ask it one thing after the other: { ask(action, args), close() }.
 * When the signal aborts, the bridge is gone, and whoever waits for an answer gets none.
 *
 * :param label: the name of the site, for the runtime
 */
export async function openBridge({ address, label, signal }) {
  const { ActionBridgeClient } = await import("../runtime/action-transport.js"); // most visits don't need it
  const client = new ActionBridgeClient(bridgeAt(address), label);
  function close() {
    signal.removeEventListener("abort", close);
    client.dispose();
  }
  signal.addEventListener("abort", close, { once: true });
  try {
    signal.throwIfAborted();
    await client.connect();
  } catch (error) {
    close();
    throw error;
  }
  return {
    close,
    ask: (action, args) =>
      client.request("execute", { name: action, args, requestId: crypto.randomUUID(), slyData: {} }),
  };
}

/**
 * Runs one action of the site at `address` and returns what it says. It throws when no answer comes,
 * or when the signal stops it.
 */
export async function askBridge({ address, label, action, args, signal }) {
  let bridge = null;
  try {
    bridge = await openBridge({ address, label, signal: anySignal([signal, AbortSignal.timeout(PATIENCE)]) });
    return await bridge.ask(action, args);
  } catch (error) {
    signal.throwIfAborted(); // the visitor stopped it
    throw error;
  } finally {
    bridge?.close();
  }
}
