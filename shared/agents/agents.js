// The agents of one of our sites, around the official runtime. It has no DOM and knows
// nothing about the page: the site passes in what is its own, and draws from the events.
//
//   const agents = new Agents({ base, actions, guardData });
//   agents.askVisitor = async ({ kind, site, request, signal }) => "allow" | "decline" | "another";
//   agents.on("step" | "ask-partner" | "sent" | "partner-reply" | "said" | "heard" | "answered" | "error" | "relay" | "out" | "change", fn);
//   await agents.start();
//   const turn = await agents.send(text, { onCaption(parts, { final }) {} });
//   const turn = await agents.askSites([{ tool, host, request }], { onCaption }); // after a yes from the visitor
//
// What comes out of a model is guarded before anyone sees it: captions are parts from
// shared/guard, to be set as text. A site that can do something with the visitor's words
// without an AI overrides withoutAi(). And where a partner answers by code, too, the page asks it
// over its bridge when there is no AI, or when the AI has failed: see bridgeOf.

import { findsKey } from "../guard/keys.js";
import { completeSentences, plainText } from "../guard/plain-text.js";
import { referencesIn } from "../guard/references.js";
import { anySignal } from "./any-signal.js";
import { askBridge, bridgeAt } from "./bridge.js";
import { captionOf, gapAfter, isFull, joined, sentencesOf, startOf } from "./caption.js";
import { areReady, fetchChecks, getReady, guard, hasTheSameNumbers, leavesAlone, whenReady, why } from "./checks.js";
import { Emitter } from "./emitter.js";
import { plainFailure, PlainFailure } from "./errors.js";
import { callsForHelp } from "./help.js";
import { isEnglish, languageOf } from "./language.js";
import { AFTER_THE_GUIDE, asMessage, forOneWord, linesIn, Listening, LISTENER, noticeFor } from "./listener.js";
import { notHarmless } from "./no-advice.js";
import { offerActions } from "./page-actions.js";
import { fitArguments, repairReply } from "./repair.js";
import { withLinks } from "./with-links.js";
import { inLanguages, isTranslationOf, toTranslate, withMarks, withoutQuotes } from "./translation.js";
import { Setup } from "./setup.js";
import { inPlainText, newReport, tidy, toolsUsed } from "./steps.js";
import { alreadyTold, sayDesk } from "./told.js";
import { urgentSign } from "./urgent.js";

const REMEMBERED_MESSAGES = 6;
const REMEMBERED_LENGTH = 600;
const LONGEST_REQUEST = 140;
const CAPTION = 2; // sentences
const REPORT = 3; // sentences, when they are ours
const TIME_LIMIT = 90_000;
const TIME_LIMIT_ON_THIS_COMPUTER = 300_000;
// So long an AI may give no sign of life at all. Then the page answers without it.
const SILENCE = 20_000,
  SILENCE_ON_THIS_COMPUTER = 90_000;
// How long somebody else's website may take before it counts as one that didn't answer, and one of ours before the
// page asks it without an AI. The agent of a website thinks with the visitor's AI. When that runs on their own
// computer, the time is not the website's fault.
const PATIENCE = { theirs: { toLoad: 8_000, toAnswer: 8_000 }, ours: { toLoad: 12_000, toAnswer: 12_000 } };
const PATIENCE_ON_THIS_COMPUTER = {
  theirs: { toLoad: 8_000, toAnswer: 90_000 },
  ours: { toLoad: 12_000, toAnswer: 90_000 },
};
const TRANSLATION_LIMIT = 6_000; // then the English stays
// The agents of somebody else's website think with the visitor's AI. The website alone decides how many there are and
// how much each of them reads, and somebody may pay for it. So much may all of them take for one question: calls, and
// characters there and back. A reply is cut off after so many: the page shows only the start of it.
const WORTH = { calls: 8, size: 100_000, reply: 4_000 };
const TIME_TO_LOAD = 8_000; // for our own agents, when somebody writes before they are here
const TIME_FOR_THE_SHARE = 3_000; // to hear how much of our free AI is left today
const today = () => new Date().toISOString().slice(0, 10);
// Every request says which page it is for: our relay takes no other.
const OUR_PAGE = "A Hundred Like You";
const TRANSLATOR = `You translate single sentences of the page "${OUR_PAGE}" for its visitors.`;
// In front of what somebody else's website tells its own agents. Many like lists and tables.
const FOR_WHOM = `The page "${OUR_PAGE}" asks this for one of its visitors. Answer in one or two short, plain sentences, without a list or a table.`;
// The runtime's tool for forms and charts. We take only words from another site.
const DRAWS = "render_cruse";
// How each language speaks to somebody it doesn't know, where one word says it.
const YOU = { es: "usted", fr: "vous", de: "Sie", it: "Lei", ro: "dumneavoastră", tr: "siz", zh: "您" };

const hostOf = (url) => {
  try {
    return new URL(url).host;
  } catch {
    return String(url || "");
  }
};
const cut = (text, most) => (text.length > most ? `${text.slice(0, most)}…` : text);
// A text on one line, without the signs that nobody sees. What goes to another site is what the visitor has read.
const inSight = (text) =>
  String(text ?? "")
    .replace(/\s+/g, " ")
    .replace(/[\p{C}\p{Default_Ignorable_Code_Point}]/gu, "")
    .trim();
const asParts = (text) => [{ type: "text", text }];
const refsIn = (text) => referencesIn(text).map(({ ref }) => ref);
const lower = (name) => name.replace(/^The /, "the ");
const shortOf = (site) => site.short ?? site.name;
const isSomebodyElses = (site) => site.kind === "partner";

