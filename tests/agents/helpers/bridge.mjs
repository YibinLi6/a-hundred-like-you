// The bridge of the evidence or the recovery desk as another website's agent meets it, without a browser.
// Both keep their cards at the same place, so a test file opens one of them.

import { registerHooks } from "node:module";
import { load, read } from "./source.mjs";

const HOME = "https://garden.test",
  MAIN = "https://main.test";
const WRITTEN = `data:text/javascript,export const MAIN_PAGE = "${MAIN}", HAS_FREE_AI = true;`; // the build writes this file

registerHooks({
  resolve: (specifier, context, next) =>
    specifier === "./main-page.js" ? { url: WRITTEN, format: "module", shortCircuit: true } : next(specifier, context),
});

/**
 * Resolves to { cards, home, ask(about, { joint, back, from }), plan(about, { from }) }, where home is the address of
 * the desk's page in its links, back what its own agent wants to know, and plan asks what to do in the months around
 * the operation. Here the page is in a folder, and the way to it can be long. So the links get a web address instead,
 * and a reply is as long on every computer.
 */
export async function openBridge(desk) {
  const file = JSON.parse(read(`sites/${desk}/cards.json`));
  globalThis.fetch = async (url) => {
    const [own] = /(?:cards|plan)\.json$/.exec(String(url)) ?? [];
    return new Response(read(own ? `sites/${desk}/${own}` : "shared/catalogue/catalogue.json"));
  };
  const actions = [],
    { registerActions } = await load(`sites/${desk}/bridge/bridge-actions.js`);
  registerActions({ register: (action) => actions.push(action) });
  const [{ execute }, months] = actions,
    folder = new URL(`../../../sites/${desk}/`, import.meta.url).href,
    home = `https://${desk}.like-you.test/`;
  const atHome = (reply) => JSON.parse(JSON.stringify(reply).replaceAll(folder, home));
  return {
    cards: Array.isArray(file) ? file : file.cards,
    home,
    ask: async (about, { joint, back, from = HOME } = {}) =>
      atHome(await execute({ about, joint, ask_back: back }, { callerOrigin: from })),
    plan: async (about, { from = HOME } = {}) => atHome(await months.execute({ about }, { callerOrigin: from })),
    main: MAIN,
  };
}
