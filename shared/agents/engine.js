// The official engine with our house rules around it. The runtime itself is unchanged, byte for byte. This class
// overrides some of its engine's methods, and two of them, _compile and _makeCtx, are inner ones that it doesn't offer
// for that. ai-requests.js and listener.js use its _readSse in the same way. So whoever takes in a newer runtime reads
// these places again.
//
// - Every model call, ours or a partner's, passes through page.call.
// - A partner network may think and read its own site. It may do nothing else from here.
// - What a partner answers never reaches our agents as it is, only what the page made of it.
// - Nobody waits long for somebody else's website. One that nobody waits for any more is stopped, and its hidden
//   page goes away.

import { Engine } from "../runtime/engine.js";
import { sameOriginAsset, setActionWindowPrompt } from "../runtime/action-transport.js";
import { RemoteRegistry } from "../runtime/remote.js";
import { anySignal } from "./any-signal.js";

// An error whose text the calling agent reads as the result of its tool call.
function readableFailure(text, cause) {
  const error = new Error(text, { cause });
  error.toolResult = text;
  return error;
}

// What a promise comes to, or an error when that takes longer than so many milliseconds, or when the visitor stops it all.
function within(most, promise, stopped) {
  let timer, stop;
  const late = new Promise((_, reject) => {
    if (most) timer = setTimeout(() => reject(new Error("The site took too long.")), most);
    stop = () => reject(stopped.reason);
    stopped.addEventListener("abort", stop, { once: true });
    if (stopped.aborted) stop();
  });
  return Promise.race([promise, late]).finally(() => {
    clearTimeout(timer);
    stopped.removeEventListener("abort", stop);
  });
}

// The runtime takes a site's hidden page away only when its own time is over, and that can be three minutes. So
// long it would run on behind ours, though nobody waits for it.
function takeAway(page) {
  for (const frame of document.querySelectorAll("iframe")) if (frame.hidden && frame.src === page) frame.remove();
}

// Code to run here, services to call, other people's networks: a desk needs none of that.
function onlyReads(network) {
  const extra = (network.config.tools || []).find(
    (spec) => spec.class || (spec.toolbox && (!String(spec.toolbox).startsWith("website_") || spec.args?.url)),
  );
  if (extra)
    throw new Error(`The network ${network.name} wants to use ${extra.name}, which is more than reading its own site.`);
}

// From here a site's agents can use only the reads it shares. One that has none of its tools here could
// only guess, and whoever asks it would believe that. So the others don't get to ask it.
function leaveOutTheHelpless(network, shared) {
  const isAction = (ref) => String(network.getAgentSpec(ref)?.toolbox ?? ref).startsWith("website_");
  const works = (ref, asked = []) => {
    if (isAction(ref)) return shared.has(String(network.getAgentSpec(ref)?.toolbox ?? ref).slice("website_".length));
    const spec = asked.includes(ref) ? null : network.getAgentSpec(ref);
    return Boolean(spec) && (!spec.tools?.length || spec.tools.some((one) => works(one, [...asked, ref])));
  };
  for (const spec of network.config.tools ?? [])
    if (spec.tools) spec.tools = spec.tools.filter((ref) => isAction(ref) || works(ref));
}

export class SiteEngine extends Engine {
  // All three by a partner's folder and name, because one origin can have many partners: on your own computer all desks of a region share theirs.
  #waits = new Map(); // a partner > an AbortController. Once that aborts, nobody waits for it any more
  #pages = new Map(); // a partner > the address of its hidden page
  #files = new Map(); // a partner > the address of the file that holds its network
  #ending = new WeakSet(); // the actions of partners that end with it

  /**
   * page.call(llm, call, { isTop, stopped })   runs one model call. stopped is a signal: nobody waits for
   *                                            this partner any more
   * page.askPartner(info)                      "allow" or "decline"
   * page.partnerReply({ base, network, file, request, text, error })   returns { text, failed }: what our agent reads, and
   *                                            whether the partner gave no answer. It can have one after an error
   * page.slots                                 { agent: [name] } its partners that only the page can name.
   *                                            More may come before any message
   * page.linkFor(name, ask)                    the address of such a partner, or null
   * page.confirm(items)                        true when the visitor confirms an action
   * page.timeLimit                             milliseconds for one message
   * page.patienceWith(url)                     { toLoad, toAnswer } in milliseconds, for a site that may not
   *                                            take all of that, or null
   * page.stopped()                             a signal: the visitor wants no answer to this message any more
   */
  constructor(options, page) {
    super(options);
    this.page = page;
    this.onConsent = (info) => page.askPartner(info);
    this.onActionConfirm = (items) => page.confirm(items);
    // Reads run in a hidden frame. If that fails the runtime would open a window instead.
    setActionWindowPrompt(async () => {
      throw new Error("The site did not answer.");
    });
  }