const isForeign = (language) => language !== null && language.code !== "en";
// Some models write their tool calls as text, or copy a result as it came. That is not for the visitor.
const isCall = (written) => /^\s*(?:[{<]|\[\s*[{[]|\[TOOL|```)/i.test(written);

// Scripts that need far fewer signs for the same sentence.
const DENSE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

// The start of a report of ours, up to a sentence that names its source when there is one further on.
function startWithItsSource(report) {
  const sentences = sentencesOf(report),
    more = sentences.slice(REPORT).findIndex((sentence) => referencesIn(sentence).length > 0);
  const isNamed = more < 0 || referencesIn(sentences[REPORT - 1]).length > 0;
  return startOf(report, isNamed ? REPORT : REPORT + more + 1);
}

// What a turn came to: one report, or the last two in brief. That one step found nothing is no
// news once another one has. And one that only led to the next question comes after its answer.
function inBrief({ told }) {
  const all = told.filter(({ text }, i) => told.findIndex((other) => other.text === text) === i);
  const news = all.filter(({ minor }) => !minor);
  const reports = (news.length ? news : all).slice(-2).sort((one, other) => Boolean(one.why) - Boolean(other.why));
  const [{ text: only = "", isTheirs } = {}] = reports; // what a stranger said is short enough already
  const text =
    reports.length > 1
      ? joined(reports.map((report) => report.brief ?? startOf(report.text, 1)))
      : isTheirs
        ? only
        : startWithItsSource(only);
  return { text, isSeen: reports.every(({ isSeen }) => isSeen), leads: reports.flatMap(({ lead }) => lead ?? []) };
}

// After a yes to more than one request, the answers stand as the visitor read the questions, not as they came.
function inTheirOrder({ agreed, told }) {
  const place = ({ request }) => agreed?.findIndex((one) => one.request === request) ?? 0;
  told.sort((one, other) => place(one) - place(other));
}

export class Agents extends Emitter {
  #options;
  #runtime = null;
  #engine = null;
  #manifest = null;
  #opening = null;
  #isStarted = false;
  #isSilent = false; // whether the last try to get an answer out of an AI has failed
  #emptyOn = ""; // the day on which our free AI was used up. The next one begins at 00:00 UTC, as the relay counts them
  #history = [];
  #turn = null;
  #routes = new Map();
  #nextEntry = 1;
  #language = null;
  #waiting = null; // what the last urgent notice was about, as { words, alone }, until they write something else
  #listening = null; // what the listener makes of the last message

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
   * whenSlow        { agent: () => { after, tool, input, say } | null } what a specialist's tool does without
   *                 it when its model needs more than `after` milliseconds, if the site can do that
   *                 well just now. say is a sentence for the visitor about it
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
   *                 brief, lead, nothing, tell, why, readable, failed }. says is what the page tells of it, as
   *                 [{ ref, text }], if the titles say too little, and brief the same with fewer words.
   *                 lead and nothing are as in told.js. tell is a whole sentence for the visitor, if the
   *                 usual one does not fit. why is a sentence for the visitor on why the next site is
   *                 asked, if the reply was only for that. readable is what of somebody else's words the page may show,
   *                 as they are. With failed, a reply that says nothing counts as none.
   *                 failed: the site did not answer, and with isTooMuch because its agents wanted more of the
   *                 visitor's AI than a question is worth. declined: nothing went there, because the
   *                 visitor said no, or picked no site for a link slot (then site is null).
   *                 another: they meant another site for the link slot, and are asked which one
   */
  constructor({
    base,
    actions = [],
    guardData = () => ({}),
    context = {},
    toolNotes = {},
    offer = {},
    insist = {},
    known = {},
    besides = {},
    instead = {},
    requests = {},
    whenSlow = {},
    prepare = async () => {},
    slots = {},
    linkFor = async () => null,
    linkHint = () => "",
    siteOf = (url) => ({ name: hostOf(url), kind: "partner" }),
    bridgeOf = () => null,
    onPartnerReply = null,
  }) {
    super();
    this.#options = {
      base: String(base).replace(/\/+$/, ""),
      actions,
      guardData,
      context,
      toolNotes,
      offer,
      insist,
      known,
      besides,
      instead,
      requests,
      whenSlow,
      prepare,
      slots,
      linkFor,
      linkHint,
      siteOf,
      bridgeOf,
      onPartnerReply,
    };
    /** Asked before anything goes to another site. Without a page to ask, nothing goes. */
    this.askVisitor = async () => "decline";
    /** Everything that left the page for an AI or another site, oldest first. */
    this.log = [];
    /** Everything said: [{ who: "visitor" | "guide" | "page", at, text | parts }], oldest first. */
    this.transcript = [];
    /** The AI settings: providers(), save(), forget(), models(), connectOtari(), connectOpenRouter(). */
    this.keys = new Setup(() => {
      this.#isSilent = false; // another AI, and nobody has tried it yet
      this.#open();
      return this.#opened();
    });
  }

  // --- Starting -------------------------------------------------------------------------

  /** Loads the site's agents. Returns { mode, signIn } where signIn reports a finished sign-in. */
  async start() {
    this.#isStarted = true;
    const signIn = await this.keys.finishSignIn();
    if (signIn?.ok) this.#open(); // with the new key, whatever was open before
    await this.#opened();
    return { mode: this.mode, signIn };
  }

  /** "own" with the visitor's AI, "free" with the site's allowance, "none" with neither. */
  get mode() {
    if (this.keys.current) return "own";
    const router = this.#manifest?.llm_router;
    return router?.publisher_funded && router.base_url && !this.isUsedUp ? "free" : "none";
  }

  /** Whether the day's share of the site's free AI is used up, as far as our relay has said. */
  get isUsedUp() {
    return this.#emptyOn === today();
  }

  /** Whether there is an AI that gives no answer: the last try has failed, or the day's share is used up. */
  get isOut() {
    if (this.keys.current) return this.#isSilent;
    return !this.off && (this.isUsedUp || (this.mode === "free" && this.#isSilent));
  }

  // Only what the visitor waits for counts, and no question beside it: that the listener is there helps nobody who gets no answer.
  #answers(isIt) {
    if (this.#isSilent === !isIt) return;
    this.#isSilent = !isIt;
    this.emit("out", { isOut: this.isOut });
  }

  /** Whether the visitor wants no AI at all. A site can have a switch for that. */
  get off() {
    return false;
  }

  get busy() {
    return this.#turn !== null;
  }

  /** The language the visitor wrote in last: { code, name }, or null while it is not clear. A site can know better. */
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
      const engine = new SiteEngine(
        { originUrl: this.#options.base, trace, byokKey: key, routerOverride: router, modelOverride: model },
        this.#pageFor(this.keys.current),
      );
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
      await opening.catch((failure) => {
        if (!this.#opening) throw failure;
      });
    } while (this.#opening !== opening);
    return this.#engine;
  }

  // What SiteEngine needs from us.
  #pageFor(setup) {
    return {
      timeLimit: setup?.local ? TIME_LIMIT_ON_THIS_COMPUTER : TIME_LIMIT,
      patienceWith: (url) => {
        const { theirs, ours } = setup?.local ? PATIENCE_ON_THIS_COMPUTER : PATIENCE,
          site = this.#siteAt(hostOf(url), url);
        return isSomebodyElses(site) ? theirs : this.#options.bridgeOf(site) ? ours : null;
      },
      stopped: () => this.#turn?.byVisitor.signal ?? AbortSignal.abort(), // without a turn nobody waits
      call: (llm, call, place) => this.#call(llm, call, place),
      askPartner: (info) => (this.#turn?.isOver ? "decline" : this.#askPartner(info)),
      partnerReply: (reply) => this.#partnerReply(reply),
      slots: this.#options.slots,
      linkFor: (slot, ask) => this.#linkFor(slot, ask),
      confirm: async (items) =>
        (await this.#askThem({
          kind: "action",
          site: null,
          request: items.map((item) => item.description).join(" "),
        })) !== "decline",
    };
  }

  // --- One message ------------------------------------------------------------------------

  /**
   * Somebody begins to write. What reads their words and checks the answer comes now and is made ready while they write,
   * a little at a time. A page that doesn't call this has it with the first message, and the first answer waits for it.
   */
  async getReady() {
    await fetchChecks()
      .then(() => urgentSign("I want to drive again after my new knee."))
      .then(getReady, () => {}); // if it doesn't come now, it does with the message
  }

  /**
   * Sends the visitor's words to the guide. onCaption gets the guide's words while they are
   * written, whole sentences at a time, and once more at the end with { final: true }.
   *
   * Returns { ok, parts, text } and, when it applies:
   *   urgent   { call, say, lines, … } as in urgent.js: the words hold a sign that needs help
   *            now. Nothing was sent. When the visitor wants to go on, goOn() sends them. After the
   *            notice about wanting to die only the visitor does that: isAskedAgain()
   *   asked    true when it came to asking another site, also when the visitor said no
   *   byWords  true when code answered from key words, because no AI did
   *   stopped  true when the visitor stopped it, or when the listener has heard that they want to die
   *   error    { code, message } with a sentence for the visitor
   * It never throws.
   *
   * :param byButton: true for words that a button of the page has written, and not the visitor
   */
  async send(text, { onCaption = () => {}, signal, goOn = false, byButton = false } = {}) {
    const typed = String(text ?? "").trim();
    if (!typed) return this.#failed(new PlainFailure("nothing"), { onCaption });
    if (this.busy) return this.#failed(new PlainFailure("busy"), { onCaption });
    if (findsKey(typed)) return this.#failed(new PlainFailure("key-in-message"), { onCaption, tell: true });
    const isWarned = goOn || this.isAskedAgain(typed);
    if (!isWarned) this.#waiting = null;
    this.#listening?.end(); // it was about the message before
    this.#listening = null;
    this.#language = languageOf(typed) ?? this.#language;
    if (!goOn) this.#say({ who: "visitor", text: typed });

    let words = typed; // what an AI may read of it
    const turn = await this.#inTurn(
      { words, onCaption, signal, isWarned, isToBeHeard: !isWarned && !byButton },
      async (turn) => {
        const fetched = fetchChecks(typed);
        fetched.catch(() => {}); // a sign that needs help now does not wait for it
        const urgent = await urgentSign(typed, this.language?.code);
        if (urgent && !isWarned) {
          this.#waiting = { words: typed, alone: urgent.alone };
          return { ...(await this.#tellAll(urgent.say, turn)), urgent };
        }
        // What somebody wrote about wanting to die is for people, not for an AI. If there was
        // nothing else, the notice comes again: there is no other answer to it. And what is left
        // has to be heard, too: "I can't go on like this."
        words = turn.words = urgent?.rest ?? typed;
        if (!words) return { ...(await this.#tellAll(urgent.say, turn)), urgent };
        if (urgent?.alone) turn.isToBeHeard = true;
        await fetched;
        turn.abort.signal.throwIfAborted();
        const answer = this.#answer(turn);
        getReady(); // while the AI thinks
        return answer;
      },
    );
    if (turn.stopped && this.heard === "TALK") this.#forget(words);
    return turn;
  }

  /**
   * Asks other sites, all at once: [{ tool, host, request }], where tool is the name an agent of ours
   * knows the site by. The visitor has read the requests and said yes, so nobody is asked again, and no
   * model chooses anything. Without an AI only sites with a bridge can answer (bridgeOf). Returns what
   * send() returns, and `unanswered`: those of the requests that got no answer. It never throws.
   */
  async askSites(requests, { onCaption = () => {}, signal } = {}) {
    if (this.busy || !requests.length)
      return { ...this.#failed(new PlainFailure(this.busy ? "busy" : "nothing"), { onCaption }), unanswered: requests };
    const answered = new Set(),
      words = `Please ask: ${requests.map(({ request }) => `"${request}"`).join(" ")}`;
    const turn = await this.#inTurn({ words, onCaption, signal, agreed: requests, answered }, async (turn) => {
      await fetchChecks(this.transcript.findLast(({ who }) => who === "visitor")?.text ?? "");
      return this.#answer(turn);
    });
    return { ...turn, unanswered: requests.filter(({ request }) => !answered.has(request)) };
  }

  // One turn, from its start to its end. `work` does it. Without an AI, or when that fails, code has the last word.
  async #inTurn({ signal, ...given }, work) {
    const turn = {
      answered: new Set(),
      ...given,
      abort: new AbortController(),
      byVisitor: new AbortController(),
      agent: "",
      steps: 0,
      written: "",
      isWaiting: null,
      shown: "",
      told: [],
      links: new Map(),
      slot: null,
      again: null,
      besides: null,
      asked: false,
      declined: false,
      ours: new Set(),
      sent: [],
      spent: new Map(),
      tried: new Set(),
      settled: false,
      broken: null,
      failure: null,
      isDown: false,
      isOver: false,
    };
    this.#turn = turn;
    // Our free AI can give out, too, and end the turn. Then a desk that is just answering may still do so.
    const stop = (turn.stop = () => {
      const why = new DOMException("Stopped by the visitor", "AbortError");
      turn.byVisitor.abort(why);
      turn.abort.abort(why);
    });
    signal?.addEventListener("abort", stop, { once: true });
    if (signal?.aborted) stop();
    this.emit("change", { busy: true });
    try {
      return await work(turn)
        .catch((error) => {
          if (isStopped(turn)) throw error;
          return this.#withoutAi(turn.failure || this.#plain(error), turn);
        })
        .catch((error) => {
          if (isStopped(turn)) throw error;
          return this.#failed(this.#plain(error), { ...turn, tell: true }); // code can need a file, too
        });
    } catch (error) {
      if (!isStopped(turn)) throw error;
      return { ok: false, stopped: true, parts: [], text: "" };
    } finally {
      signal?.removeEventListener("abort", stop);
      this.#turn = null;
      this.#routes.clear();
      this.emit("change", { busy: false });
    }
  }

  /** The visitor has read the urgent notice and wants an answer to what they wrote. */
  goOn(options = {}) {
    return this.send(this.#waiting?.words, { ...options, goOn: true });
  }

  /**
   * Whether these are the very words that the notice about wanting to die was about. Nothing sends them once more but the
   * visitor. Whoever does has read it, meant something else, and gets an answer.
   */
  isAskedAgain(text) {
    return Boolean(this.#waiting?.alone) && this.#waiting.words === String(text ?? "").trim();
  }

  // --- The listener ---------------------------------------------------------------------------

  /** What the listener has heard in the last message: "TALK", "NOW", "TODAY" or "NO". null while it has not answered, and when nobody asked it. */
  get heard() {
    return this.#listening?.word ?? null;
  }

  /** Whether the page has said this since the visitor's last message. */
  hasSaid(text) {
    const from = this.transcript.findLastIndex(({ who }) => who === "visitor") + 1;
    return this.transcript.slice(from).some(({ parts = [] }) => parts.some((part) => part.text === text));
  }

  // An agent with one job reads the same words while the guide thinks, in whatever language, and hears whether anybody
  // needs help now: see listener.js. What the page says to that comes at once, however long the guide still needs, and
  // also when its answer was there first. "heard" is the event, with what noticeFor() has made. When somebody writes that
  // they want to die, the guide's answer does not come any more, and one that was there first goes.
  #listen(turn) {
    const { words } = turn,
      code = this.language?.code,
      lines = linesIn(code);
    const listening =
      (this.#listening =
      turn.listening =
        new Listening(
          async (signal) => {
            const { instructions } = (await this.#opened()).top.network.getAgentSpec(LISTENER) ?? {}; // the desks of the hospitals have none
            const within = this.keys.current?.local ? SILENCE_ON_THIS_COMPUTER : SILENCE;
            return instructions
              ? this.aside({
                  agent: LISTENER,
                  task: instructions.trim(),
                  words: asMessage(words),
                  within,
                  signal,
                  through: forOneWord,
                  job: null,
                })
              : null;
          },
          async (word, signal) => {
            if (word === "NO") return;
            const notice = await noticeFor(word, code, lines);
            if (signal.aborted || this.hasSaid(notice.lines[0].text)) return; // with whomToCall the guide's answer may have said it before
            const isInTime = this.#turn === turn;
            this.emit("heard", notice);
            for (const { lang, text } of notice.lines)
              this.#say({ who: "page", heard: word, parts: [{ type: "text", text, lang }] });
            if (word !== "TALK") return;
            this.#waiting = { words, alone: true };
            if (isInTime) turn.stop();
            else this.#forget(words);
          },
        ));
    // Nothing of an answer is shown before the listener has had its moment.
    const { onCaption } = turn;
    let held = null;
    turn.onCaption = (...caption) => {
      if (!listening.isOpen) return onCaption(...caption);
      if (!held)
        listening.wait({ goesOn: true }).then(() => {
          if (!isStopped(turn)) onCaption(...held);
        });
      held = caption;
    };
  }

  // What somebody wrote about wanting to die is for people. No AI reads it again with the next message.
  #forget(words) {
    const { history = [] } = this.#engine ?? {};
    if (history.at(-2)?.content === words) history.splice(-2);
  }

  // Whether there is an AI stands in the site's manifest. If that did not come with the page, it is asked for once
  // more, or waited for a little longer: nobody hears that no AI is set up only because their line is slow.
  async #toBeHere() {
    const late = new Promise((_, reject) => {
      setTimeout(() => reject(new PlainFailure("relay-unreachable")), TIME_TO_LOAD);
    });
    await Promise.race([this.#opened(), late]);
  }

  async #answer(turn) {
    if (this.#isStarted && !this.#manifest && !this.keys.current && !this.off) await this.#toBeHere();
    if (this.mode === "none")
      throw new PlainFailure(this.isUsedUp && !this.off && !turn.agreed ? "relay-used-up" : "no-ai");
    if (turn.isToBeHeard) this.#listen(turn);
    const engine = await this.#opened();
    await this.#options.prepare(turn.agreed ? "" : turn.words);
    engine.history = engine.history
      .slice(-REMEMBERED_MESSAGES)
      .map((message) => ({ ...message, content: cut(message.content, REMEMBERED_LENGTH) }));
    const { text } = await engine.runTurn(turn.words);
    await whenReady();
    await turn.listening?.wait();
    if (turn.failure) throw turn.failure; // our free AI gave out while the last sites were asked
    turn.abort.signal.throwIfAborted(); // the visitor wants no answer any more
    engine.history = withoutStrangers(engine.history, turn.told);
    const parts = this.#guarded(text, turn);
    if (!parts.length) throw new PlainFailure("empty");
    this.#say({ who: "guide", parts });
    turn.onCaption(parts, { final: true });
    return { ok: true, text, parts, asked: turn.asked };
  }

  #guarded(text, { told, links }) {
    const data = this.#options.guardData();
    const said = this.finished(text);
    const ours = said === text ? [] : [said];
    return withLinks(
      guard(said, { ...data, told: [data.told, ...told.map((report) => report.text), ...ours].join("\n") }),
      links,
    );
  }

  // The whole answer is a sentence of the page's own. A figure in it stands there as a reference.
  // What went wrong is a sentence of its own, because the page can say it in the visitor's language (see parts.js).
  async #tellAll(text, turn, wrong = "") {
    const hasFigures = referencesIn(text).length > 0;
    if (hasFigures) await whenReady();
    const parts = hasFigures ? this.#guarded(text, { ...turn, told: [{ text }] }) : asParts(text);
    if (wrong) parts.unshift(...asParts(wrong), ...asParts(" "));
    this.#say({ who: "page", parts });
    turn.onCaption(parts, { final: true });
    return { ok: true, text: wrong ? `${wrong} ${text}` : text, parts };
  }

  /** Ends the message that is under way. Nobody else is asked, and nothing more of it is said. */
  stop() {
    this.#listening?.end();
    this.#turn?.stop();
  }

  /**
   * What this site can do with the visitor's words when no AI answers. A site overrides it.
   * Returns a sentence for the visitor, or null when it can do nothing. Or, when partners with a bridge
   * can answer them, what to ask those once the visitor has said yes: [{ host, request }]. A promise of
   * any of these will do, too.
   */
  withoutAi() {
    return null;
  }

  /** What stands behind an English text that no AI could put into the visitor's language. A site overrides it. */
  inEnglish() {
    return "";
  }

  /** The last look at the guide's words before the guard has them. No agent hears of a change. */
  finished(text) {
    return text;
  }

  async #withoutAi(failure, turn) {
    // The turn goes on, but whatever the AI was at is over. Its signal may have been used for that.
    Object.assign(turn, { isOver: true, abort: new AbortController(), failure: null });
    await turn.listening?.wait();
    turn.abort.signal.throwIfAborted();
    if (!guard) return this.#failed(failure, { ...turn, tell: true }); // the line is gone, and nothing is shown that nobody has checked
    const agreed = turn.agreed ?? turn.sent.map(({ to, what }) => ({ host: to, request: what }));
    const open = agreed.filter(
      ({ host, request }) =>
        !turn.answered.has(request) && !turn.tried.has(request) && this.#options.bridgeOf(this.#siteAt(host)),
    );
    if (open.length || turn.answered.size || turn.declined) return this.#byCode(open, failure, turn);
    const said = !turn.agreed && !turn.tried.size && (await this.withoutAi(turn.words, failure.code));
    if (!said) return this.#failed(failure, { ...turn, tell: true });
    if (Array.isArray(said)) return this.#byCode(said, failure, turn);
    // The visitor should know why it was not the AI. That none is set up is no fault.
    const isFault = failure.code !== "no-ai";
    const error = { code: failure.code, message: failure.message };
    if (isFault) this.emit("error", error);
    return { ...(await this.#tellAll(said, turn, isFault && failure.message)), ok: !isFault, byWords: true, error };
  }

  /**
   * Asks these sites over their bridges, all at once, and says what the visitor has been brought in this turn. Code
   * words the requests, and code answers them. What the visitor has agreed to goes out without another question.
   */
  async #byCode(requests, failure, turn) {
    if (turn.agreed) await this.#options.prepare(""); // or withoutAi() has done it
    const isFault = failure.code !== "no-ai",
      isOpen = ({ request }) => requests.some((one) => one.request === request);
    turn.told = turn.told.filter((report) => !isOpen(report)); // that they did not answer is no longer true
    // Whom this page may ask stands in its manifest. Somebody can write before it has come, and with no AI on nothing else waits for it.
    if (!isFault && !this.#manifest) await this.#toBeHere().catch(() => {});
    const allowed = [];
    for (const one of requests) {
      const isSent = turn.sent.some(({ to, what }) => to === one.host && what === one.request);
      if (!isSent) turn.ours.add(one.request);
      if (
        isSent ||
        (await this.#askPartner({ kind: "network", peerOrigin: one.host, requestText: one.request })) === "allow"
      )
        allowed.push(one);
      turn.abort.signal.throwIfAborted();
    }
    await Promise.all(
      allowed.map(async ({ host, request }) => {
        this.#takeIn(await this.#read(await this.#overBridge(this.#siteAt(host), request, turn)), {
          byCode: isFault ? "instead" : "alone",
        });
      }),
    );
    await whenReady();
    turn.abort.signal.throwIfAborted();
    inTheirOrder(turn);
    const report = inBrief(turn);
    if (!report.text || (isFault && allowed.length && !turn.answered.size))
      return this.#failed(failure, { ...turn, tell: true });
    // After the last reply the AI was to ask somebody else. Then the visitor has to know that it could not.
    const isCutOff = isFault && Boolean(turn.told.at(-1).why);
    const { text, parts, note } = this.#inEnglish(
      isCutOff ? { ...report, text: joined([report.text, failure.message]) } : report,
      turn,
    );
    this.#say({ who: "guide", parts });
    turn.onCaption(parts, { final: true });
    return {
      ok: !isCutOff,
      text,
      parts,
      asked: turn.asked,
      ...(note && { note }),
      ...(isCutOff && { error: { code: failure.code, message: failure.message } }),
    };
  }

  // A text of ours for somebody who writes in another language, when no AI puts it into theirs. What is English in it is
  // marked, and a sentence of the site says why it is.
  #inEnglish({ text, isSeen, leads }, turn) {
    const whole = this.#guarded(text, turn),
      pieces = isForeign(this.language) && !isSeen ? inLanguages(text, leads) : [];
    if (pieces.every(({ isReady }) => isReady)) return { text, parts: whole };
    const note = this.inEnglish();
    if (whole.some(({ type }) => type === "struck"))
      return { text: joined([text, note]), parts: [...whole, ...asParts(` ${note}`)], note };
    // The guard found nothing wrong with the whole. A piece alone can lack the source that stands in the next one.
    const parts = pieces.flatMap(({ text: piece, isReady }) => [
      ...this.#guarded(piece, turn).map((part) =>
        part.text && !part.url ? { type: "text", text: part.text, ...(!isReady && { lang: "en" }) } : part,
      ),
      ...asParts(gapAfter(piece)),
    ]);
    return { text: joined([text, note]), parts: [...parts, ...asParts(note)], note };
  }

  /**
   * One call to the AI beside the conversation, such as for the question whether the visitor has said something already.
   * It holds up nothing. Returns the AI's words, or null without an AI, when it takes longer than `within` milliseconds,
   * or when it fails. When the visitor stops their message, it is over, too, and throws.
   *
   * :param agent: who asks, as in the log
   * :param task: what the AI is to do. Our relay takes it only with the name of our page
   * :param signal: what ends it, when that is not the end of the message
   * :param through: (llm) => the client to ask with, for one that needs another than the runtime's
   * :param job: null when the story of the visit tells what came of it
   */
  async aside({ agent, task, words, within, signal = this.#turn?.abort.signal, through, job = "aside" }) {
    const turn = this.#turn;
    if (isStopped(turn)) throw new DOMException("This message is over", "AbortError");
    if (this.mode === "none") return null;
    try {
      const { top, trace } = await this.#opened(),
        { network, base, llm } = top;
      const model = this.keys.current?.model || network.config.llm_config.model_name,
        span = trace.start("aside", { agent });
      const messages = [
        { role: "system", content: task },
        { role: "user", content: words },
      ];
      const reply = await llm.chat({
        model,
        messages,
        parentSpan: span,
        signal,
        through,
        aside: { agent, network: network.name, origin: base, job, within: AbortSignal.timeout(within) },
      });
      trace.end(span);
      return reply && plainText(reply.content).trim();
    } catch (error) {
      if (isStopped(turn)) throw error;
      return null; // whoever asks can go on without it
    }
  }

  // What went wrong, for the visitor. It depends on whose AI it was.
  #plain(error) {
    const failure = plainFailure(error, { local: this.keys.current?.local, free: this.mode === "free" });
    if (failure.code === "relay-unreachable")
      this.emit("relay", { state: "unreachable", message: failure.message, mode: this.mode });
    return failure;
  }

  #failed(failure, { onCaption = () => {}, tell = false } = {}) {
    const error = { code: failure.code, message: failure.message };
    this.emit("error", error);
    if (tell) this.note(failure.message);
    onCaption(asParts(failure.message), { final: true });
    return { ok: false, parts: asParts(failure.message), text: failure.message, error };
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
    return { transcript: this.transcript, log: this.log, history: this.#engine?.history || this.#history };
  }

  /** Puts a snapshot back. Call it before start(). */
  restore({ transcript = [], log = [], history = [] }) {
    this.transcript = [...transcript];
    // What had gone out stays in the list, also if the page was loaded again before anybody answered.
    this.log = log.map((entry) =>
      entry.reply || entry.failed ? entry : { ...entry, failed: "The page was loaded again before an answer came." },
    );
    this.#nextEntry = 1 + Math.max(0, ...log.map((entry) => entry.id));
    this.#history = [...history];
    this.#language = transcript
      .filter(({ who }) => who === "visitor")
      .reduce((known, { text }) => languageOf(text) ?? known, null);
  }

  #onDelta(text) {
    const turn = this.#turn;
    // What a guide says before its first tool call is a guess about the result.
    if (!turn || turn.abort.signal.aborted || (turn.steps < 2 && !turn.settled)) return;
    turn.written += text;
    if (isCall(turn.written)) return;
    if (!areReady()) {
      turn.isWaiting ??= whenReady().then(() => {
        turn.isWaiting = null;
        if (turn === this.#turn) this.#onDelta("");
      });
      return;
    }
    const whole = captionOf(completeSentences(plainText(turn.written)), turn.words);
    if (!whole || whole === turn.shown || !this.#mayStand(whole, turn)) return;
    turn.shown = whole;
    turn.onCaption(this.#guarded(whole, turn), { final: false });
  }

  // --- Every model call ---------------------------------------------------------------------

  async #call(llm, call, { isTop, stopped }) {
    if (call.aside)
      return this.#ask(call.through?.(llm) ?? llm, call, {
        messages: call.messages,
        tools: [],
        quiet: true,
        turn: null,
        ...call.aside,
      });
    const {
      agent = "",
      network = "",
      origin = "",
      isTopFrontMan = false,
    } = llm.trace?.spans.get(call.parentSpan) || {};
    const ask = (messages, tools, more) =>
      this.#ask(llm, call, { messages, tools, agent, network, origin, stopped, ...more });
    const news = newReport(call.messages),
      turn = this.#turn;
    if (!turn || isStopped(turn)) throw new DOMException("This message is over", "AbortError");
    if (!isTop && turn.isDown) throw isDown(turn); // it has just failed another desk
    if (!isTop)
      return this.#askDesk(
        {
          messages: forOurPage(call.messages),
          tools: (call.tools ?? []).filter((tool) => tool.function.name !== DRAWS),
        },
        ask,
        news,
      );

    if (news) {
      turn.told.push({ text: news.text, minor: news.more, isSeen: news.isSeen });
      turn.settled ||= !news.more;
    }
    // A specialist with a report is done. Another model call would only repeat it.
    if (news && !isTopFrontMan) return finished(news.text);
    // The desks could not even try. That is no fault of theirs, and the visitor should know whose it is.
    if (isTopFrontMan && turn.broken && !turn.answered.size) throw turn.broken;
    if (isTopFrontMan) this.#nextStep(turn, agent, call.messages);
    if (isTopFrontMan && turn.agreed && turn.steps === 1)
      return { ...finished(""), toolCalls: this.#agreedCalls(turn.agreed, call.tools), finishReason: "tool_calls" };
    // They meant another site for a link slot. The same call goes out again, and asks which one.
    const again = isTopFrontMan && call.tools?.find((tool) => tool.function.name === turn.again);
    turn.again = null;
    if (again)
      return this.#prepared(
        { ...finished(""), toolCalls: [callOf(again, { request: turn.words })], finishReason: "tool_calls" },
        this.#describe([again]),
      );

    const { offered, last } = this.#offered(call, agent, isTopFrontMan && turn.settled);
    const tools = this.#describe(offered);
    const insists = (said) => (last ? null : this.#insistsOn(agent, call, tools, said));
    const only = tools.length === 1 && insists();
    if (only) return this.#prepared({ ...finished(""), toolCalls: [only], finishReason: "tool_calls" }, tools);
    if (isTopFrontMan && turn.isDown) throw isDown(turn); // what code has brought is there, and nobody waits for more
    // What an action, a desk or the page itself has for the visitor is the answer, word for word.
    // A model would only repeat it, and nobody should wait for that.
    const report = inBrief(turn);
    if (isTopFrontMan && last && report.text) {
      const said = await this.#inTheirLanguage(report, { ask, turn });
      return finished(turn.besides ? await this.#withAnswer(said, turn.besides, { call, agent, ask, turn }) : said);
    }

    const messages = tidy(this.#withContext(call, agent), alreadyTold);
    const sooner = this.#options.whenSlow[agent]?.();
    const once = async () => {
      const said = await ask(messages, tools, {
        brief: isTopFrontMan ? CAPTION : 0,
        within: sooner ? AbortSignal.timeout(sooner.after) : null,
      });
      return said && !last ? onlyOffered(said, tools) : said;
    };
    let reply = await once();
    if (!reply) {
      turn.told.push({ text: sooner.say });
      return this.#prepared(
        {
          ...finished(""),
          toolCalls: [
            callOf(
              tools.find(({ function: { name } }) => name === sooner.tool),
              sooner.input,
            ),
          ],
          finishReason: "tool_calls",
        },
        tools,
      );
    }
    if (!reply.content.trim() && !reply.toolCalls.length) reply = (await once()) ?? reply; // small ones now and then say nothing
    // Some want the same tool again although they have its result. Without tools they answer.
    if (isTopFrontMan && last && reply.toolCalls.length && !reply.content.trim())
      reply = await ask(inPlainText(messages), [], { brief: CAPTION });

    const missing = !reply.toolCalls.length && insists(reply.content);
    if (missing) return this.#prepared({ ...reply, content: "", toolCalls: [missing] }, tools);
    if (!isTopFrontMan) return this.#prepared(reply, tools);
    // One that would rather talk than go on to another desk says nothing new.
    if (!reply.toolCalls.length && report.text) return finished(await this.#inTheirLanguage(report, { ask, turn }));
    if (last || !reply.toolCalls.length)
      return { ...reply, content: await this.#lastWord(reply.content, { ask, turn }), toolCalls: [] };
    return this.#prepared({ ...reply, toolCalls: oncePerStep(reply.toolCalls) }, tools);
  }

  // The agent of a desk, ours or another site's. A small model answers without looking anything
  // up, or looks for "knee" when it was asked about kneeling. Then its tool gets the request itself.
  // A field called "about", as our desks have it, always gets the request as well. And what its site
  // shares as a whole, such as a list, is read before any model has to ask for it.
  async #askDesk({ messages, tools }, ask, news) {
    const itself = withTheRequest(messages, tools);
    const lookUp = (reply) => ({ ...reply, content: "", toolCalls: [itself] });
    if (news)
      return itself && !referencesIn(news.text).length
        ? lookUp({ ...finished(""), finishReason: "tool_calls" })
        : finished(news.text);
    if (itself?.function.arguments === "{}") return lookUp({ ...finished(""), finishReason: "tool_calls" });
    const reply = await ask(messages, tools);
    const isGuess = !reply.toolCalls.length && !toolsUsed(messages).used.size && !referencesIn(reply.content).length;
    return itself && isGuess
      ? lookUp(reply)
      : { ...reply, toolCalls: reply.toolCalls.map((one) => withTheRequestAdded(one, messages, tools)) };
  }

  // The visitor has said yes to these words, so they go out as they are, and as long as they are.
  #agreedCalls(requests, tools = []) {
    return requests.map(({ tool, request }) =>
      callOf(
        tools.find((one) => one.function.name === tool),
        { request },
      ),
    );
  }

  #nextStep(turn, agent, messages) {
    Object.assign(turn, { agent, steps: turn.steps + 1, written: "" });
    if (turn.agreed) {
      inTheirOrder(turn);
      turn.settled = true; // after the replies there is nothing left to do
      return;
    }
    const { known, besides } = this.#options,
      isFirst = turn.steps === 1;
    const own = isFirst ? known[agent]?.() : turn.steps === 2 && besides[agent]?.(toolsUsed(messages).used);
    if (own?.ask) turn.besides = own;
    if (!own || own.ask) return;
    const { text, site } = own.text ? own : { text: own };
    this.#tellNoReply(site, text);
    if (!isFirst) turn.told.at(-1).brief = startOf(text);
    turn.settled = true;
  }

  // What was said of the first thing in a message, and the AI's answer to the question that came with it.
  async #withAnswer(said, { ask: question, orElse }, { call, agent, ask, turn }) {
    const start = startOf(said, 1);
    await whenReady();
    turn.onCaption(this.#guarded(start, turn), { final: false });
    const messages = this.#withContext({ messages: [call.messages[0], { role: "user", content: question }] }, agent);
    const reply = await ask(messages, [], { brief: CAPTION, quiet: true }).catch((error) => {
      if (turn.abort.signal.aborted) throw error; // they stopped it, or our free AI gave out: see #checkRoute
      return null;
    });
    // It is checked like any answer. That the visitor has been told of their goals makes no word of it right.
    const alone = { ...turn, words: question, told: [], onCaption: () => {} };
    return joined([start, (reply && (await this.#lastWord(reply.content, { ask, turn: alone }))) || orElse]);
  }

  // One request to the model, and in the log what it took. Returns its repaired reply. With
  // `brief` it is cut off as soon as it has a caption of so many sentences. The runtime can't send
  // max_tokens, and a limit on tokens would leave nothing over from a model that thinks first.
  // With `within`, a signal, it returns null when that comes first. `stopped` is one that ends it with an
  // error: nobody waits any more for the site whose agent asks. Without a `turn` it is no part of one. `job` says what it is
  // for when the visitor doesn't get to read the reply as an answer: "aside" or "translation".
  async #ask(
    llm,
    call,
    {
      messages,
      tools,
      agent,
      network,
      origin,
      job = null,
      stopped = null,
      brief = 0,
      quiet = false,
      within = null,
      turn = this.#turn,
    },
  ) {
    const size = JSON.stringify({ model: call.model, messages, tools }).length,
      own = this.keys.current;
    const spent = stopped && isSomebodyElses(this.#siteAt(origin)) ? this.#spend(turn, origin, size) : null;
    // A copy of the messages: the runtime adds what its tools bring to its own list, and that didn't go out.
    const entry = this.#write({
      kind: "model",
      to: hostOf(llm.baseUrl),
      by: own && { name: own.name, local: own.local },
      agent,
      ...(job && { job }),
      network,
      site: origin,
      model: call.model,
      what: [...messages],
      tools: tools.map((tool) => tool.function.name),
      size,
    });
    const isWaitedFor = !job && !call.aside;
    const started = performance.now();
    const enough = new AbortController(),
      silence = new AbortController();
    const silent = setTimeout(
      () => silence.abort(new DOMException("Nothing came from the AI", "TimeoutError")),
      own?.local ? SILENCE_ON_THIS_COMPUTER : SILENCE,
    );
    const stops = [call.signal, turn?.abort.signal, stopped, within, silence.signal].filter(Boolean);
    let written = "";
    const onContentDelta = (text) => {
      written += text;
      if (!quiet) call.onContentDelta?.(text);
      if (brief && !isCall(written) && isFull(plainText(written), turn?.words, brief))
        enough.abort(new DOMException("The caption is whole", "AbortError"));
      if (spent) spent.size += text.length;
      if (spent && written.length > WORTH.reply)
        enough.abort(new DOMException("Nobody would read more of it", "AbortError"));
    };
    try {
      const reply = await withSignOfLife(llm, () => clearTimeout(silent))
        .chat({ ...call, messages, tools, onContentDelta, signal: anySignal([...stops, enough.signal]) })
        .catch((error) => {
          if (!enough.signal.aborted || stops.some((signal) => signal.aborted)) throw error;
          return { content: written, toolCalls: [], finishReason: "length", usage: null, model: call.model };
        })
        .finally(() => clearTimeout(silent));
      entry.ms = Math.round(performance.now() - started);
      this.#checkRoute(call.parentSpan, reply, turn);
      if (isWaitedFor) this.#answers(true);
      const repaired = repairReply(reply, tools);
      entry.reply = {
        text: reply.content,
        calls: repaired.toolCalls.map((one) => ({ name: one.function.name, arguments: one.function.arguments })),
      };
      entry.usage = reply.usage;
      this.emit("answered", {});
      return repaired;
    } catch (error) {
      entry.ms ??= Math.round(performance.now() - started);
      // Whoever ends a request says nothing about the AI. A notice of our relay does, and it ends the turn itself.
      const isEnded = stops.some((one) => one !== silence.signal && one.aborted);
      if (isWaitedFor && (error instanceof PlainFailure || !isEnded)) this.#answers(false);
      const isTooSlow = within?.aborted && !turn?.abort.signal.aborted;
      if (isTooSlow || stopped?.aborted) entry.failed = "It took too long, so nobody waited for it.";
      if (isTooSlow) return null;
      if (stopped?.aborted) throw error;
      const failure = plainFailure(error, { local: this.keys.current?.local, free: this.mode === "free" });
      entry.failed = isStopped(turn) ? "It was stopped before it had answered." : failure.message;
      if (turn) turn.broken = failure;
      throw error;
    }
  }

  // Counts what the agents of somebody else's website take in this turn, and says no when it is more than a question
  // is worth. Then that website has had its chance, and the visitor hears why there is no answer.
  #spend(turn, host, size) {
    const spent = turn.spent.get(host) ?? { calls: 0, size: 0, isTooMuch: false };
    turn.spent.set(host, spent);
    spent.calls += 1;
    spent.size += size;
    spent.isTooMuch ||= spent.calls > WORTH.calls || spent.size > WORTH.size;
    if (spent.isTooMuch) throw new Error(TOO_MUCH);
    return spent;
  }

  // Whether the guide's own words can be shown: nothing it may never say, and in the visitor's
  // language. That somebody should call for help is always shown: the guide may see a sign that
  // urgent.js has no phrase for.
  #mayStand(caption, turn) {
    if (this.#instead(caption, turn)) return false;
    return callsForHelp(caption) || !isForeign(this.language) || !isEnglish(withoutQuotes(caption));
  }

  // Whether somebody who told of a numb foot hears from nobody but an AI: see guard/alone.js. An answer with
  // goals, a desk or a figure in it stands, and so does one after the notice about urgent signs.
  #leavesAlone(said, turn) {
    return turn.isWarned || turn.told.length || referencesIn(said).length ? null : leavesAlone(said, turn.words);
  }

  // What the site says instead of these words, or null when they may stand. That somebody should call
  // for help is never lost with the rest.
  #instead(said, turn) {
    const insteadOf = (text) => {
      const isStruck = (kind) =>
        this.#guarded(text, turn).some((part) => part.type === "struck" && (!kind || part.why === why[kind]));
      return this.#options.instead[turn.agent]?.(text, { isStruck }) ?? null;
    };
    const [instead, calls] = [insteadOf(said), sentencesOf(said).filter(callsForHelp)];
    if (!instead && this.#leavesAlone(said, turn) === "judged") return notHarmless(this.#language?.code);
    if (!instead || !calls.length || callsForHelp(instead)) return instead;
    const fine = calls.filter((sentence) => !insteadOf(sentence));
    return fine.length ? joined([instead, ...fine]) : notHarmless(this.#language?.code);
  }

  // The guide's own words, as a caption, or what the site says instead.
  async #lastWord(content, { ask, turn }) {
    const said = isCall(content) ? "" : captionOf(content, turn.words);
    await fetchChecks(said); // "Answer me in French, please."
    await whenReady();
    if (said && this.#mayStand(said, turn))
      return this.#leavesAlone(said, turn) ? joined([said, notHarmless(this.#language?.code)]) : said;
    const instead = this.#instead(said, turn);
    const entry =
      instead && this.log.findLast(({ kind, reply }) => kind === "model" && reply?.text && !reply.calls.length);
    if (entry) entry.isUnsaid = true; // the visitor never gets to read it
    return this.#inTheirLanguage({ text: instead ?? said }, { ask, turn });
  }

  // A text of our own in the visitor's language. What is English in it stands there until the translation
  // has come. What the page shows anyway is not worth the wait.
  async #inTheirLanguage({ text, isSeen = false, leads = [] }, { ask, turn }) {
    const open = !isSeen && isForeign(this.language) && toTranslate(text, leads);
    if (!open) return text;
    await whenReady();
    turn.onCaption(this.#guarded(text, turn), { final: false });
    const translated = await this.#translate(open, ask);
    return translated ? joined([open.head, translated, open.tail]) : text;
  }

  // Puts what toTranslate() found into the visitor's language, or returns null when that did not work. It
  // is a conversation of its own, because small models lose a reference or the language in a longer one.
  async #translate(open, ask) {
    const { english, marks } = open,
      { name, code } = this.language;
    const you = YOU[code] ? `, and say "${YOU[code]}" for "you"` : "";
    const request = `Translate this into ${name}${you}. Leave everything in square brackets as it is. Answer with the translation only.\n\n${english}`;
    const long = sentencesOf(english).length;
    const reply = await ask(
      [
        { role: "system", content: TRANSLATOR },
        { role: "user", content: request },
      ],
      [],
      { brief: long, quiet: true, job: "translation", within: AbortSignal.timeout(TRANSLATION_LIMIT) },
    );
    const content = reply?.content ?? "";
    if (!marks.every((_, i) => content.includes(`[${i + 1}]`))) return null;
    // Some models add something of their own in brackets, such as "[link to the evidence]".
    const [whole, original] = [captionOf(withMarks(plainText(content), open), "", long), withMarks(english, open)];
    const isWhole = whole.length >= original.length * (DENSE.test(whole) ? 0.2 : 0.5);
    return isWhole &&
      isTranslationOf(whole, original) &&
      hasTheSameNumbers(withoutQuotes(whole), withoutQuotes(original))
      ? whole
      : null;
  }

  // The tool call the site insists on when an agent skipped it, or null.
  #insistsOn(agent, { messages }, tools, said = "") {
    const wanted = this.#options.insist[agent]?.(toolsUsed(messages).used, said);
    const tool = wanted && tools.find((one) => one.function.name === wanted.tool);
    return tool ? callOf(tool, wanted.input) : null;
  }

  // Our relay answers with a notice instead of a refusal when it can't use a model.
  #checkRoute(parentSpan, reply, turn) {
    const route = this.#routes.get(parentSpan) || "";
    if (!route.startsWith("relay-")) return;
    const state = route.slice("relay-".length);
    if (state === "used-up") this.#emptyOn = today();
    const failure = new PlainFailure(route, plainText(reply.content));
    this.emit("relay", { state, message: failure.message, mode: this.mode });
    if (turn && !turn.isOver) {
      turn.failure = failure;
      turn.abort.abort(new DOMException("The free allowance did not answer", "AbortError"));
    }
    throw failure;
  }

  // What an agent may use for its next step, and whether that is its last word. Then the list
  // still holds what it has used, because some providers refuse the request without it.
  #offered({ tools = [], messages }, agent, settled) {
    const { used, done } = toolsUsed(messages);
    const pick = (names) => tools.filter((tool) => names.has(tool.function.name));
    const names = tools.map((tool) => tool.function.name).filter((name) => !done.has(name));
    const kept = settled ? [] : (this.#options.offer[agent]?.(names, used) ?? names);
    return kept.length ? { offered: pick(new Set(kept)), last: false } : { offered: pick(used), last: true };
  }

  // The calls that go out. A request to another site is what the site makes of the AI's words (see requests), and
  // one that it makes without them is ours: see #askPartner. Without a request nobody is asked.
  #prepared(reply, tools) {
    const partners = new Set(
      tools
        .filter((tool) => tool.function.parameters?.properties?.request?.maxLength)
        .map((tool) => tool.function.name),
    );
    const isReady = ({ function: call }) => {
      if (!partners.has(call.name)) return true;
      const word = this.#options.requests[call.name],
        theirs = inSight(JSON.parse(call.arguments).request);
      const request = word ? inSight(word(theirs)) : theirs;
      if (word && request === inSight(word(""))) this.#turn?.ours.add(request);
      call.arguments = JSON.stringify({ request });
      return request !== "";
    };
    const { toolCalls } = onlyOffered(reply, tools);
    return { ...reply, toolCalls: toolCalls.filter(isReady) };
  }

  // The runtime can only say "hand off to the X network". The site knows what X is for.
  #describe(tools) {
    const { toolNotes } = this.#options;
    return tools.map((tool) => {
      const note = toolNotes[tool.function.name];
      if (!note) return tool;
      const parameters = {
        type: "object",
        properties: {
          request: {
            type: "string",
            maxLength: LONGEST_REQUEST,
            description: "What you want to know, in one short English sentence.",
          },
        },
        required: ["request"],
      };
      return { ...tool, function: { ...tool.function, description: note, parameters } };
    });
  }

  // Adds what the agent should know about the page as it is now.
  #withContext({ messages }, agent) {
    const at = messages.findLastIndex((message) => message.role === "user");
    const context = at < 0 ? null : this.#options.context[agent]?.(messages[at].content);
    if (!context) return messages;
    const { state = "", message } = typeof context === "string" ? { message: context } : context;
    const told = [...messages];
    told[at] = { ...told[at], content: message };
    if (state) told[0] = { ...told[0], content: `${told[0].content}\n\n${state}` };
    return told;
  }

  /**
   * Who pays for the AI that is on, which one it is, and what this visit has taken from it so far, in the
   * language with this code. With `left` it also says how much of the day's share everybody has left, and
   * asks our relay for that. When it is the answer to a message it waits for the listener, whose reply counts, too.
   * `now` is for the settings, which show it at any time.
   */
  async aboutTheAi(code = this.language?.code, { left = false, now = false } = {}) {
    if (!now) await this.#listening?.wait();
    const own = this.keys.current,
      isOurs = !own && (this.mode === "free" || this.isUsedUp);
    const ai = own
      ? { model: own.model, by: own }
      : isOurs && { model: this.#engine?.top.network.config.llm_config?.model_name, by: null };
    const [{ sayWhichAi }, share] = await Promise.all([
      import("./which-ai.js"),
      isOurs && this.isUsedUp ? 0 : isOurs && left ? this.#left() : null,
    ]);
    return sayWhichAi(code, { ai, log: this.log, left: share });
  }

  // How many percent of the day's share are left for everybody, or null when the relay doesn't say.
  async #left() {
    try {
      const reply = await fetch(`${this.#manifest.llm_router.base_url}/allowance`, {
        credentials: "omit",
        signal: AbortSignal.timeout(TIME_FOR_THE_SHARE),
      });
      const { percent_left: left = null } = await reply.json();
      if (left === 0) {
        // so nobody has to send a message to find out
        this.#emptyOn = today();
        this.emit("change", { mode: this.mode });
      }
      return left;
    } catch {
      // it is no reason to say nothing about the rest
      return null;
    }
  }

  // --- Other sites ----------------------------------------------------------------------------

  // Whatever goes out stands in the log. The first of it is the sign for the listener to ask, too.
  #write(entry) {
    const full = { id: this.#nextEntry, at: new Date().toISOString(), ...entry };
    this.#nextEntry += 1;
    this.log.push(full);
    this.emit("sent", full);
    this.#turn?.listening?.begin(entry.kind === "model" ? AFTER_THE_GUIDE : 0);
    return full;
  }

  /**
   * Puts into the log what the page itself asks another website, by code, once the visitor has said yes. What came
   * back goes into the `reply` of the entry that this returns, as { text, shown }, and what went wrong into `failed`.
   */
  notes(site, request) {
    const bridge = this.#options.bridgeOf(site);
    return this.#write({
      kind: "partner",
      to: site.host,
      site: site.name,
      whose: site.kind,
      url: site.url,
      what: request,
      size: request.length,
      byCode: "alone",
      ...(bridge && { from: bridgeAt(bridge.address) }),
    });
  }

  // Who sits at a host. `hint` is the address of a network there, or its name as a tool.
  #siteAt(host, hint) {
    return { host, ...this.#options.siteOf(host, hint) };
  }

  // A question for the visitor, but not before the listener has had its moment, either. Whom to call comes first.
  async #askThem(question) {
    const turn = this.#turn;
    await turn?.listening?.wait();
    return isStopped(turn) ? "decline" : this.askVisitor({ ...question, signal: turn?.abort.signal });
  }

  /**
   * The one gate for everything that agents send to another site. The visitor reads each letter before it goes, here or
   * in an offer of the page (askSites), and a yes is for exactly these words. What an AI has written never goes to
   * somebody else's website at all.
   */
  async #askPartner({ kind, peerOrigin, requestText, peerLabel }) {
    const turn = this.#turn;
    if (kind !== "network" || !turn || isStopped(turn)) return "decline"; // an agent may still be at it when its message is over
    const allowed = (this.#manifest?.allowed_peers || []).some((origin) => hostOf(origin) === peerOrigin);
    if (!allowed) return "decline";
    const site = this.#siteAt(peerOrigin, peerLabel);
    const isAgreed = Boolean(turn.agreed?.some(({ host, request }) => host === peerOrigin && request === requestText));
    if (isSomebodyElses(site) && !turn.ours.has(requestText) && !isAgreed) return "decline";
    turn.asked = true;
    this.emit("ask-partner", { site: { ...site, name: shortOf(site) }, request: requestText, remembered: isAgreed });
    const why = turn.told.at(-1)?.why;
    const decision = isAgreed
      ? "allow"
      : await this.#askThem({ kind: "partner", site, request: requestText, ...(why && { why }) });
    if (decision !== "allow") {
      const another = decision === "another" && turn.slot !== null;
      turn.declined = !another;
      this.emit("partner-reply", {
        site,
        request: requestText,
        declined: true,
        another,
        refs: [],
        parts: [],
        shown: [],
      });
      const { tell } = await this.#show({
        site,
        request: requestText,
        refs: [],
        text: "",
        failed: false,
        declined: true,
        another,
      });
      if (another) turn.again = turn.slot;
      else this.#tellNoReply(site, tell || `Nothing was sent to ${lower(shortOf(site))}.`);
      return "decline";
    }
    const entry = this.#write({
      kind: "partner",
      to: peerOrigin,
      site: site.name,
      whose: site.kind,
      url: site.url,
      what: requestText,
      size: requestText.length,
    });
    turn.sent.push(entry);
    return "allow"; // never "always": the runtime would then stop asking here
  }

  // What there is to say of a site without a reply. Nobody knows what it would have said, so no model may
  // guess. Its page is one tap away.
  #tellNoReply(site, text, request) {
    this.#turn?.told.push({ text, request });
    if (site?.url) this.#turn?.links.set(shortOf(site), site.url);
  }

  async #linkFor(slot, ask) {
    const { linkFor, linkHint } = this.#options;
    if (this.#turn) this.#turn.slot = slot;
    const known = await linkFor(slot, { asked: false });
    if (known) return known;
    const decision = await ask(() => this.#askThem({ kind: "hospital", site: null, request: linkHint(slot) }));
    const picked = decision === "allow" ? await linkFor(slot, { asked: true }) : null;
    if (picked) return picked;
    if (this.#turn) this.#turn.asked = true;
    const { tell } = await this.#show({ site: null, request: "", refs: [], text: "", failed: false, declined: true });
    this.#tellNoReply(null, tell || "Nothing was picked, so nobody was asked.");
    return null;
  }

  // What the agent of another site has sent, or the error that kept it from it. Returns { text, failed } for the one
  // of ours that asked. Of our own desks the AI is the part that fails. Then they are asked over their bridge, once.
  async #partnerReply({ url, origin, file = null, request, text, error = null }) {
    const turn = this.#turn,
      site = this.#siteAt(hostOf(origin), url);
    const reply = await this.#read({ site, request, text, error });
    const isForCode = turn && request && !reply.shown.length && this.#options.bridgeOf(site);
    // Nobody waits for an AI any more, or our free one has given out, and code asks everybody who is left.
    if (turn?.isOver || (isForCode && turn.failure)) return { text: "", failed: true };
    if (turn?.abort.signal.aborted) return this.#takeIn(reply, { file });
    if (isForCode && error) turn.isDown = true;
    const again = isForCode && (await this.#read(await this.#overBridge(site, request, turn)));
    // An AI that said the same did well: there is nothing on this.
    if (!again || again.failed || again.readable === reply.readable) return this.#takeIn(reply, { file });
    return this.#takeIn(again, { byCode: "instead" });
  }

  // Asks a site over its bridge, and returns what #read() wants to know.
  async #overBridge(site, request, { abort: { signal }, tried }) {
    const reply = { site, request, text: "", error: null };
    try {
      reply.text = (
        await askBridge({ ...this.#options.bridgeOf(site), label: site.name, args: { about: request }, signal })
      ).report;
      if (!reply.text) throw new Error("The site has sent something else than a report.");
    } catch (error) {
      signal.throwIfAborted();
      reply.error = error;
    }
    tried.add(request);
    return reply;
  }

  // Shows what a reply stands for, and finds out how much of it counts.
  async #read({ site, request, text, error }) {
    await fetchChecks(text); // the desk may write in another language than the visitor
    await whenReady();
    const isTooMuch = error !== null && Boolean(this.#turn?.spent.get(site.host)?.isTooMuch);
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
  // with the network of its agents.
  #takeIn({ site, request, answer, failed, isTooMuch, shown, readable }, { byCode = null, file = null } = {}) {
    const { told, ...data } = this.#options.guardData();
    const parts = guard(readable, {
      ...onlyFrom(data, shown),
      told: [told, answer.readable].filter(Boolean).join("\n"),
    });
    const isIts = ({ kind, to, what, reply }) =>
      kind === "partner" && to === site.host && (byCode ? what === request : reply === undefined);
    const entry = this.log.findLast(isIts);
    if (entry) {
      delete entry.failed; // the AI did, before code took over
      Object.assign(
        entry,
        { reply: { text: plainText(readable), shown: shown.map(({ ref }) => ref) } },
        failed && { failed: isTooMuch ? TOO_MUCH : "The site did not answer." },
        byCode && { byCode },
        (byCode || file) && { from: byCode ? bridgeAt(this.#options.bridgeOf(site).address) : file },
      );
    }
    this.emit("partner-reply", { site, request, refs: refsIn(readable), parts, shown, failed });
    const name = shortOf(site);
    if (failed) {
      this.#tellNoReply(site, answer.tell || `${name} did not answer.`, request);
      return { text: `${name} did not answer.`, failed };
    }
    this.#turn?.answered.add(request);
    const said = answer.tell
      ? { text: answer.tell, brief: answer.brief, lead: answer.lead }
      : sayDesk(name, { ...answer, shown });
    if (isSomebodyElses(site) && site.url) this.#turn?.links.set(name, site.url);
    else this.#turn?.links.delete(name); // its page was to help while it didn't answer
    this.#turn?.told.push({ ...said, request, why: answer.why, isTheirs: isSomebodyElses(site) });
    return { text: alreadyTold(said.text), failed };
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

  // --- What the agents are doing ----------------------------------------------------------------

  #onTrace({ phase, kind, id, parent, status, ...span }) {
    if (kind === "model_call" && phase === "end") this.#routes.set(parent, span.routeKind || "");
    if (phase !== "start" && phase !== "end") return;
    if (phase === "start" && isStopped(this.#turn)) return; // it won't get far, and what the page has said meanwhile stays
    const state = phase === "start" ? "working" : status === "error" ? "failed" : "done";
    const site = span.origin;
    if (kind === "agent")
      this.emit("step", { id, kind, agent: span.agent, network: span.network, site, state, ms: span.durationMs });
    if (kind === "tool" && String(span.tool).startsWith("website_"))
      this.emit("step", {
        id,
        kind: "action",
        action: span.tool.slice("website_".length),
        site,
        state,
        ms: span.durationMs,
      });
  }
}

const TOO_MUCH = "The site wanted more of the AI than a question is worth.";

// The runtime's client tells only of words. An AI that thinks aloud or begins to call a tool has begun, too. A line that
// starts with a colon, as some routers send while they wait, is no word of an AI.
function withSignOfLife(llm, hasBegun) {
  const client = Object.create(llm),
    reads = new TextDecoder();
  client._readSse = ({ body }, ...more) => {
    const reader = body.getReader();
    const read = async () => {
      const part = await reader.read();
      if (part.value && /^data:/m.test(reads.decode(part.value, { stream: true }))) hasBegun();
      return part;
    };
    return llm._readSse.call(
      client,
      { body: { getReader: () => ({ read, cancel: (why) => reader.cancel(why) }) } },
      ...more,
    );
  };
  return client;
}

// Whether the visitor has stopped this turn. When our free AI gives out it ends in the same way, but then code goes on.
const isStopped = (turn) => turn !== null && !turn.failure && turn.abort.signal.aborted;

// Why nobody asks the AI for anything more in this turn.
const isDown = ({ broken }) => broken ?? new PlainFailure("time");

// A tool call and a reply that no model had to write.
const callOf = (tool, input) => ({
  id: `call_${crypto.randomUUID()}`,
  type: "function",
  function: { name: tool.function.name, arguments: JSON.stringify(fitArguments(input, tool)) },
});
const finished = (content) => ({ content, toolCalls: [], finishReason: "stop", usage: null, model: "" });

// Our relay takes only what says that it is for our page. Our own desks say so.
function forOurPage(messages) {
  const [first, ...others] = messages;
  return first?.role !== "system" || first.content.includes(OUR_PAGE)
    ? messages
    : [{ ...first, content: `${FOR_WHOM}\n\n${first.content}` }, ...others];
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

// What our agents read next time of a message for which somebody else's website was asked: that it was, and
// not what it said.
function withoutStrangers(history, told) {
  if (!told.some(({ isTheirs }) => isTheirs)) return history;
  const content = joined(told.map(({ text, lead = "", isTheirs }) => (isTheirs ? `${lead} …`.trim() : text)));
  return [...history.slice(0, -1), { ...history.at(-1), content }];
}

// The call that gives an agent's one tool the request itself, if the tool needs nothing but a
// text, or nothing at all, and has not had it yet. Null otherwise.
function withTheRequest(messages, tools) {
  const [tool, ...more] = tools;
  const { properties = {}, required = [] } = tool?.function.parameters ?? {};
  const [field, ...others] = required;
  if (tool && !more.length && !Object.keys(properties).length)
    return toolsUsed(messages).used.size ? null : callOf(tool, {});
  if (!field || more.length || others.length || properties[field].type !== "string") return null;
  const call = callOf(tool, { [field]: messages.findLast(({ role }) => role === "user")?.content ?? "" });
  const had = messages.some(({ tool_calls: calls = [] }) =>
    calls?.some(({ function: { arguments: input } }) => input.includes(JSON.parse(call.function.arguments)[field])),
  );
  return had ? null : call;
}

// A search by code finds more with the whole request than with the two words a model made of it.
function withTheRequestAdded(call, messages, tools) {
  const { about: field } =
    tools.find((tool) => tool.function.name === call.function.name)?.function.parameters?.properties ?? {};
  if (!field?.maxLength) return call;
  const input = JSON.parse(call.function.arguments);
  const [request, words] = [messages.findLast(({ role }) => role === "user")?.content ?? "", String(input.about ?? "")];
  const both = words.includes(request) ? words : request.includes(words) ? request : `${request} ${words}`;
  return {
    ...call,
    function: { ...call.function, arguments: JSON.stringify({ ...input, about: both.slice(0, field.maxLength) }) },
  };
}

// An AI can name any tool it has ever read of. Only what it was offered for this step counts.
const onlyOffered = (reply, tools) => ({
  ...reply,
  toolCalls: reply.toolCalls.filter((call) => tools.some((tool) => tool.function.name === call.function.name)),
});

// The page can show one thing at a time.
function oncePerStep(calls) {
  const names = calls.map((call) => call.function.name);
  return calls.filter((call, i) => names.indexOf(call.function.name) === i);
}
