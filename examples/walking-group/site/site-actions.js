// What the assistant may do on this page. agent-manifest.json names this file, and
// "actions.agentTools" there lists the actions that agents may call, as website_<name>.

import { WalksPage } from "./script.js";

export function registerActions(actions) {
  actions.register({
    name: "list_walks",
    description: "Lists this group's walks with day, length, hills and places to rest, and where they start.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: () => WalksPage.read(),
  });
}
