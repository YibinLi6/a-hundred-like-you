// One call to another site, the way every agentic site makes it: a hidden page of theirs in a frame,
// which gets a message and sends one back. The code for it is the official one, unchanged. We only
// listen in, so that the visitor can read both messages word for word.

import { ActionBridgeClient } from "../../../runtime/action-transport.js";

/**
 * :param bridge: the address of the other site's bridge page, a URL
 * :param name: the action to call there, with its `args`
 * :param sent, received: called with the two messages, exactly as they go out and come in
 * :return: what the action gave back
 */
export async function call({ bridge, name, args, sent, received }) {
  const client = new ActionBridgeClient(bridge.href);
  try {
    await client.connect();
    const { port } = client,
      send = port.postMessage.bind(port),
      hear = port.onmessage;
    port.postMessage = (message) => {
      sent(message);
      send(message);
    };
    port.onmessage = (event) => {
      received(event.data);
      hear(event);
    };
    return await client.request("execute", { name, args, requestId: crypto.randomUUID(), slyData: {} });
  } finally {
    client.dispose();
  }
}