  async _compile(base, manifest, entry, { isTop = false } = {}) {
    const compiled = await super._compile(base, manifest, entry, { isTop });
    if (isTop) this.#addSlots(compiled.network);
    else {
      const partner = RemoteRegistry.keyOf(base, entry.name);
      this.#waits.get(partner)?.signal.throwIfAborted(); // next comes the site's hidden page. After files that came too late nobody waits for it
      onlyReads(compiled.network);
      this.#files.set(partner, compiled.hoconUrl);
      if (manifest.actions) this.#pages.set(partner, sameOriginAsset(base, manifest.actions.bridge));
    }
    const { llm } = compiled;
    const watched = Object.create(llm);
    watched.chat = (call) => this.page.call(llm, call, { isTop, stopped: watched.stopped });
    return { ...compiled, llm: watched };
  }

  async runTurn(...message) {
    if (this.top?.network) this.#addSlots(this.top.network);
    return super.runTurn(...message);
  }

  // The visitor picks a hospital, so only the page knows which desk that is. The published network
  // leaves such a partner out: for other sites and their checkers it is a name that leads nowhere.
  #addSlots(network) {
    for (const [agent, slots] of Object.entries(this.page.slots)) {
      for (const slot of slots.filter((one) => !network.linkSlots.has(one))) {
        network.linkSlots.add(slot);
        network.getAgentSpec(agent).tools.push(slot);
      }
    }
  }

  _makeCtx(options) {
    const { composition, isTop } = options;
    if (isTop && composition) {
      composition.deadline = Date.now() + this.page.timeLimit;
      composition.clock?.resume();
    }
    const ctx = super._makeCtx(options);
    if (!isTop) {
      ctx.requestConsent = async () => "decline";
      ctx.resolveLink = async () => null;
      ctx.resolveMcp = ctx.resolveRemote = async () => {
        throw readableFailure("Not available here. Answer without it.");
      };
    }
    return ctx;
  }

  // The visitor picks the hospital on the page. Nobody types or pastes an address.
  async resolveLink(reference, network, base, parentSpan, composition) {
    return this.page.linkFor(reference, (ask) => this.askVisitor(ask, composition));
  }

  async resolveRemote(ref, chain, parentSpan, sourceManifest, sourceBase = this.top.base) {
    const { origin } = new URL(ref, `${sourceBase}/`),
      { key: partner } = RemoteRegistry.peerOf(ref, sourceBase);
    const answer = (details) => this.page.partnerReply({ url: ref, origin, ...details });
    const patience = this.page.patienceWith(ref),
      stopped = this.page.stopped(),
      wait = new AbortController();
    this.#waits.set(partner, wait);
    const giveUp = (error) => {
      wait.abort(error);
      takeAway(this.#pages.get(partner));
    };
    let session;
    try {
      session = await within(
        patience?.toLoad,
        super.resolveRemote(ref, chain, parentSpan, sourceManifest, sourceBase),
        stopped,
      );
    } catch (error) {
      if (error?.code?.startsWith?.("COMPOSITION_")) throw error;
      // Whoever has stopped it may ask again in a moment. The runtime then waits for the page that it has begun to load,
      // so that stays. It goes away when it is ready, or after 25 seconds.
      if (stopped.aborted) wait.abort(error);
      else giveUp(error);
      throw readableFailure((await answer({ request: "", text: "", error })).text, error);
    }
    for (const [key, action] of this.actions.entries) {
      if (action.base !== session.base) continue;
      if (action.effect === "read") this.#endWithIt(action, partner);
      else this.actions.entries.delete(key);
    }
    leaveOutTheHelpless(
      session.network,
      new Set([...this.actions.entries.values()].filter(({ base }) => base === session.base).map(({ name }) => name)),
    );
    return {
      invoke: async (request, options) => {
        const reply = {
          base: session.base,
          network: session.network.name,
          file: this.#files.get(partner),
          request: request.user_message.text,
          text: "",
          error: null,
        };
        session.llm.stopped = wait.signal;
        try {
          reply.text = (await within(patience?.toAnswer, session.invoke(request, options), stopped)).result.text;
        } catch (error) {
          giveUp(error); // it may still be thinking
          reply.error = error;
        }
        const { text, failed } = await answer(reply);
        if (failed && reply.error) throw readableFailure(text, reply.error);
        return { result: text, slyData: {} };
      },
    };
  }

  // The runtime keeps the actions of a site for the next message, so each is changed only once.
  #endWithIt(action, partner) {
    if (this.#ending.has(action)) return;
    this.#ending.add(action);
    const run = action.execute;
    action.execute = (args, more) =>
      run(args, { ...more, signal: anySignal([more.signal, this.#waits.get(partner).signal]) });
  }
}
