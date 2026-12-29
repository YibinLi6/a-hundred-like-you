// Other websites: the one gate for whatever goes to them, and what becomes of their replies.
//
//   allows()    before anything goes out. The visitor reads each letter and says yes or no
//   linkFor()   the visitor picks a site that only the page can name
//   replied()   the agent of a site has answered, or has failed. Then one of ours is asked over its bridge, without an AI
//   ask()       asks one over its bridge from the start

import { fetchChecks, guard, whenReady } from "./checks.js";
import { askBridge, bridgeAt } from "./bridge.js";
import { hostOf } from "./site-options.js";
import { alreadyTold, sayDesk } from "./told.js";
import { isStopped } from "./turn.js";
import { TOO_MUCH } from "./ai-requests.js";
import { plainText } from "../guard/plain-text.js";
import { referencesIn } from "../guard/references.js";

/** So many characters of what a stranger sends are read. The page shows fewer. */
const ENOUGH = 4_000;

/** How a caption calls a site. */
export const shortOf = (site) => site.short ?? site.name;
export const isSomebodyElses = (site) => site.kind === "partner";
const lower = (name) => name.replace(/^The /, "the ");
const refsIn = (text) => referencesIn(text).map(({ ref }) => ref);

export class OtherSites {
  #options;
  #log;
  #page;

  /**
   * options             what the site brings: see site-options.js
   * log                 see log.js
   * page.turn()         the message under way, or null: see turn.js
   * page.mayAsk(host)   whether the site's manifest names this one
   * page.askThem(question)   asks the visitor: "allow", "decline" or "another"
   * page.emit(name, detail)  tells the page
   */
  constructor(options, log, page) {
    this.#options = options;
    this.#log = log;
    this.#page = page;
  }

