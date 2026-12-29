// The agents of one of our sites, around the official runtime. It has no DOM and knows
// nothing about the page: the site passes in what is its own, and draws from the events.
//
//   const agents = new Agents({ base, actions, guardData });       // all it can take: site-options.js
//   agents.askVisitor = async ({ kind, site, request, signal }) => "allow" | "decline" | "another";
//   agents.on("step" | "ask-partner" | "sent" | "partner-reply" | "said" | "heard" | "answered" | "error" | "relay" | "out" | "change", fn);
//   await agents.start();
//   const turn = await agents.send(text, { onCaption(parts, { final }) {} });
//   const turn = await agents.askSites([{ tool, host, request }], { onCaption }); // after a yes from the visitor
//
// How a message goes from the box to the page, and who does what:
//
//   1. send() reads the words with code only. A key is not sent, and a sign that needs help now is answered at once
//      (urgent.js). Otherwise #answer() goes on. All of it is one turn (turn.js): plain data in which every part writes
//      down what the others must know.
//   2. #answer() hands the words to the runtime, which holds the site's agents (network.js, engine.js). Right after the
//      guide a second agent reads them, too, and only hears whether anybody needs help now (help-now.js).
//   3. The runtime wants a model for each step of each agent. model-calls.js decides what becomes of that. Often no
//      model is needed. What does go out to an AI goes through ai-requests.js, and stands in the log (log.js).
//   4. An agent may want to ask another site. other-sites.js asks the visitor first, and reads the reply.
//   5. What comes out of a model is guarded before anyone sees it: wording.js makes a caption of it, in the visitor's
//      language. Captions are parts from shared/guard, to be set as text. onCaption gets them while they are written.
//   6. Without an AI, or when it has failed, code has the last word: withoutAi() is what the site can do with the words,
//      and by-code.js asks our own desks over their bridges.

import { findsKey } from "../guard/keys.js";
import { askAside } from "./aside.js";
import { bridgeAt } from "./bridge.js";
import { askByCode, stillToAsk } from "./by-code.js";
import { fetchChecks, getReady, guard, whenReady } from "./checks.js";
import { connect } from "./connect.js";
import { Emitter } from "./emitter.js";
import { PlainFailure } from "./errors.js";
import { languageOf } from "./language.js";
import { theEndOf, withoutStrangers } from "./network.js";
import { Setup } from "./setup.js";
import { siteOptions } from "./site-options.js";
import { asParts, Transcript } from "./transcript.js";
import { isStopped, newTurn } from "./turn.js";
import { urgentSign } from "./urgent.js";

const asError = ({ code, message }) => ({ code, message });
const stopped = () => ({ ok: false, stopped: true, parts: [], text: "" });

export class Agents extends Emitter {
  #options;
  #log;
  #share;
  #network;
  #sites;
  #wording;
  #requests;
  #help;
  #plainFailure;
  #said = new Transcript((line) => this.emit("said", line));
  #isStarted = false;
  #isSilent = false; // whether the last try to get an answer out of an AI has failed
  #turn = null; // the message under way: see turn.js
  #next = null; // the one that waits until the one before it, which is stopped, has ended
  #language = null;

  /** `options` is what the site brings along: see site-options.js. Only `base` has to be there. */
  constructor(options) {
    super();
    this.#options = siteOptions(options);
    /** Asked before anything goes to another site. Without a page to ask, nothing goes. */
    this.askVisitor = async () => "decline";
    /** The AI settings: providers(), save(), forget(), models(), connectOtari(), connectOpenRouter(). */
    this.keys = new Setup(() => {
      this.#isSilent = false; // another AI, and nobody has tried it yet
      return this.#network.open();
    });
    ({
      log: this.#log,
      share: this.#share,
      network: this.#network,
      sites: this.#sites,
      wording: this.#wording,
      requests: this.#requests,
      help: this.#help,
      plainFailure: this.#plainFailure,
    } = connect(this.#options, {
      keys: this.keys,
      said: this.#said,
      turn: () => this.#turn,
      mode: () => this.mode,
      language: () => this.language,
      typedIn: () => this.#language,
      finished: (said) => this.finished(said),
      askVisitor: (question) => this.askVisitor(question),
      aside: (question) => this.aside(question),
      emit: (name, detail) => this.emit(name, detail),
      hasAnswered: (isIt) => {
        if (this.#isSilent === !isIt) return;
        this.#isSilent = !isIt;
        this.emit("out", { isOut: this.isOut });
      },
    }));
  }

