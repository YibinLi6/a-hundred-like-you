// Puts the parts together that work on a message. Each gets what it needs from the others and from the page, and nothing
// else. What each of them does stands in agents.js, and in its own first lines.

import { AiRequests } from "./ai-requests.js";
import { stepOf } from "./doing.js";
import { plainFailure } from "./errors.js";
import { FreeShare } from "./free-share.js";
import { HelpNow } from "./help-now.js";
import { AFTER_THE_GUIDE } from "./listener.js";
import { Log } from "./log.js";
import { ModelCalls } from "./model-calls.js";
import { Network } from "./network.js";
import { isSomebodyElses, OtherSites } from "./other-sites.js";
import { patienceWith } from "./patience.js";
import { hostOf } from "./site-options.js";
import { isStopped } from "./turn.js";
import { Wording } from "./wording.js";

/**
 * Returns { log, share, network, sites, wording, requests, help, plainFailure }.
 *
 * :param options: what the site brings: see site-options.js
 * :param page: what only Agents can tell, each as it is at that moment:
 *     keys            the AI settings: see setup.js
 *     said            what was said: see transcript.js
 *     turn()          the message under way, or null: see turn.js
 *     mode()          "own", "free" or "none"
 *     language()      { code, name } of the visitor's language, or null
 *     typedIn()       the same, but only what they have typed counts
 *     finished(said)  the last look at the guide's words
 *     askVisitor(question)     "allow", "decline" or "another"
 *     aside(question)          one call to the AI beside the conversation: see aside.js
 *     emit(name, detail)
 *     hasAnswered(isIt)        whether the AI has given an answer, or failed
 */
export function connect(options, page) {
  const { keys, turn, mode, emit } = page;
  const log = new Log((entry) => {
    emit("sent", entry);
    turn()?.listening?.begin(entry.kind === "model" ? AFTER_THE_GUIDE : 0); // the first of it is the sign for the listener to ask, too
  });
  const share = new FreeShare(() => emit("change", { mode: mode() }));
  // What went wrong, for the visitor. It depends on whose AI it was.
  const failureOf = (error) => plainFailure(error, { local: keys.current?.local, free: mode() === "free" });
  // A question for the visitor, but not before the listener has had its moment, either. Whom to call comes first.
  const askThem = async (question) => {
    const now = turn();
    await now?.listening?.wait();
    return isStopped(now) ? "decline" : page.askVisitor({ ...question, signal: now?.abort.signal });
  };

  const sites = new OtherSites(options, log, {
    turn,
    mayAsk: (host) => (network.manifest?.allowed_peers || []).some((origin) => hostOf(origin) === host),
    askThem,
    emit,
  });
  const wording = new Wording(options, {
    turn,
    language: page.language,
    typedIn: page.typedIn,
    finished: page.finished,
    log,
  });
  const requests = new AiRequests({
    log,
    keys,
    share,
    isPartner: (host) => isSomebodyElses(sites.at(host)),
    failureOf,
    tell: {
      answered: () => emit("answered", {}),
      hasAnswered: page.hasAnswered,
      relay: (state, message) => emit("relay", { state, message, mode: mode() }),
    },
  });
  const calls = new ModelCalls({ options, requests, wording, turn });
  const network = new Network(
    { ...options, keys, pageFor: (setup) => pageFor(setup, { options, sites, calls, turn, askThem }) },
    {
      opened: () => emit("change", { mode: mode() }),
      failed: ({ code, message }) => emit("error", { code, message }),
      wrote: (text) => wording.goOn(text),
      trace: (event) => {
        if (event.kind === "model_call" && event.phase === "end")
          requests.noteRoute(event.parent, event.routeKind || "");
        if (event.phase === "start" && isStopped(turn())) return; // it won't get far, and what the page has said meanwhile stays
        const step = stepOf(event);
        if (step) emit("step", step);
      },
    },
  );
  const help = new HelpNow({ ...page, network });
  // The same for the end of a message. Then the page has to know when our own AI is out of reach.
  const plain = (error) => {
    const failure = failureOf(error);
    if (failure.code === "relay-unreachable")
      emit("relay", { state: "unreachable", message: failure.message, mode: mode() });
    return failure;
  };
  return { log, share, network, sites, wording, requests, help, plainFailure: plain };
}

// What the engine needs from us, with the AI that is set up: see engine.js.
function pageFor(setup, { options, sites, calls, turn, askThem }) {
  const { message, theirs, ours } = patienceWith(setup);
  return {
    timeLimit: message,
    patienceWith: (url) => {
      const site = sites.at(hostOf(url), url);
      return isSomebodyElses(site) ? theirs : sites.bridgeOf(site) ? ours : null;
    },
    stopped: () => turn()?.byVisitor.signal ?? AbortSignal.abort(), // without a turn nobody waits
    call: (llm, call, place) => calls.take(llm, call, place),
    askPartner: (info) => (turn()?.isOver ? "decline" : sites.allows(info)),
    partnerReply: (reply) => sites.replied(reply),
    slots: options.slots,
    linkFor: (slot, ask) => sites.linkFor(slot, ask),
    confirm: async (items) => {
      const request = items.map((item) => item.description).join(" ");
      return (await askThem({ kind: "action", site: null, request })) !== "decline";
    },
  };
}