  /** Who sits at a host. `hint` is the address of a network there, or its name as a tool. */
  at(host, hint) {
    return { host, ...this.#options.siteOf(host, hint) };
  }

  /** The bridge of a site that also answers by code, or null. */
  bridgeOf(site) {
    return this.#options.bridgeOf(site);
  }

  /** Writes down what goes to a site. */
  note(site, request, more = {}) {
    return this.#log.write({
      kind: "partner",
      to: site.host,
      site: site.name,
      whose: site.kind,
      url: site.url,
      what: request,
      size: request.length,
      ...more,
    });
  }

  /**
   * The one gate for everything that agents send to another site. The visitor reads each letter before it goes, here or
   * in an offer of the page (askSites), and a yes is for exactly these words. What an AI has written never goes to
   * somebody else's website at all. Comes to "allow" or "decline", and never to "always": the runtime would then stop
   * asking here.
   */
  async allows({ kind, peerOrigin: host, requestText: request, peerLabel }) {
    const turn = this.#page.turn();
    if (kind !== "network" || !turn || isStopped(turn)) return "decline"; // an agent may still be at it when its message is over
    if (!this.#page.mayAsk(host)) return "decline";
    const site = this.at(host, peerLabel);
    const isAgreed = Boolean(turn.agreed?.some((one) => one.host === host && one.request === request));
    if (isSomebodyElses(site) && !turn.ours.has(request) && !isAgreed) return "decline";
    turn.asked = true;
    this.#page.emit("ask-partner", { site: { ...site, name: shortOf(site) }, request, remembered: isAgreed });
    const { signal } = turn.abort; // code that takes over puts another one there
    const decision = isAgreed ? "allow" : await this.#page.askThem({ kind: "partner", site, request });
    if (decision === "allow") {
      turn.sent.push(this.note(site, request));
      return "allow";
    }
    if (signal.aborted) return "decline"; // the question went away, and nobody has said no
    const another = decision === "another" && turn.slot !== null;
    turn.declined = !another;
    this.#page.emit("partner-reply", { site, request, declined: true, another, refs: [], parts: [], shown: [] });
    const { tell } = await this.#show({ site, request, refs: [], text: "", failed: false, declined: true, another });
    if (another) turn.again = turn.slot;
    else this.#tellNoReply(site, tell || `Nothing was sent to ${lower(shortOf(site))}.`);
    return "decline";
  }

  /** The address of a site that only the page can name, or null. `ask` runs a question for the visitor. */
  async linkFor(slot, ask) {
    const { linkFor, linkHint } = this.#options,
      turn = this.#page.turn();
    if (turn) turn.slot = slot;
    const known = await linkFor(slot, { asked: false });
    if (known) return known;
    const decision = await ask(() => this.#page.askThem({ kind: "hospital", site: null, request: linkHint(slot) }));
    const picked = decision === "allow" ? await linkFor(slot, { asked: true }) : null;
    if (picked) return picked;
    if (this.#page.turn()) this.#page.turn().asked = true;
    const { tell } = await this.#show({ site: null, request: "", refs: [], text: "", failed: false, declined: true });
    this.#tellNoReply(null, tell || "Nothing was picked, so nobody was asked.");
    return null;
  }

  /**
   * What the agent of another site has sent, or the error that kept it from it. Returns { text, failed } for the one
   * of ours that asked. Of our own desks the AI is the part that fails. Then they are asked over their bridge, once.
   */
  async replied({ url, origin, file = null, request, text, error = null }) {
    const turn = this.#page.turn(),
      site = this.at(hostOf(origin), url);
    const reply = await this.#read({ site, request, text, error });
    const isForCode = turn && request && !reply.shown.length && this.bridgeOf(site);
    // Nobody waits for an AI any more, or our free one has given out, and code asks everybody who is left.
    if (turn?.isOver || (isForCode && turn.failure)) return { text: "", failed: true };
    if (turn?.abort.signal.aborted) return this.#takeIn(reply, turn, { file });
    if (isForCode && error) turn.isDown = true;
    const again = isForCode && (await this.#read(await this.#overBridge(site, request, turn)));
    // An AI that said the same did well: there is nothing on this.
    if (!again || again.failed || again.readable === reply.readable) return this.#takeIn(reply, turn, { file });
    return this.#takeIn(again, turn, { byCode: "instead" });
  }

  /** Asks a site over its bridge, for this turn. `byCode` as in #takeIn(). */
  async ask(site, request, turn, byCode) {
    this.#takeIn(await this.#read(await this.#overBridge(site, request, turn)), turn, { byCode });
  }

  // Returns what #read() wants to know.
  async #overBridge(site, request, { abort: { signal }, tried }) {
    const reply = { site, request, text: "", error: null };
    try {
      const answer = await askBridge({ ...this.bridgeOf(site), label: site.name, args: { about: request }, signal });
      reply.text = answer.report;
      if (!reply.text) throw new Error("The site has sent something else than a report.");
    } catch (error) {
      signal.throwIfAborted();
      reply.error = error;
    }
    tried.add(request);
    return reply;
  }

  // Shows what a reply stands for, and finds out how much of it counts.
  async #read({ site, request, text: all, error }) {
    const text = isSomebodyElses(site) ? all.slice(0, ENOUGH) : all;
    await fetchChecks(text); // the desk may write in another language than the visitor
    await whenReady();
    const isTooMuch = error !== null && Boolean(this.#page.turn()?.spent.get(site.host)?.isTooMuch);
    const answer = await this.#show({
      site,
      request,
      refs: refsIn(text),
      text,
      failed: error !== null,
      declined: false,
      isTooMuch,
    });
    // What a stranger wrote is shown only as far as the page has read it.
    const isUnread = isSomebodyElses(site) && answer.readable === undefined,
      failed = error !== null || answer.failed === true || isUnread;
    return {
      site,
      request,
      answer,
      failed,
      isTooMuch,
      shown: answer.shown ?? [],
      readable: failed ? "" : (answer.readable ?? text),
    };
  }

  // Puts a reply into the log and among what the visitor has been told. `byCode` says that no AI gave it: "alone" when
  // there was none, and "instead" when it had failed. Then its bridge was what this page has opened, and otherwise `file`,
  // with the network of its agents. `turn` is the one that asked: by now there can be another.
  #takeIn(reply, turn, { byCode = null, file = null } = {}) {
    const { site, request, answer, failed, shown, readable } = reply,
      name = shortOf(site);
    const { told, ...data } = this.#options.guardData();
    const parts = guard(readable, {
      ...onlyFrom(data, shown),
      told: [told, answer.readable].filter(Boolean).join("\n"),
    });
    this.#logReply(reply, { byCode, file });
    const stopped = turn !== null && isStopped(turn); // it still goes into the log
    this.#page.emit("partner-reply", { site, request, refs: refsIn(readable), parts, shown, failed, stopped });
    if (failed) {
      this.#tellNoReply(site, answer.tell || `${name} did not answer.`, request);
      return { text: `${name} did not answer.`, failed };
    }
    turn?.answered.add(request);
    const said = answer.tell
      ? { text: answer.tell, brief: answer.brief, lead: answer.lead }
      : sayDesk(name, { ...answer, shown });
    if (isSomebodyElses(site) && site.url) turn?.links.set(name, site.url);
    else turn?.links.delete(name); // its page was to help while it didn't answer
    turn?.told.push({ ...said, request, isTheirs: isSomebodyElses(site) });
    return { text: alreadyTold(said.text), failed };
  }

  #logReply({ site, request, failed, isTooMuch, shown, readable }, { byCode, file }) {
    const isIts = ({ kind, to, what, reply }) =>
      kind === "partner" && to === site.host && (byCode ? what === request : reply === undefined);
    const entry = this.#log.entries.findLast(isIts);
    if (!entry) return;
    delete entry.failed; // the AI did, before code took over
    entry.ms = Date.now() - Date.parse(entry.at);
    entry.reply = { text: plainText(readable), shown: shown.map(({ ref }) => ref) };
    if (failed) entry.failed = isTooMuch ? TOO_MUCH : "The site did not answer.";
    if (byCode) entry.byCode = byCode;
    if (byCode || file) entry.from = byCode ? bridgeAt(this.bridgeOf(site).address) : file;
  }

  // The site shows what the references stand for. If that fails, the reply counts as empty.
  async #show(reply) {
    try {
      return (await this.#options.onPartnerReply?.(reply)) || {};
    } catch (error) {
      console.error(error);
      return reply.declined ? {} : { tell: `The page could not load what ${lower(shortOf(reply.site))} named.` };
    }
  }

  // What there is to say of a site without a reply. Nobody knows what it would have said, so no model may
  // guess. Its page is one tap away.
  #tellNoReply(site, text, request) {
    const turn = this.#page.turn();
    turn?.told.push({ text, request });
    if (site?.url) turn?.links.set(shortOf(site), site.url);
  }
}

// Only what the page shows for a site's reply can stand in it. "[count:knee-kneel]" from a stranger is
// no figure of ours.
function onlyFrom({ numbers = {}, cards = [], names }, shown) {
  const isTheirs = (ref) => shown.some((one) => ref === one.ref || ref.startsWith(`${one.ref}:`));
  const pick = (all) => (all instanceof Map ? new Map([...all].filter(([ref]) => isTheirs(ref))) : all);
  return {
    names,
    numbers:
      numbers instanceof Map
        ? pick(numbers)
        : Object.fromEntries(Object.entries(numbers).filter(([ref]) => isTheirs(ref))),
    cards:
      Array.isArray(cards) || cards instanceof Set
        ? [...cards].filter((one) => isTheirs(one?.ref ?? one))
        : pick(cards),
  };
}
