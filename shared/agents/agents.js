// The agents of one of our sites, around the official runtime. It has no DOM and knows
// nothing about the page: the site passes in what is its own, and draws from the events.
//
//   const agents = new Agents({ base, actions, guardData });
//   agents.askVisitor = async ({ kind, site, request, signal }) => "allow" | "always" | "decline";
//   agents.on("step" | "ask-partner" | "partner-reply" | "said" | "cost" | "error" | "relay" | "change", fn);
//   await agents.start();
//   const turn = await agents.send(text, { onCaption(parts, { final }) {} });
//
// What comes out of a model is guarded before anyone sees it: captions are parts from
// shared/guard, to be set as text. A site that can do something with the visitor's words
// without an AI overrides withoutAi().

import { findsKey } from "../guard/keys.js";
import { completeSentences, plainText } from "../guard/plain-text.js";
import { referencesIn } from "../guard/references.js";
import { captionOf, isFull, joined, sentencesOf, startOf } from "./caption.js";
import { Emitter } from "./emitter.js";
import { plainFailure, PlainFailure } from "./errors.js";
import { isEnglish, languageOf, languagesOf } from "./language.js";
import { learnAdvice } from "./no-advice.js";
import { offerActions } from "./page-actions.js";
import { fitArguments, repairReply } from "./repair.js";
import { tellsTheSame, withoutQuotes } from "./retelling.js";
import { Setup } from "./setup.js";
import { inPlainText, newReport, tidy, toolsUsed } from "./steps.js";
import { callsForHelp, urgentSign } from "./urgent.js";

const REMEMBERED_MESSAGES = 6;
const REMEMBERED_LENGTH = 600;
const LONGEST_REQUEST = 140;
const TOLD = 2; // so many of the shown cards go into the caption
const CAPTION = 2; // sentences
const TIME_LIMIT = 90_000;
const TIME_LIMIT_ON_THIS_COMPUTER = 300_000;

// The guard and the check for advice know the words of ten languages. They are fetched with the
// first message, so that a page opens fast, and no word of an AI is shown before they are here.
let guard = null;
async function fetchChecks(text) {
  const codes = languagesOf(text);
  const [{ guard: ready }, { CLAIMS }] = await Promise.all([import("../guard/guard.js"), import("../guard/claims.js"), learnAdvice(codes)]);
  await CLAIMS.learn(codes);
  guard = ready;
}

const emptyCost = () => ({ calls: 0, sent: 0, received: 0, tokensIn: 0, tokensOut: 0, measured: true, money: null });
const hostOf = (url) => { try { return new URL(url).host; } catch { return String(url || ""); } };
const cut = (text, most) => (text.length > most ? `${text.slice(0, most)}…` : text);
const asParts = (text) => [{ type: "text", text }];
const lower = (name) => name.replace(/^The /, "the ");
const shortOf = (site) => site.short ?? site.name;

