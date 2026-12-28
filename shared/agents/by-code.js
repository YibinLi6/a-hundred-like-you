// What becomes of a message when no AI is on, or when it has failed: our own desks answer by code, over their bridges.
// Code words the requests, too. Whatever the AI had brought before it failed still counts.

import { whenReady } from "./checks.js";
import { inBrief, inTheirOrder } from "./turn.js";

/** The sites that the visitor has agreed to in this turn, that can answer by code and have not been asked that way: [{ host, request }]. */
export function stillToAsk(turn, sites) {
  const agreed = turn.agreed ?? turn.sent.map(({ to, what }) => ({ host: to, request: what }));
  return agreed.filter(
    ({ host, request }) => !turn.answered.has(request) && !turn.tried.has(request) && sites.bridgeOf(sites.at(host)),
  );
}

/**
 * Asks these sites, all at once, and sums up what the visitor has been brought in this turn: { text, isSeen, leads },
 * or null when there is nothing. What the visitor has agreed to goes out without another question.
 *
 * :param requests: [{ host, request }]
 * :param failure: why it is not the AI
 * :param sites: an OtherSites
 */
export async function askByCode(requests, { failure, turn, sites }) {
  const isFault = failure.code !== "no-ai",
    isOpen = ({ request }) => requests.some((one) => one.request === request);
  turn.told = turn.told.filter((report) => !isOpen(report)); // that they did not answer is no longer true
  const allowed = [];
  for (const one of requests) {
    if (await mayGo(one, turn, sites)) allowed.push(one);
    turn.abort.signal.throwIfAborted();
  }
  const byCode = isFault ? "instead" : "alone";
  await Promise.all(allowed.map(({ host, request }) => sites.ask(sites.at(host), request, turn, byCode)));
  await whenReady();
  turn.abort.signal.throwIfAborted();
  inTheirOrder(turn);
  const report = inBrief(turn);
  return report.text && !(isFault && allowed.length && !turn.answered.size) ? report : null;
}

// What has gone out for the AI goes to the same site again. Anything else is ours, and the visitor reads it first.
async function mayGo({ host, request }, turn, sites) {
  if (turn.sent.some(({ to, what }) => to === host && what === request)) return true;
  turn.ours.add(request);
  return (await sites.allows({ kind: "network", peerOrigin: host, requestText: request })) === "allow";
}
