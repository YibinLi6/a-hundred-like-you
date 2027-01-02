// What the assistants of other websites may do here: look up how it went, and nothing else.

import { countAction } from "../site-actions.js";

export async function registerActions({ register }) {
  register({ ...(await countAction()), availability: "bridge", callerOrigins: ["*"] });
}
