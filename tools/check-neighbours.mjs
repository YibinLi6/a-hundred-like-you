// Whether a visitor of ours can ask the websites of other teams today, in one line for each:
//
//   node tools/check-neighbours.mjs                          as somebody on our main page online
//   node tools/check-neighbours.mjs http://localhost:8100    as somebody on another page
//
// It reads their public files with the challenge's own check, and asks no AI. They are not ours, so nothing we
// build waits for them, and this ends without an error whatever it finds.

import { PartnerCheck } from "../vendor/skills/agentify-website/scripts/check_partner.mjs";
import { inRoot, isStarted, readJson } from "./files.mjs";
import { originsOf } from "./origins.mjs";

const PATIENCE = 10_000; // ms, for one file

/**
 * :param neighbours: the entries of sites/main/neighbours.json
 * :param origin: whose page the visitor is on
 * :param fetch: how to get a file
 * :return: a line for each of them
 */
export function checkNeighbours(neighbours, { origin, fetch = globalThis.fetch }) {
  const get = (address, options) => fetch(address, { ...options, signal: AbortSignal.timeout(PATIENCE) });
  return Promise.all(neighbours.map(async ({ name, url, tried }) => {
    const check = new PartnerCheck({ url, origin }, get, () => {}); // what it prints is for whoever wants to link to them
    await check.run().catch((error) => check.errors.push(error.message));
    const [problem] = check.errors;
    return problem ? `${name} can't be asked today. ${problem}` : `${name} can be asked today. Its question last had an answer on ${tried}.`;
  }));
}

if (isStarted(import.meta)) {
  const { neighbours } = await readJson(inRoot("sites", "main", "neighbours.json"));
  const [origin = originsOf("prod").main] = process.argv.slice(2);
  for (const line of await checkNeighbours(neighbours, { origin })) console.log(line);
}
