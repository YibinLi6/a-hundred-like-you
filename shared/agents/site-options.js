// What a site hands to its agents (see agents.js): what is its own, and what it wants to have a say in.

/** The host of an address, or the text itself when it is none. */
export const hostOf = (url) => {
  try {
    return new URL(url).host;
  } catch {
    return String(url || "");
  }
};

/**
 * base            the folder that holds the site's agent-manifest.json
 * actions         the page actions of this site
 * guardData()     { numbers, cards, visitorText, names, told, withoutNames } for the guard
 * context         { agent: (message) => message | { state, message } } adds what an agent should
 *                 know about the page. A state goes to its instructions, because small models
 *                 retell whatever stands in the message
 * toolNotes       { tool: description } for partner tools, which the runtime only names
 * offer           { agent: (names, used) => names } leaves out tools that make no sense now.
 *                 used is a Set with the names of those it already called in this turn
 * insist          { agent: (used, said) => { tool, input } | null } a tool the agent has to use
 *                 now. If it answers without (`said`), the tool is called for it. If it is the
 *                 only one on offer, no model has to choose it
 * whenSlow        { agent: () => { after, tool, input, say } | null } what a specialist's tool does
 *                 without it when its model needs more than `after` milliseconds, if the site can do that
 *                 well just now. say is a sentence for the visitor about it. It comes behind
 *                 what the tool reports, if there is room. The log says that the page went by key words
 * prepare(words)  what the site does before the agents start, such as loading what they need. After
 *                 askSites() there are no words
 * known           { agent: () => sentences | { text, site } | null } the answer, when the page has it
 *                 already. It goes to the visitor as it is. The name of the site in it leads to its page
 * besides         { agent: (used) => sentences | { ask, orElse } | null } what the site says at the second step, once
 *                 the first one is done, to another question that came with it. Or that question itself, for the AI
 *                 to answer in a call of its own, and what to say when it can't
 * instead         { agent: (said, { isStruck }) => sentence | null } what has to stand in for its
 *                 answer, when that is something it may never say. isStruck() tells whether the
 *                 guard strikes something in it, isStruck("calm") whether it is of that kind
 * requests        { tool: (request) => request | null } the last word on what goes to another site. It gets what
 *                 the AI would ask there, and gives null when there is nothing to ask. What it makes without
 *                 the AI's words counts as ours. Somebody else's website gets nothing but that
 * slots           { agent: [slot] } its partners that only the page can name, such as the desk of
 *                 the hospital the visitor picked. The published network can't have them
 * linkFor(slot, { asked })
 *                 the address a slot stands for right now, or null. asked is true right
 *                 after the visitor was asked for it
 * linkHint(slot)  what the visitor wrote that may name it already, for the page's question
 * siteOf(url)     { name, kind, short, url } of a partner, for the visitor. Captions use the short
 *                 name, and url is the page a visitor can open there
 * bridgeOf(site)  { address, action } of a partner that also answers by code: the folder of its site, and
 *                 the action on its bridge that takes { about: request } and gives the report that its
 *                 agent would get. null for any other
 * onPartnerReply({ site, request, refs, text, failed, isTooMuch, declined })
 *                 shows what the references stand for. Returns { shown: [{ ref, title }], says,
 *                 brief, lead, nothing, tell, readable, failed }. says is what the page tells of it, as
 *                 [{ ref, text }], if the titles say too little, and brief the same with fewer words.
 *                 lead and nothing are as in told.js. tell is a whole sentence for the visitor, if the
 *                 usual one does not fit. readable is what of somebody else's words the page may show,
 *                 as they are. With failed, a reply that says nothing counts as none.
 *                 failed: the site did not answer, and with isTooMuch because its agents wanted more of the
 *                 visitor's AI than a question is worth. declined: nothing went there, because the
 *                 visitor said no, or picked no site for a link slot (then site is null).
 *                 another: they meant another site for the link slot, and are asked which one
 */
export const siteOptions = ({ base, ...given }) => ({
  actions: [],
  guardData: () => ({}),
  context: {},
  toolNotes: {},
  offer: {},
  insist: {},
  known: {},
  besides: {},
  instead: {},
  requests: {},
  whenSlow: {},
  prepare: async () => {},
  slots: {},
  linkFor: async () => null,
  linkHint: () => "",
  siteOf: (url) => ({ name: hostOf(url), kind: "partner" }),
  bridgeOf: () => null,
  onPartnerReply: null,
  ...given,
  base: String(base).replace(/\/+$/, ""),
});
