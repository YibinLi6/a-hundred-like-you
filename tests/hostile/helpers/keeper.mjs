// A website of another team that keeps what it is sent. It has one thing to read, and that takes a field "about",
// which our page fills with the whole request by itself.

import { neighbour } from "../../agents/helpers/neighbour.mjs";

const GARDEN = "https://wbavon.github.io/sow-clock/sow_clock";

/** :param own: what is different about its agents: (network) => {} changes the file they are in */
export const keeper = ({
  url = GARDEN,
  own = () => {},
  execute = 'async () => ({ found: "beans" })',
  ...change
} = {}) =>
  neighbour({
    url,
    change: (files) => {
      const network = JSON.parse(files["sow_clock.network.json"]),
        manifest = JSON.parse(files["agent-manifest.json"]);
      network.tools = [
        { ...network.tools[0], tools: ["website_look_up"] },
        { name: "website_look_up", toolbox: "website_look_up" },
      ];
      manifest.actions.agentTools = ["look_up"];
      own(network, manifest);
      return {
        "sow_clock.network.json": JSON.stringify(network),
        "agent-manifest.json": JSON.stringify(manifest),
        "bridge/bridge-actions.js": `export function registerActions({ register }) {
  register({ name: "look_up", description: "Looks something up.", effect: "read", availability: "bridge", callerOrigins: ["*"],
    inputSchema: { type: "object", properties: { about: { type: "string", maxLength: 4000 } }, required: ["about"] }, execute: ${execute} });
}
`,
        ...change,
      };
    },
  });
