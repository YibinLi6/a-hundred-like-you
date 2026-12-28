// The bridge of our main site as another website's agent meets it, without a browser.

import { load } from "../../agents/helpers/source.mjs";
import { World } from "../../count/world.mjs";

export { NEEDS_DATA } from "../../needs.mjs";

const HERE = new URL("../../../sites/main/", import.meta.url).href; // the bridge takes the address it was loaded from for that of the site
const SITE = "http://main.test/";

/**
 * Resolves to { ask(request, { from, without }), close() }. Without "tables" nothing of ours can be fetched.
 *
 * :param site: the address of our main page in the answers
 */
export async function openMain({ site = SITE } = {}) {
  const world = await World.open(),
    real = globalThis.fetch,
    actions = [];
  let isDown = false;
  globalThis.fetch = (address, options) =>
    isDown
      ? Promise.reject(new TypeError("Failed to fetch"))
      : world.fetch(String(address).replace(HERE, SITE), options);
  const { registerActions } = await load("sites/main/bridge/bridge-actions.js");
  registerActions({ register: (action) => actions.push(action) });
  return {
    async ask(request, { from = "https://garden.test", without } = {}) {
      isDown = without === "tables";
      const answer = await actions[0].execute({ request }, { callerOrigin: from });
      isDown = false;
      return JSON.parse(JSON.stringify(answer).replaceAll(HERE, site));
    },
    close() {
      globalThis.fetch = real;
    },
  };
}