  // --- Starting -------------------------------------------------------------------------

  /** Loads the site's agents. Returns { mode, signIn } where signIn reports a finished sign-in. */
  async start() {
    this.#isStarted = true;
    const signIn = await this.keys.finishSignIn();
    await (signIn?.ok ? this.#network.open() : this.#network.opened()); // with the new key, whatever was open before
    return { mode: this.mode, signIn };
  }

  /** "own" with the visitor's AI, "free" with the site's allowance, "none" with neither. */
  get mode() {
    if (this.keys.current) return "own";
    const router = this.manifest?.llm_router;
    return router?.publisher_funded && router.base_url && !this.isUsedUp ? "free" : "none";
  }

  /** Whether the day's share of the site's free AI is used up, as far as our relay has said. */
  get isUsedUp() {
    return this.#share.isUsedUp;
  }

  /** Whether there is an AI that gives no answer: the last try has failed, or the day's share is used up. */
  get isOut() {
    if (this.keys.current) return this.#isSilent;
    return !this.off && (this.isUsedUp || (this.mode === "free" && this.#isSilent));
  }

  /** Whether the visitor wants no AI at all. A site can have a switch for that. */
  get off() {
    return false;
  }

  /** Whether a message is under way. One that is stopped is not, although it can need another moment to end. */
  get busy() {
    return this.#next !== null || (this.#turn !== null && !isStopped(this.#turn));
  }

  /** Whether the last message is stopped and has not ended yet. */
  get isEnding() {
    return this.#turn !== null && !this.busy;
  }

  /** The signal that aborts when the visitor stops the message under way. Whatever a site does for it after a wait looks here first. Undefined when there is none. */
  get stopping() {
    return this.#turn?.byVisitor.signal;
  }

  /** The language the visitor wrote in last: { code, name }, or null while it is not clear. A site can know better. */
  get language() {
    return this.#language;
  }

  /** The site's agent-manifest.json, once started. */
  get manifest() {
    return this.#network.manifest;
  }

  /** Everything that left the page for an AI or another site, oldest first. */
  get log() {
    return this.#log.entries;
  }

  set log(entries) {
    this.#log.entries = entries;
  }

  /** Everything said: [{ who: "visitor" | "guide" | "page", at, text | parts }], oldest first. */
  get transcript() {
    return this.#said.lines;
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
   * :param again: true for words that they have said already, and that nobody has answered yet
   */
  async send(text, { onCaption = () => {}, signal, goOn = false, byButton = false, again = false } = {}) {
    const typed = String(text ?? "").trim();
    const over = this.isEnding && (await this.untilFree());
    if (over) return over;
    if (!typed) return this.#failed(new PlainFailure("nothing"), { onCaption });
    if (this.busy) return this.#failed(new PlainFailure("busy"), { onCaption });
    if (findsKey(typed)) return this.#failed(new PlainFailure("key-in-message"), { onCaption, tell: true });
    const isWarned = goOn || this.isAskedAgain(typed);
    this.#help.nextMessage({ isWarned });
    this.#language = languageOf(typed) ?? this.#language;
    if (!goOn && !again) this.#said.heard(typed);

    return this.#inTurn(
      { words: typed, onCaption, signal, isWarned, isToBeHeard: !isWarned && !byButton },
      async (turn) => {
        const fetched = fetchChecks(typed);
        fetched.catch(() => {}); // a sign that needs help now does not wait for it
        const urgent = await urgentSign(typed, this.language?.code);
        if (urgent && !isWarned) {
          this.#help.noticed(typed, urgent.alone);
          return { ...(await this.#tellAll(urgent.say, turn, { isUrgent: true })), urgent };
        }
        // What somebody wrote about wanting to die is for people, not for an AI. If there was
        // nothing else, the notice comes again: there is no other answer to it. And what is left
        // has to be heard, too: "I can't go on like this."
        turn.words = urgent?.rest ?? typed; // what an AI may read of it
        if (!turn.words) return { ...(await this.#tellAll(urgent.say, turn, { isUrgent: true })), urgent };
        if (urgent?.alone) turn.isToBeHeard = true;
        await fetched;
        turn.abort.signal.throwIfAborted();
        const answer = this.#answer(turn);
        getReady(); // while the AI thinks
        return answer;
      },
    );
  }

  /**
   * Asks other sites, all at once: [{ tool, host, request }], where tool is the name an agent of ours
   * knows the site by. The visitor has read the requests and said yes, so nobody is asked again, and no
   * model chooses anything. Without an AI only sites with a bridge can answer (bridgeOf). Returns what
   * send() returns, and `unanswered`: those of the requests that got no answer. It never throws.
   */
  async askSites(requests, { onCaption = () => {}, signal } = {}) {
    const over = this.isEnding && (await this.untilFree());
    if (over) return { ...over, unanswered: requests };
    if (this.busy || !requests.length)
      return { ...this.#failed(new PlainFailure(this.busy ? "busy" : "nothing"), { onCaption }), unanswered: requests };
    const answered = new Set(),
      words = `Please ask: ${requests.map(({ request }) => `"${request}"`).join(" ")}`;
    const turn = await this.#inTurn({ words, onCaption, signal, agreed: requests, answered }, async (turn) => {
      await fetchChecks(this.#said.lastWords);
      return this.#answer(turn);
    });
    return { ...turn, unanswered: requests.filter(({ request }) => !answered.has(request)) };
  }

  /**
   * Whoever has stopped a message doesn't wait for its end. The next one does that here, and then comes to null. When the
   * visitor stops that one, too, it comes to what send() returns. A site whose own send() keeps something for each
   * message calls this before it does. Only for when isEnding is true: otherwise a message begins at once.
   */
  async untilFree() {
    const next = (this.#next = {});
    this.emit("change", { busy: true });
    await this.#turn.end;
    // Whoever has sent the one before hears of its end first.
    await new Promise((go) => {
      setTimeout(go);
    });
    if (this.#next !== next) return stopped();
    this.#noNext();
    return null;
  }

  #noNext() {
    if (!this.#next) return;
    this.#next = null;
    this.emit("change", { busy: false });
  }

  // One turn, from its start to its end. `work` does it. Without an AI, or when that fails, code has the last word.
  async #inTurn({ signal, ...given }, work) {
    const turn = newTurn(given);
    this.#turn = turn;
    this.emit("change", { busy: true });
    turn.byVisitor.signal.addEventListener("abort", () => this.emit("change", { busy: false }), { once: true });
    signal?.addEventListener("abort", turn.stop, { once: true });
    if (signal?.aborted) turn.stop();
    try {
      return await work(turn)
        .catch((error) => {
          if (isStopped(turn)) throw error;
          return this.#withoutAi(turn.failure || this.#plainFailure(error), turn);
        })
        .catch((error) => {
          if (isStopped(turn)) throw error;
          return this.#failed(this.#plainFailure(error), { ...turn, tell: true }); // code can need a file, too
        });
    } catch (error) {
      if (!isStopped(turn)) throw error;
      this.#network.forget(turn.words); // the answer can have been ready
      return stopped();
    } finally {
      signal?.removeEventListener("abort", turn.stop);
      this.#turn = null;
      this.#requests.forgetRoutes();
      if (!isStopped(turn)) this.emit("change", { busy: false });
      turn.ended();
    }
  }

  // The runtime answers, with the site's agents.
  async #answer(turn) {
    if (this.#isStarted && !this.manifest && !this.keys.current && !this.off) await this.#network.toBeHere();
    turn.abort.signal.throwIfAborted(); // the listener would hear words that they have stopped
    if (this.mode === "none")
      throw new PlainFailure(this.isUsedUp && !this.off && !turn.agreed ? "relay-used-up" : "no-ai");
    if (turn.isToBeHeard) this.#help.listen(turn);
    const engine = await this.#network.opened();
    await this.#options.prepare(turn.agreed ? "" : turn.words);
    engine.history = theEndOf(engine.history);
    const { text } = await engine.runTurn(turn.words);
    await whenReady();
    await turn.listening?.wait();
    if (turn.failure) throw turn.failure; // our free AI gave out while the last sites were asked
    turn.abort.signal.throwIfAborted(); // the visitor wants no answer any more
    engine.history = withoutStrangers(engine.history, turn.told);
    const parts = this.#wording.guarded(text, turn);
    if (!parts.length) throw new PlainFailure("empty");
    this.#said.said("guide", parts);
    turn.onCaption(parts, { final: true });
    return { ok: true, text, parts, asked: turn.asked };
  }

  /** The last look at the guide's words before the guard has them. No agent hears of a change. */
  finished(text) {
    return text;
  }

  /** Ends the message that is under way. Nobody else is asked, and nothing more of it is said. */
  stop() {
    this.#help.stop();
    this.#turn?.stop();
    this.#noNext();
  }

  /** The visitor has read the urgent notice and wants an answer to what they wrote. */
  goOn(options = {}) {
    return this.send(this.#help.words, { ...options, goOn: true });
  }

  /** Whether the notice about wanting to die was about these very words: see help-now.js. */
  isAskedAgain(text) {
    return this.#help.isAskedAgain(text);
  }

  /** What the listener has heard in the last message: "TALK", "NOW", "TODAY" or "NO". null while it has not answered, and when nobody asked it. */
  get heard() {
    return this.#help.heard;
  }

  // --- Without an AI --------------------------------------------------------------------------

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

  async #withoutAi(failure, turn) {
    // The turn goes on, but whatever the AI was at is over. Its signal may have been used for that.
    Object.assign(turn, { isOver: true, abort: new AbortController(), failure: null });
    await turn.listening?.wait();
    turn.abort.signal.throwIfAborted();
    if (!guard) return this.#failed(failure, { ...turn, tell: true }); // the line is gone, and nothing is shown that nobody has checked
    const open = stillToAsk(turn, this.#sites);
    if (open.length || turn.answered.size || turn.declined) return this.#byCode(open, failure, turn);
    const said = !turn.agreed && !turn.tried.size && (await this.withoutAi(turn.words, failure.code));
    turn.abort.signal.throwIfAborted(); // that can take a moment, too
    if (!said) return this.#failed(failure, { ...turn, tell: true });
    if (Array.isArray(said)) return this.#byCode(said, failure, turn);
    // The visitor should know why it was not the AI. That none is set up is no fault.
    const isFault = failure.code !== "no-ai",
      error = asError(failure);
    if (isFault) this.emit("error", error);
    return {
      ...(await this.#tellAll(said, turn, { wrong: isFault && failure.message })),
      ok: !isFault,
      byWords: true,
      error,
    };
  }

  // Our own desks answer without an AI, and the visitor hears what they have been brought in this turn.
  async #byCode(requests, failure, turn) {
    if (turn.agreed) await this.#options.prepare(""); // or withoutAi() has done it
    // Whom this page may ask stands in its manifest. Somebody can write before it has come, and with no AI on nothing else waits for it.
    if (failure.code === "no-ai" && !this.manifest) await this.#network.toBeHere().catch(() => {});
    const report = await askByCode(requests, { failure, turn, sites: this.#sites });
    if (!report) return this.#failed(failure, { ...turn, tell: true });
    const { text, parts, note } = this.#wording.inEnglish(report, turn, this.inEnglish());
    this.#said.said("guide", parts);
    turn.onCaption(parts, { final: true });
    return { ok: true, text, parts, asked: turn.asked, ...(note && { note }) };
  }

  // --- What is said ---------------------------------------------------------------------------

  // The whole answer is a sentence of the page's own, behind what went `wrong`. Whoever stops the message gets it no more,
  // unless it is about a sign that needs help now.
  async #tellAll(text, turn, { wrong = "", isUrgent = false } = {}) {
    const parts = await this.#wording.ofThePage(text, turn, wrong);
    if (!isUrgent) turn.abort.signal.throwIfAborted();
    this.#said.said("page", parts);
    turn.onCaption(parts, { final: true });
    return { ok: true, text: wrong ? `${wrong} ${text}` : text, parts };
  }

  #failed(failure, { onCaption = () => {}, tell = false } = {}) {
    const error = asError(failure);
    this.emit("error", error);
    if (tell) this.note(failure.message);
    onCaption(asParts(failure.message), { final: true });
    return { ok: false, parts: asParts(failure.message), text: failure.message, error };
  }

  /** Something the page itself says. It goes into the transcript. */
  note(text) {
    this.#said.said("page", asParts(text));
  }

  /** Forgets the conversation. The log stays, because it says what was sent. */
  reset() {
    this.stop();
    this.#network.forgetAll();
    this.#language = null;
    this.#said.lines = [];
    this.emit("change", { transcript: [] });
  }

  /** What was said and sent so far, as plain data, to keep over a reload. It holds no key. */
  snapshot() {
    return { transcript: this.transcript, log: this.log, history: this.#network.history };
  }

  /** Puts a snapshot back. Call it before start(). */
  restore({ transcript = [], log = [], history = [] }) {
    this.#said.lines = [...transcript];
    this.#log.restore(log);
    this.#network.remember(history);
    this.#language = this.#said.language;
  }

  // --- Beside the conversation ------------------------------------------------------------------

  /** One call to the AI beside the conversation: see askAside() in aside.js. Comes to null without an AI, too. */
  async aside(question) {
    const turn = this.#turn;
    if (isStopped(turn)) throw new DOMException("This message is over", "AbortError");
    if (this.mode === "none") return null;
    return askAside(question, { network: this.#network, model: this.keys.current?.model, turn });
  }

  /**
   * Puts into the log what the page itself asks another website, by code, once the visitor has said yes. What came
   * back goes into the `reply` of the entry that this returns, as { text, shown }, and what went wrong into `failed`.
   */
  notes(site, request) {
    const bridge = this.#sites.bridgeOf(site);
    return this.#sites.note(site, request, { byCode: "alone", ...(bridge && { from: bridgeAt(bridge.address) }) });
  }

  /**
   * Who pays for the AI that is on, which one it is, and what this visit has taken from it so far, in the
   * language with this code. With `left` it also says how much of the day's share everybody has left, and
   * asks our relay for that. When it is the answer to a message it waits for the listener, whose reply counts, too.
   * `now` is for whoever can't wait for that, such as the settings, which show it at any time.
   */
  async aboutTheAi(code = this.language?.code, { left = false, now = false } = {}) {
    if (!now) await this.#help.wait();
    const own = this.keys.current,
      share = this.#share,
      isOurs = !own && (this.mode === "free" || share.isUsedUp);
    const ai = own ? { model: own.model, by: own } : isOurs && { model: this.#network.model, by: null };
    const [{ sayWhichAi }, percent] = await Promise.all([
      import("./which-ai.js"),
      isOurs && (left || share.isUsedUp) ? share.left(this.manifest?.llm_router.base_url) : null,
    ]);
    return sayWhichAi(code, { ai, log: this.log, left: percent });
  }
}
