// Stands in for Sow Clock, with the list that the real one gave on 24 December 2026, or with any other reply.

import { readFileSync } from "node:fs";
import { neighbour } from "./neighbour.mjs";

export const PAGE = "https://wbavon.github.io/sow-clock/";
export const RECORDED = JSON.parse(
  readFileSync(new URL("../fixtures/sow-clock-catalogue.json", import.meta.url), "utf8"),
);

/** :param reply: what its bridge gives back for the list, or the code of a function that does: "() => null" */
export const sowClockWith = (reply = RECORDED) =>
  neighbour({
    url: `${PAGE}sow_clock`,
    change: () => ({
      "bridge/bridge-actions.js": `const SAID = ${typeof reply === "string" ? reply : `() => (${JSON.stringify(reply)})`};
export const registerActions = ({ register }) => register({ name: "get_crop_catalog", description: "Its plants", effect: "read", availability: "bridge", callerOrigins: ["*"], inputSchema: { type: "object", properties: {} }, execute: async () => SAID() });`,
    }),
  });