const isForeign = (language) => language !== null && language.code !== "en";
// Whether a sentence still has to be put into the visitor's language. A site may have it already.
const needsTranslating = (text, language) => isForeign(language) && isEnglish(withoutQuotes(text));
// Some models write their tool calls as text, or copy a result as it came. That is not for the visitor.
const isCall = (written) => /^\s*(?:[{<]|\[\s*[{[]|\[TOOL|```)/i.test(written);

// Scripts that need far fewer signs for the same sentence.
const DENSE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

// What an agent reads after something happened on the page. Small models copy what they
// read, so reports are written the way a visitor should hear them. They also answer in
// English unless they are told not to, so the language has its name here.
function inTheirWords(text, language) {
  const how = needsTranslating(text, language) ? ` in ${language.name}` : "";
  return `Tell the visitor this${how}${text.includes("[") ? ", and copy what stands in square brackets as it is" : ""}: ${text}`;
}

// What a turn came to, in two sentences: one report, or the start of the last two. That one step
// found nothing is no news once another one has.
function inBrief({ told, minor }) {
  const all = [...new Set(told)];
  const news = all.filter((report) => !minor.has(report));
  const reports = news.length ? news : all;
  return reports.length > 1 ? joined(reports.slice(-2).map((report) => startOf(report, 1))) : startOf(reports[0] ?? "");
}

export class Agents extends Emitter {
  #options;
  #runtime = null;
  #engine = null;
  #manifest = null;
  #opening = null;
  #relayEmpty = false;
  #trusted = new Set(); // sites the visitor said yes to for the rest of the visit
  #history = [];
  #turn = null;
  #routes = new Map();
  #cost = emptyCost();
  #nextEntry = 1;
  #language = null;
  #waiting = ""; // the words behind the last urgent notice, until the visitor goes on

  /**
   * base            the folder that holds the site's agent-manifest.json
   * actions         the page actions of this site
   * guardData()     { numbers, cards, visitorText, names, told } for the guard
   * context         { agent: (message) => message | { state, message } } adds what an agent should
   *                 know about the page. A state goes to its instructions, because small models
   *                 retell whatever stands in the message
   * toolNotes       { tool: description } for partner tools, which the runtime only names
   * offer           { agent: (names, used) => names } leaves out tools that make no sense now.
   *                 used is a Set with the names of those it already called in this turn
   * insist          { agent: (used, said) => { tool, input } | null } a tool the agent has to use
   *                 now. If it answers without (`said`), the tool is called for it. If it is the
   *                 only one on offer, no model has to choose it
   * prepare(words)  what the site does before the agents start, such as loading what they need
   * known           { agent: () => sentences | null } the answer, when the page has it already. The
   *                 agent gets no tools then and only puts it in the visitor's words, in one call.
   *                 Without a figure in it, it goes to the visitor as it is, and no model is called
   * instead         { agent: (said) => sentence | null } what has to stand in for its answer, when
   *                 that is something it may never say
   * requests        { tool: (request) => request } the last word on what goes to another site
   * slots           { agent: [slot] } its partners that only the page can name, such as the desk of
   *                 the hospital the visitor picked. The published network can't have them
   * linkFor(slot, { asked })
   *                 the address a slot stands for right now, or null. asked is true right
   *                 after the visitor was asked for it
   * linkHint(slot)  what the visitor wrote that may name it already, for the page's question
   * siteOf(url)     { name, kind, short } of a partner, for the visitor. Captions use the short name
   * onPartnerReply({ site, request, refs, text, failed })
   *                 shows what the references stand for. Returns { shown: [{ ref, title }], tell }
   *                 where tell is a sentence for the visitor, if the usual one does not fit
   */
  constructor({
    base, actions = [], guardData = () => ({}), context = {}, toolNotes = {}, offer = {}, insist = {}, known = {}, instead = {}, requests = {}, prepare = async () => {},
    slots = {}, linkFor = async () => null, linkHint = () => "", siteOf = (url) => ({ name: hostOf(url), kind: "partner" }), onPartnerReply = null,
  }) {
    super();
    this.#options = { base: String(base).replace(/\/+$/, ""), actions, guardData, context, toolNotes, offer, insist, known, instead, requests, prepare, slots, linkFor, linkHint, siteOf, onPartnerReply };
    /** Asked before anything goes to another site. Without a page to ask, nothing goes. */
    this.askVisitor = async () => "decline";
    /** Everything that left the page for an AI or another site, oldest first. */
    this.log = [];
    /** Everything said: [{ who: "visitor" | "guide" | "page", at, text | parts }], oldest first. */
    this.transcript = [];
    /** The AI settings: providers(), save(), forget(), models(), connectOtari(), connectOpenRouter(). */
    this.keys = new Setup(() => {
      this.#open();
      return this.#opened();
    });
  }

  // --- Starting -------------------------------------------------------------------------

  /** Loads the site's agents. Returns { mode, signIn } where signIn reports a finished sign-in. */
  async start() {
    const signIn = await this.keys.finishSignIn();
    if (signIn?.ok) this.#open(); // with the new key, whatever was open before
    await this.#opened();
    return { mode: this.mode, signIn };
  }

  /** "own" with the visitor's AI, "free" with the site's allowance, "none" with neither. */
  get mode() {
    if (this.keys.current) return "own";
    const router = this.#manifest?.llm_router;
    return router?.publisher_funded && router.base_url && !this.#relayEmpty ? "free" : "none";
  }

  get busy() {
    return this.#turn !== null;
  }

  /** The language the visitor wrote in last: { code, name }, or null while it is not clear. */
  get language() {
    return this.#language;
  }

  /** The site's agent-manifest.json, once started. */
  get manifest() {
    return this.#manifest;
  }

  // A new engine for a new setup. What was said so far stays.
  #open() {
    const opening = (async () => {
      this.#runtime ??= await Promise.all([import("./engine.js"), import("../runtime/trace.js")]);
      const [{ SiteEngine }, { TraceBus }] = this.#runtime;
      const { key = "", router = "", model = "" } = this.keys.secret() || {};
      const trace = new TraceBus();
      trace.addEventListener("event", ({ detail }) => this.#onTrace(detail));
      const engine = new SiteEngine({
        originUrl: this.#options.base, trace, byokKey: key, routerOverride: router, modelOverride: model,
      }, this.#pageFor(this.keys.current));
      engine.history = this.#engine?.history || this.#history;
      engine.onAnswerDelta = (text) => this.#onDelta(text);
      offerActions(this.#options.actions);
      await engine.loadTop();
      // Only the last setup counts when the visitor changed it twice in a row.
      if (this.#opening !== opening) return;
      this.#engine = engine;
      this.#manifest = engine.top.manifest;
      this.emit("change", { mode: this.mode });
    })().catch((error) => {
      const failure = plainFailure(error);
      if (this.#opening === opening) {
        this.#opening = null; // the next message tries again
        this.emit("error", { code: failure.code, message: failure.message });
      }
      throw failure;
    });
    this.#opening = opening;
    return opening;
  }

  // Waits for the newest setup. Another one may come while this one still loads, such as when
  // somebody sends a message before the page has started.
  async #opened() {
    let opening;
    do {
      opening = this.#opening ?? this.#open();
      await opening.catch((failure) => { if (!this.#opening) throw failure; });
    } while (this.#opening !== opening);
    return this.#engine;
  }

  // What SiteEngine needs from us.
  #pageFor(setup) {
    return {
      timeLimit: setup?.local ? TIME_LIMIT_ON_THIS_COMPUTER : TIME_LIMIT,
      call: (llm, call, place) => this.#call(llm, call, place),
      askPartner: (info) => this.#askPartner(info),
      partnerReply: (reply) => this.#partnerReply(reply),
      slots: this.#options.slots,
      linkFor: (slot, ask) => this.#linkFor(slot, ask),
      confirm: async (items) => (await this.askVisitor({ kind: "action", site: null, request: items.map((item) => item.description).join(" "), signal: this.#turn?.abort.signal })) !== "decline",
    };
  }

  // --- One message ------------------------------------------------------------------------

  /**
   * Sends the visitor's words to the guide. onCaption gets the guide's words while they are
   * written, whole sentences at a time, and once more at the end with { final: true }.
   *
   * Returns { ok, parts, text, cost } and, when it applies:
   *   urgent   { call, say, lines, … } as in urgent.js: the words hold a sign that needs help
   *            now. Nothing was sent. When the visitor wants to go on, goOn() sends them
   *   byWords  true when code answered from key words, because no AI did
   *   stopped  true when the visitor stopped it
   *   error    { code, message } with a sentence for the visitor
   * It never throws.
   */
  async send(text, { onCaption = () => {}, signal, goOn = false } = {}) {
    const typed = String(text ?? "").trim();
    if (!typed) return this.#failed(new PlainFailure("nothing"), { onCaption });
    if (this.busy) return this.#failed(new PlainFailure("busy"), { onCaption });
    if (findsKey(typed)) return this.#failed(new PlainFailure("key-in-message"), { onCaption, tell: true });
    this.#language = languageOf(typed) ?? this.#language;
    if (!goOn) this.#say({ who: "visitor", text: typed });

    const turn = { words: typed, abort: new AbortController(), onCaption, agent: "", steps: 0, written: "", shown: "", read: "", known: null, told: [], minor: new Set(), settled: false, cost: emptyCost(), failure: null };
    this.#turn = turn;
    const stop = () => turn.abort.abort(new DOMException("Stopped by the visitor", "AbortError"));
    signal?.addEventListener("abort", stop, { once: true });
    if (signal?.aborted) stop();
    this.emit("change", { busy: true });
    try {
      const fetched = fetchChecks(typed);
      fetched.catch(() => {}); // a sign that needs help now does not wait for it
      const urgent = await urgentSign(typed);
      if (urgent && !goOn) {
        this.#waiting = typed;
        return { ...this.#tellAll(urgent.say, turn), urgent };
      }
      // What somebody wrote about wanting to die is for people, not for an AI. If there was
      // nothing else, the numbers to call stay where they are.
      turn.words = urgent?.rest ?? typed;
      if (!turn.words) return this.#tellAll(urgent.say, turn);
      await fetched;
      turn.abort.signal.throwIfAborted();
      if (this.mode === "none") return await this.#withoutAi(new PlainFailure("no-ai"), turn);
      return await this.#answer(turn);
    } catch (error) {
      if (!turn.failure && turn.abort.signal.aborted) return { ok: false, stopped: true, parts: [], text: "", cost: turn.cost };
      return await this.#withoutAi(turn.failure || this.#plain(error), turn);
    } finally {
      signal?.removeEventListener("abort", stop);
      this.#turn = null;
      this.#routes.clear();
      this.emit("change", { busy: false });
    }
  }

  /** The visitor has read the urgent notice and wants an answer to what they wrote. */
  goOn(options = {}) {
    return this.send(this.#waiting, { ...options, goOn: true });
  }

  async #answer(turn) {
    const engine = await this.#opened();
    await this.#options.prepare(turn.words);
    engine.history = engine.history.slice(-REMEMBERED_MESSAGES).map((message) => ({ ...message, content: cut(message.content, REMEMBERED_LENGTH) }));
    const { text } = await engine.runTurn(turn.words);
    const parts = this.#guarded(text, turn);
    if (!parts.length) throw new PlainFailure("empty");
    this.#say({ who: "guide", parts });
    turn.onCaption(parts, { final: true });
    return { ok: true, text, parts, cost: turn.cost };
  }

  #guarded(text, turn) {
    const data = this.#options.guardData();
    return guard(this.finished(text), { ...data, told: [data.told, ...turn.told].join("\n") });
  }

  // The whole answer is a sentence of the page's own. A figure in it stands there as a reference.
  #tellAll(text, turn) {
    const parts = referencesIn(text).length ? this.#guarded(text, { ...turn, told: [text] }) : asParts(text);
    this.#say({ who: "page", parts });
    turn.onCaption(parts, { final: true });
    return { ok: true, text, parts, cost: turn.cost };
  }

  /** Stops the answer that is being written. */
  stop() {
    this.#turn?.abort.abort(new DOMException("Stopped by the visitor", "AbortError"));
  }

  /**
   * What this site can do with the visitor's words when no AI answers. A site overrides it.
   * Returns a sentence for the visitor, or a promise of it, or null when it can do nothing.
   */
  withoutAi() {
    return null;
  }

  /** The last look at the guide's words before the guard has them. No agent hears of a change. */
  finished(text) {
    return text;
  }

  async #withoutAi(failure, turn) {
    const said = guard && await this.withoutAi(turn.words, failure.code);
    if (!said) return this.#failed(failure, { ...turn, tell: true });
    // The visitor should know why it was not the AI. That none is set up is no fault.
    const isFault = failure.code !== "no-ai";
    const error = { code: failure.code, message: failure.message };
    if (isFault) this.emit("error", error);
    return { ...this.#tellAll(isFault ? `${failure.message} ${said}` : said, turn), ok: !isFault, byWords: true, error };
  }

  // What went wrong, for the visitor. It depends on whose AI it was.
  #plain(error) {
    const failure = plainFailure(error, { local: this.keys.current?.local, free: this.mode === "free" });
    if (failure.code === "relay-unreachable") this.emit("relay", { state: "unreachable", message: failure.message, mode: this.mode });
    return failure;
  }

  #failed(failure, { onCaption = () => {}, cost, tell = false } = {}) {
    const error = { code: failure.code, message: failure.message };
    this.emit("error", error);
    if (tell) this.note(failure.message);
    onCaption(asParts(failure.message), { final: true });
    return { ok: false, parts: asParts(failure.message), text: failure.message, cost: cost || emptyCost(), error };
  }

  /** Something the page itself says. It goes into the transcript. */
  note(text) {
    this.#say({ who: "page", parts: asParts(text) });
  }

  #say(line) {
    const full = { at: new Date().toISOString(), ...line };
    this.transcript.push(full);
    this.emit("said", full);
  }

  /** Forgets the conversation. The log stays, because it says what was sent. */
  reset() {
    this.stop();
    this.#engine?.resetHistory();
    this.#history = [];
    this.#language = null;
    this.transcript = [];
    this.emit("change", { transcript: [] });
  }

  /** What was said and sent so far, as plain data, to keep over a reload. It holds no key. */
  snapshot() {
    return { transcript: this.transcript, log: this.log, cost: this.cost, history: this.#engine?.history || this.#history };
  }

  /** Puts a snapshot back. Call it before start(). */
  restore({ transcript = [], log = [], cost = {}, history = [] }) {
    this.transcript = [...transcript];
    this.log = [...log];
    this.#nextEntry = 1 + Math.max(0, ...log.map((entry) => entry.id));
    this.#cost = { ...emptyCost(), ...cost };
    this.#history = [...history];
    this.#language = transcript.filter(({ who }) => who === "visitor").reduce((known, { text }) => languageOf(text) ?? known, null);
  }

  #onDelta(text) {
    const turn = this.#turn;
    // What a guide says before its first tool call is a guess about the result.
    if (!turn || turn.abort.signal.aborted || (turn.steps < 2 && !turn.settled)) return;
    turn.written += text;
    if (isCall(turn.written)) return;
    const whole = captionOf(completeSentences(plainText(turn.written)), turn.words);
    if (!whole || whole === turn.shown || !this.#mayStand(whole, turn)) return;
    turn.shown = whole;
    turn.onCaption(this.#guarded(whole, turn), { final: false });
  }

  // --- Every model call ---------------------------------------------------------------------

  async #call(llm, call, { isTop }) {
    const { agent = "", network = "", origin = "", isTopFrontMan = false } = llm.trace?.spans.get(call.parentSpan) || {};
    const ask = (messages, tools, more) => this.#ask(llm, call, { messages, tools, agent, network, origin, ...more });
    const news = newReport(call.messages);
    if (!isTop) return this.#askDesk(call, ask, news);

    const turn = this.#turn;
    if (!turn) throw new DOMException("This message is over", "AbortError");
    if (news) {
      turn.told.push(news.text);
      if (news.more) turn.minor.add(news.text);
      else turn.settled = true;
    }
    // A specialist with a report is done. Another model call would only repeat it.
    if (news && !isTopFrontMan) return finished(news.more ? news.text : this.#tell(news.text));
    if (isTopFrontMan) this.#nextStep(turn, agent);

    const { offered, last } = this.#offered(call, agent, isTopFrontMan && turn.settled);
    const tools = this.#describe(offered);
    const insists = (said) => (last ? null : this.#insistsOn(agent, call, tools, said));
    const only = tools.length === 1 && insists();
    if (only) return this.#prepared({ ...finished(""), toolCalls: [only], finishReason: "tool_calls" }, tools);
    const report = inBrief(turn);
    // The numbers to call for help are nothing to put in other words, and neither is what the page
    // knows without a figure in it: whose it is, or who sees what somebody writes.
    const isSaidAsItIs = callsForHelp(report) || (turn.known && !referencesIn(turn.known).length);
    if (isTopFrontMan && last && isSaidAsItIs && !needsTranslating(report, this.#language)) return finished(report);
    // Small models lose a reference or the visitor's language on the way. The same sentence
    // mostly comes out right in a conversation with nothing else in it.
    if (isTopFrontMan && last && report && needsTranslating(report, this.#language)) return finished(await this.#translate(report, { ask, system: call.messages[0] }));

    const messages = tidy(this.#withContext(call, agent, turn), (text) => this.#tell(text));
    if (isTopFrontMan) turn.read = messages.slice(messages.findLastIndex((message) => message.role === "user")).map((message) => message.content).join(" ");
    const once = () => ask(messages, tools, { brief: isTopFrontMan ? CAPTION : 0 });
    let reply = await once();
    if (!reply.content.trim() && !reply.toolCalls.length) reply = await once(); // small ones now and then say nothing
    // Some want the same tool again although they have its result. Without tools they answer.
    if (isTopFrontMan && last && !report && reply.toolCalls.length && !reply.content.trim()) reply = await ask(inPlainText(messages), [], { brief: CAPTION });

    const missing = !reply.toolCalls.length && insists(reply.content);
    if (missing) return this.#prepared({ ...reply, content: "", toolCalls: [missing] }, tools);
    if (!isTopFrontMan) return this.#prepared(reply, tools);
    if (last || !reply.toolCalls.length) return { ...reply, content: await this.#lastWord(reply.content, { ask, messages, turn }), toolCalls: [] };
    return this.#prepared({ ...reply, toolCalls: oncePerStep(reply.toolCalls) }, tools);
  }

  // The agent of a desk, ours or another site's. A small model answers without looking anything
  // up, or looks for "knee" when it was asked about kneeling. Then its tool gets the request itself.
  async #askDesk({ messages, tools = [] }, ask, news) {
    const itself = withTheRequest(messages, tools);
    const lookUp = (reply) => ({ ...reply, content: "", toolCalls: [itself] });
    if (news) return itself && !referencesIn(news.text).length ? lookUp({ ...finished(""), finishReason: "tool_calls" }) : finished(news.text);
    const reply = await ask(messages, tools);
    const isGuess = !reply.toolCalls.length && !toolsUsed(messages).used.size && !referencesIn(reply.content).length;
    return itself && isGuess ? lookUp(reply) : reply;
  }

  #nextStep(turn, agent) {
    Object.assign(turn, { agent, steps: turn.steps + 1, written: "" });
    if (turn.steps > 1) return;
    turn.known = this.#options.known[agent]?.() ?? null;
    if (!turn.known) return;
    turn.told.push(turn.known);
    turn.settled = true;
  }

  // One request to the model, in the log and on the bill. Returns its repaired reply. With
  // `brief` it is cut off as soon as it has a caption of so many sentences. The runtime can't send
  // max_tokens, and a limit on tokens would leave nothing over from a model that thinks first.
  async #ask(llm, call, { messages, tools, agent, network, origin, brief = 0, quiet = false }) {
    const turn = this.#turn;
    const size = JSON.stringify({ model: call.model, messages, tools }).length;
    const entry = this.#write({ kind: "model", to: hostOf(llm.baseUrl), agent, network, site: origin, model: call.model, what: messages, tools: tools.map((tool) => tool.function.name), size });
    const started = performance.now();
    const enough = new AbortController();
    const stops = [call.signal, turn?.abort.signal].filter(Boolean);
    let written = "";
    const onContentDelta = (text) => {
      written += text;
      if (!quiet) call.onContentDelta?.(text);
      if (brief && !isCall(written) && isFull(plainText(written), turn?.words, brief)) enough.abort(new DOMException("The caption is whole", "AbortError"));
    };
    try {
      const reply = await llm.chat({ ...call, messages, tools, onContentDelta, signal: anySignal([...stops, enough.signal]) }).catch((error) => {
        if (!enough.signal.aborted || stops.some((signal) => signal.aborted)) throw error;
        return { content: written, toolCalls: [], finishReason: "length", usage: null, model: call.model };
      });
      entry.ms = Math.round(performance.now() - started);
      this.#checkRoute(call.parentSpan, reply);
      const repaired = repairReply(reply, tools);
      entry.reply = { text: reply.content, calls: repaired.toolCalls.map((one) => ({ name: one.function.name, arguments: one.function.arguments })) };
      this.#count(size, reply);
      return repaired;
    } catch (error) {
      entry.ms ??= Math.round(performance.now() - started);
      entry.failed = plainFailure(error, { local: this.keys.current?.local, free: this.mode === "free" }).message;
      throw error;
    }
  }

  // Whether the guide's words can be shown: nothing it may never say, in the visitor's language,
  // and the same as what it was told. That somebody should call for help goes before all of it:
  // the guide may see a sign that urgent.js has no phrase for.
  #mayStand(caption, turn) {
    if (this.#instead(caption, turn)) return false;
    if (callsForHelp(caption)) return true;
    const foreign = isForeign(this.#language);
    const report = inBrief(turn);
    if (!report) return !foreign || !isEnglish(withoutQuotes(caption));
    return tellsTheSame(caption, { report, foreign, translated: needsTranslating(report, this.#language), read: `${turn.read} ${turn.told.join(" ")}` });
  }

  // What the site says instead of these words, or null when they may stand.
  #instead(said, turn) {
    const isStruck = () => this.#guarded(said, turn).some(({ type }) => type === "struck");
    return this.#options.instead[turn.agent]?.(said, { isStruck }) ?? null;
  }

  // The guide's own words, as a caption. If they can't stand, what it was told does.
  async #lastWord(content, { ask, messages, turn }) {
    const said = isCall(content) ? "" : captionOf(content, turn.words);
    await fetchChecks(said); // "Answer me in French, please."
    if (said && this.#mayStand(said, turn)) return said;
    // What it was told answers the visitor. The site's own sentence is for when it was told nothing.
    const isNews = turn.told.some((report) => !turn.minor.has(report));
    const report = (!isNews && this.#instead(said, turn)) || inBrief(turn) || said;
    return needsTranslating(report, this.#language) ? this.#translate(report, { ask, system: messages[0] }) : report;
  }

  // Puts a sentence into the visitor's language, or gives it back when that did not work. Quotes
  // are the visitor's own words, so they stay out of it.
  async #translate(text, { ask, system }) {
    const quotes = [];
    const bare = text.replace(/"[^"]*"/g, (quote) => `[${quotes.push(quote)}]`);
    const request = `Translate this into ${this.#language.name} for the visitor. Leave everything in square brackets as it is. Answer with the translation only.\n\n${bare}`;
    const long = sentencesOf(text).length;
    const { content } = await ask([system, { role: "user", content: request }], [], { brief: long, quiet: true });
    if (!quotes.every((quote, i) => content.includes(`[${i + 1}]`))) return text;
    // Some models add something of their own in brackets, such as "[link to the evidence]".
    const ours = plainText(content).replace(/\[[^\]]*\]/g, (mark) => (bare.includes(mark) ? quotes[mark.slice(1, -1) - 1] ?? mark : ""));
    const whole = captionOf(ours, "", long);
    const isWhole = whole.length >= text.length * (DENSE.test(whole) ? 0.2 : 0.5);
    return isWhole && tellsTheSame(whole, { report: text, foreign: true }) ? whole : text;
  }

  #tell(report) {
    return inTheirWords(report, this.#language);
  }

  // The tool call the site insists on when an agent skipped it, or null.
  #insistsOn(agent, { messages }, tools, said = "") {
    const wanted = this.#options.insist[agent]?.(toolsUsed(messages).used, said);
    const tool = wanted && tools.find((one) => one.function.name === wanted.tool);
    return tool ? callOf(tool, wanted.input) : null;
  }

  // Our relay answers with a notice instead of a refusal when it can't use a model.
  #checkRoute(parentSpan, reply) {
    const route = this.#routes.get(parentSpan) || "";
    if (!route.startsWith("relay-")) return;
    const state = route.slice("relay-".length);
    if (state === "used-up") this.#relayEmpty = true;
    const failure = new PlainFailure(route, plainText(reply.content));
    this.emit("relay", { state, message: failure.message, mode: this.mode });
    if (this.#turn) {
      this.#turn.failure = failure;
      this.#turn.abort.abort(new DOMException("The free allowance did not answer", "AbortError"));
    }
    throw failure;
  }

  // What an agent may use for its next step, and whether that is its last word. Then the list
  // still holds what it has used, because some providers refuse the request without it.
  #offered({ tools = [], messages }, agent, settled) {
    const { used, done } = toolsUsed(messages);
    const pick = (names) => tools.filter((tool) => names.has(tool.function.name));
    const names = tools.map((tool) => tool.function.name).filter((name) => !done.has(name));
    const kept = settled ? [] : this.#options.offer[agent]?.(names, used) ?? names;
    return kept.length ? { offered: pick(new Set(kept)), last: false } : { offered: pick(used), last: true };
  }

  // The visitor reads a request before it goes, so it is short and on one line, and the site
  // has the last word on it.
  #prepared(reply, tools) {
    const partners = new Set(tools.filter((tool) => tool.function.parameters?.properties?.request?.maxLength).map((tool) => tool.function.name));
    for (const call of reply.toolCalls) {
      const { name } = call.function;
      if (!partners.has(name)) continue;
      const request = String(JSON.parse(call.function.arguments).request || "").replace(/\s+/g, " ").trim();
      call.function.arguments = JSON.stringify({ request: this.#options.requests[name]?.(request) ?? request });
    }
    return reply;
  }

  // The runtime can only say "hand off to the X network". The site knows what X is for.
  #describe(tools) {
    const { toolNotes } = this.#options;
    return tools.map((tool) => {
      const note = toolNotes[tool.function.name];
      if (!note) return tool;
      const parameters = {
        type: "object",
        properties: { request: { type: "string", maxLength: LONGEST_REQUEST, description: "What you want to know, in one short English sentence." } },
        required: ["request"],
      };
      return { ...tool, function: { ...tool.function, description: note, parameters } };
    });
  }

  // Adds what the agent should know about the page as it is now, and what it has to tell.
  #withContext({ messages }, agent, { known }) {
    const at = messages.findLastIndex((message) => message.role === "user");
    const context = at < 0 ? null : this.#options.context[agent]?.(messages[at].content);
    if (!context) return messages;
    const { state = "", message } = typeof context === "string" ? { message: context } : context;
    const tells = known !== null && agent === this.#turn?.agent;
    const told = messages.with(at, { ...messages[at], content: tells ? `${message}\n\n${this.#tell(known)}` : message });
    return state ? told.with(0, { ...told[0], content: `${told[0].content}\n\n${state}` }) : told;
  }

  #count(size, reply) {
    const received = reply.content.length + reply.toolCalls.reduce((sum, call) => sum + call.function.name.length + call.function.arguments.length, 0);
    const { prompt_tokens: tokensIn, completion_tokens: tokensOut, cost } = reply.usage || {};
    for (const total of [this.#turn?.cost, this.#cost].filter(Boolean)) {
      total.calls += 1;
      total.sent += size;
      total.received += received;
      total.tokensIn += tokensIn ?? Math.ceil(size / 4);
      total.tokensOut += tokensOut ?? Math.ceil(received / 4);
      total.measured &&= tokensIn !== undefined;
      if (Number.isFinite(cost)) total.money = (total.money || 0) + cost;
    }
    this.emit("cost", { turn: { ...this.#turn?.cost }, total: this.cost });
  }

  /**
   * What the visit has cost so far: { calls, sent, received, tokensIn, tokensOut, measured,
   * money }. sent and received count characters. Tokens are estimates unless measured is
   * true. money is in US dollars, and null unless the provider said what it charged.
   */
  get cost() {
    return { ...this.#cost };
  }

  // --- Other sites ----------------------------------------------------------------------------

  #write(entry) {
    const full = { id: this.#nextEntry, at: new Date().toISOString(), ...entry };
    this.#nextEntry += 1;
    this.log.push(full);
    return full;
  }

  async #askPartner({ kind, peerOrigin, requestText, peerLabel }) {
    if (kind !== "network") return "decline";
    const allowed = (this.#manifest?.allowed_peers || []).some((origin) => hostOf(origin) === peerOrigin);
    if (!allowed) return "decline";
    const site = { host: peerOrigin, ...this.#options.siteOf(peerOrigin, peerLabel) };
    const remembered = this.#trusted.has(peerOrigin);
    this.emit("ask-partner", { site: { ...site, name: shortOf(site) }, request: requestText, remembered });
    const decision = remembered ? "allow" : await this.askVisitor({ kind: "partner", site, request: requestText, signal: this.#turn?.abort.signal });
    if (decision !== "allow" && decision !== "always") {
      this.emit("partner-reply", { site, request: requestText, declined: true, refs: [], parts: [], shown: [] });
      this.#turn?.told.push(`Nothing was sent to ${lower(shortOf(site))}.`);
      return "decline";
    }
    if (decision === "always") this.#trusted.add(peerOrigin);
    this.#write({ kind: "partner", to: peerOrigin, site: site.name, whose: site.kind, what: requestText, size: requestText.length });
    // Never "always": the runtime would then stop asking here, and the log would have gaps.
    return "allow";
  }

  /** Sites the visitor allowed for the rest of the visit, by host. */
  get trusted() {
    return [...this.#trusted];
  }

  /** From now on the visitor is asked again before anything goes to that site. */
  askAgain(host) {
    this.#trusted.delete(host);
  }

  async #linkFor(slot, ask) {
    const { linkFor, linkHint } = this.#options;
    const known = await linkFor(slot, { asked: false });
    if (known) return known;
    const decision = await ask(() => this.askVisitor({ kind: "hospital", site: null, request: linkHint(slot), signal: this.#turn?.abort.signal }));
    const picked = decision === "allow" || decision === "always" ? await linkFor(slot, { asked: true }) : null;
    if (!picked) this.#turn?.told.push("No hospital was chosen, so nobody was asked.");
    return picked;
  }

  async #partnerReply({ url, origin, request, text, error = null }) {
    const host = hostOf(origin);
    const site = { host, ...this.#options.siteOf(host, url) };
    const refs = referencesIn(text).map((reference) => reference.ref);
    const failed = error !== null;
    const answer = await this.#show({ site, request, refs, text, failed });
    const shown = answer.shown || [];
    await fetchChecks(text); // the desk may write in another language than the visitor
    const parts = guard(text, { ...this.#options.guardData(), visitorText: "" });
    const entry = this.log.findLast((one) => one.kind === "partner" && one.to === host && one.reply === undefined);
    if (entry) Object.assign(entry, { reply: { text: plainText(text), shown: shown.map(({ ref }) => ref) }, ...(failed ? { failed: "The site did not answer." } : {}) });
    this.emit("partner-reply", { site, request, refs, parts, shown, failed });
    const name = shortOf(site);
    const told = answer.tell || (failed ? `${name} did not answer.` : "") || (shown.length
      ? `${name} says: ${shown.slice(0, TOLD).map(({ ref, title }) => `${title} [${ref}]`).join(". ")}.`
      : `${name} has nothing on this.`);
    this.#turn?.told.push(told);
    return this.#tell(told);
  }

  // The site shows what the references stand for. If that fails, the reply counts as empty.
  async #show(reply) {
    try {
      return (await this.#options.onPartnerReply?.(reply)) || {};
    } catch (error) {
      console.error(error);
      return { tell: `The page could not load what ${lower(shortOf(reply.site))} named.` };
    }
  }

  // --- What the agents are doing ----------------------------------------------------------------

  #onTrace({ phase, kind, id, parent, status, ...span }) {
    if (kind === "model_call" && phase === "end") this.#routes.set(parent, span.routeKind || "");
    if (phase !== "start" && phase !== "end") return;
    const state = phase === "start" ? "working" : status === "error" ? "failed" : "done";
    const site = span.origin;
    if (kind === "agent") this.emit("step", { id, kind, agent: span.agent, network: span.network, site, state, ms: span.durationMs });
    if (kind === "tool" && String(span.tool).startsWith("website_")) this.emit("step", { id, kind: "action", action: span.tool.slice("website_".length), site, state, ms: span.durationMs });
  }
}

// A tool call and a reply that no model had to write.
const callOf = (tool, input) => ({ id: `call_${crypto.randomUUID()}`, type: "function", function: { name: tool.function.name, arguments: JSON.stringify(fitArguments(input, tool)) } });
const finished = (content) => ({ content, toolCalls: [], finishReason: "stop", usage: null, model: "" });

// The call that gives an agent's one tool the request itself, if the tool needs nothing but a
// text and has not had it yet. Null otherwise.
function withTheRequest(messages, tools) {
  const [tool, ...more] = tools;
  const { properties = {}, required = [] } = tool?.function.parameters ?? {};
  const [field, ...others] = required;
  if (!field || more.length || others.length || properties[field].type !== "string") return null;
  const call = callOf(tool, { [field]: messages.findLast(({ role }) => role === "user")?.content ?? "" });
  const had = messages.some(({ tool_calls: calls = [] }) => calls?.some(({ function: { arguments: input } }) => input.includes(JSON.parse(call.function.arguments)[field])));
  return had ? null : call;
}

// The page can show one thing at a time.
function oncePerStep(calls) {
  const names = calls.map((call) => call.function.name);
  return calls.filter((call, i) => names.indexOf(call.function.name) === i);
}

// AbortSignal.any is missing in Safari before 17.4.
function anySignal(signals) {
  if (AbortSignal.any) return AbortSignal.any(signals);
  const either = new AbortController();
  for (const signal of signals) {
    if (signal.aborted) either.abort(signal.reason);
    else signal.addEventListener("abort", () => either.abort(signal.reason), { once: true });
  }
  return either.signal;
}
