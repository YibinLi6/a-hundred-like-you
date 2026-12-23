// The official engine with our house rules around it. The runtime itself is unchanged:
// this only overrides the places it offers for that.
//
// - Every model call, ours or a partner's, passes through page.call.
// - A partner network may think and read its own site. It may do nothing else from here.
// - What a partner answers never reaches our agents as it is, only what the page made of it.

import { Engine } from "../runtime/engine.js";
import { setActionWindowPrompt } from "../runtime/action-transport.js";

// An error whose text the calling agent reads as the result of its tool call.
function readableFailure(text, cause) {
  const error = new Error(text, { cause });
  error.toolResult = text;
  return error;
}

// Code to run here, services to call, other people's networks: a desk needs none of that.
function onlyReads(network) {
  const extra = (network.config.tools || []).find((spec) => spec.class || (spec.toolbox && (!String(spec.toolbox).startsWith("website_") || spec.args?.url)));
  if (extra) throw new Error(`The network ${network.name} wants to use ${extra.name}, which is more than reading its own site.`);
}

export class SiteEngine extends Engine {
  /**
   * page.call(llm, call, { isTop })            runs one model call
   * page.askPartner(info)                      "allow", "always" or "decline"
   * page.partnerReply({ base, network, request, text, error })   returns the text our agent reads
   * page.linkFor(reference, ask)               the address behind a link slot, or null
   * page.confirm(items)                        true when the visitor confirms an action
   * page.timeLimit                             milliseconds for one message
   */
  constructor(options, page) {
    super(options);
    this.page = page;
    this.onConsent = (info) => page.askPartner(info);
    this.onActionConfirm = (items) => page.confirm(items);
    // Reads run in a hidden frame. If that fails the runtime would open a window instead.
    setActionWindowPrompt(async () => { throw new Error("The site did not answer."); });
  }

  async _compile(base, manifest, entry, { isTop = false } = {}) {
    const compiled = await super._compile(base, manifest, entry, { isTop });
    if (!isTop) onlyReads(compiled.network);
    const { llm } = compiled;
    const watched = Object.create(llm);
    watched.chat = (call) => this.page.call(llm, call, { isTop });
    return { ...compiled, llm: watched };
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
      ctx.resolveMcp = ctx.resolveRemote = async () => { throw readableFailure("Not available here. Answer without it."); };
    }
    return ctx;
  }

  // The visitor picks the hospital on the page. Nobody types or pastes an address.
  async resolveLink(reference, network, base, parentSpan, composition) {
    return this.page.linkFor(reference, (ask) => this.askVisitor(ask, composition));
  }

  async resolveRemote(ref, chain, parentSpan, sourceManifest, sourceBase = this.top.base) {
    const { origin } = new URL(ref, `${sourceBase}/`);
    const answer = (details) => this.page.partnerReply({ url: ref, origin, ...details });
    let session;
    try {
      session = await super.resolveRemote(ref, chain, parentSpan, sourceManifest, sourceBase);
    } catch (error) {
      if (error?.code?.startsWith?.("COMPOSITION_")) throw error;
      throw readableFailure(await answer({ request: "", text: "", error }), error);
    }
    for (const [key, action] of this.actions.entries) {
      if (action.base === session.base && action.effect !== "read") this.actions.entries.delete(key);
    }
    return {
      invoke: async (request, options) => {
        const asked = request.user_message.text;
        let text;
        try {
          text = (await session.invoke(request, options)).result.text;
        } catch (error) {
          throw readableFailure(await answer({ request: asked, text: "", error }), error);
        }
        return { result: await answer({ base: session.base, network: session.network.name, request: asked, text }), slyData: {} };
      },
    };
  }
}
