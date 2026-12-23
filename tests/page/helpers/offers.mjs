// Stands in for what the guide noticed in the visitor's words and offers to ask for them, so that a test
// decides what it is, how long it takes and what comes back. The page meets it in place of the agents' own
// `offers`, `ask` and `decline` (sites/main/js/agents.js). Everything after that is the real page.

/** The usual two: somebody lives alone and wants to kneel. `refs` are the cards that the desk sends, and `says` what it writes with them. */
export const ALONE = { id: "o1", desk: "recovery", quote: "I live alone", request: "What should somebody who lives alone get ready before a new knee?", refs: ["H04", "H03"],
  says: "One hospital asks for someone overnight and for a few days, so tell yours early that you live alone" };
export const KNEEL = { id: "o2", desk: "evidence", quote: null, request: "What helps people kneel after a new knee?", refs: ["E01", "E02"],
  says: "Half an hour with somebody who shows how it is done made kneeling easier a year later" };

/** What runs in the page, at the end of agents.js. */
function standIn(VisitAgents, showReply, given) {
  const wait = (time) => new Promise((go) => setTimeout(go, time));
  /** The offers of these agents that are still open. */
  const open = (agents) => (agents.openOffers ??= given.offers.filter(({ id }) => !(agents.gone ?? []).includes(id)));
  const take = (agents, ids) => {
    const all = open(agents), taken = all.filter(({ id }) => ids.includes(id));
    agents.openOffers = all.filter((offer) => !taken.includes(offer));
    agents.gone = [...(agents.gone ?? []), ...taken.map(({ id }) => id)];
    agents.emit("offers", {});
    return taken;
  };
  const siteOf = (agents, { desk }) => {
    const { host } = new URL(given.origins[desk]);
    return { host, ...agents.standsFor.partners.siteOf(host) };
  };
  Object.defineProperties(VisitAgents.prototype, {
    offers: { get() { return this.standsFor.partners ? open(this).map((offer) => ({ id: offer.id, quote: offer.quote, request: offer.request, site: siteOf(this, offer) })) : []; } },
    decline: { value(ids) { take(this, ids); } },
    ask: { async value(ids, { onCaption = () => {} } = {}) {
      const asked = take(this, ids), parts = [];
      Object.defineProperty(this, "busy", { configurable: true, value: true });
      this.emit("change", { busy: true });
      await Promise.all(asked.map(async (offer) => {
        const site = siteOf(this, offer), { request, refs, says } = offer;
        this.emit("ask-partner", { site: { ...site, name: site.short }, request, remembered: true });
        const entry = { id: this.log.length + 1, at: new Date().toISOString(), kind: "partner", to: site.host, site: site.name, whose: site.kind, what: request, size: request.length };
        this.log.push(entry);
        (globalThis.sentOffers ??= []).push({ to: site.host, request });
        await wait(given.takes ?? 600);
        if (given.fails) return;
        const { shown = [] } = await showReply(this.standsFor, { site, request, refs, text: refs.map((ref) => `[${ref}]`).join(" ") });
        entry.reply = { text: shown.map(({ ref, title }) => `${title} [${ref}]`).join(". "), shown: shown.map(({ ref }) => ref) };
        this.emit("partner-reply", { site, request, refs, parts: [], shown, failed: false });
        parts.push({ type: "text", text: `${parts.length ? " " : ""}${site.short} says: ${says} ` }, { type: "card", ref: shown[0].ref }, { type: "text", text: "." });
      }));
      delete this.busy;
      if (given.fails) {
        this.openOffers = [...asked, ...open(this)];
        this.gone = this.gone.filter((id) => !ids.includes(id));
        const message = "The AI could not be reached.";
        onCaption([{ type: "text", text: message }], { final: true });
        this.emit("change", { busy: false });
        return { ok: false, parts: [{ type: "text", text: message }], text: message, error: { code: "offline", message } };
      }
      this.transcript.push({ who: "guide", at: new Date().toISOString(), parts });
      this.emit("said", this.transcript.at(-1));
      onCaption(parts, { final: true });
      this.emit("change", { busy: false });
      return { ok: true, parts, text: "" };
    } },
  });
}

/**
 * Call it before the page opens.
 *
 * :param sites: what openSites returned
 * :param offers: what the guide noticed
 * :param takes: how long a desk needs, in milliseconds
 * :param fails: whether nobody answers
 */
export async function offering(page, { origins: { evidence, recovery } }, { offers = [ALONE, KNEEL], ...more } = {}) {
  await page.route("**/js/agents.js", async (route) => {
    const response = await route.fetch(), source = await response.text(), line = "this.#visit = visit;";
    if (!source.includes(line)) throw new Error("the agents keep the visit in another way now");
    const body = `${source.replace(line, `${line} this.standsFor = visit;`)}\n(${standIn})(VisitAgents, showReply, ${JSON.stringify({ offers, origins: { evidence, recovery }, ...more })});\n`;
    await route.fulfill({ response, body });
  });
}
