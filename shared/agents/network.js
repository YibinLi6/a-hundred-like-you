// The agents of one site, loaded into the official runtime for the AI that is on. When the visitor sets up another AI
// they are loaded anew, and what was said so far stays.

import { joined } from "./caption.js";
import { plainFailure, PlainFailure } from "./errors.js";
import { offerActions } from "./page-actions.js";

const TIME_TO_LOAD = 8_000; // milliseconds, when somebody writes before they are here

export class Network {
  /** The site's agent-manifest.json, once it is here. */
  manifest = null;
  #site;
  #tell;
  #runtime = null;
  #engine = null;
  #opening = null;
  #history = []; // from before a reload, until there is an engine to keep it

  /**
   * site.base, site.actions   as in site-options.js
   * site.keys                 the AI settings: see setup.js
   * site.pageFor(setup)       what SiteEngine needs from the page with this AI
   * tell.opened()             they are here
   * tell.failed(failure)      they are not. The next message tries again
   * tell.wrote(text)          an agent has written this just now
   * tell.trace(event)         what the runtime does, step by step
   */
  constructor(site, tell) {
    this.#site = site;
    this.#tell = tell;
  }

  /** Loads them for the AI that is set up now, whatever was here before. Comes to the engine. */
  open() {
    this.#start();
    return this.opened();
  }

  /**
   * Comes to the engine with the newest setup. Another one may come while this one still loads, such as when somebody
   * sends a message before the page has started.
   */
  async opened() {
    let opening;
    do {
      opening = this.#opening ?? this.#start();
      await opening.catch((failure) => {
        if (!this.#opening) throw failure;
      });
    } while (this.#opening !== opening);
    return this.#engine;
  }

  /**
   * Whether there is an AI stands in the site's manifest. If that did not come with the page, this asks for it once more,
   * or waits for it a little longer: nobody hears that no AI is set up only because their line is slow.
   */
  async toBeHere() {
    const late = new Promise((_, reject) => {
      setTimeout(() => reject(new PlainFailure("relay-unreachable")), TIME_TO_LOAD);
    });
    await Promise.race([this.opened(), late]);
  }

  #start() {
    const opening = this.#load(() => this.#opening === opening).catch((error) => {
      const failure = plainFailure(error);
      if (this.#opening === opening) {
        this.#opening = null; // the next message tries again
        this.#tell.failed(failure);
      }
      throw failure;
    });
    this.#opening = opening;
    return opening;
  }

  async #load(isNewest) {
    const { base, actions, keys, pageFor } = this.#site;
    this.#runtime ??= await Promise.all([import("./engine.js"), import("../runtime/trace.js")]);
    const [{ SiteEngine }, { TraceBus }] = this.#runtime;
    const { key = "", router = "", model = "" } = keys.secret() || {};
    const trace = new TraceBus();
    trace.addEventListener("event", ({ detail }) => this.#tell.trace(detail));
    const engine = new SiteEngine(
      { originUrl: base, trace, byokKey: key, routerOverride: router, modelOverride: model },
      pageFor(keys.current),
    );
    engine.history = this.history;
    engine.onAnswerDelta = (text) => this.#tell.wrote(text);
    offerActions(actions);
    await engine.loadTop();
    // Only the last setup counts when the visitor changed it twice in a row.
    if (!isNewest()) return;
    this.#engine = engine;
    this.manifest = engine.top.manifest;
    this.#tell.opened();
  }

  /** The model that the network names, for whoever has not chosen another one. */
  get model() {
    return this.#engine?.top.network.config.llm_config?.model_name;
  }

  // --- What the agents remember -------------------------------------------------------------

  /** The last messages and answers, as the agents read them with the next message. */
  get history() {
    return this.#engine?.history || this.#history;
  }

  /** Puts back what was kept over a reload. Call it before they are loaded. */
  remember(history) {
    this.#history = [...history];
  }

  /** No AI reads these words again with the next message, nor what the guide has said to them: they were stopped, or they are about wanting to die, and that is for people. */
  forget(words) {
    const { history = [] } = this.#engine ?? {},
      at = history.findLastIndex(
        ({ role, content }) => role === "user" && cut(content, REMEMBERED_LENGTH) === cut(words, REMEMBERED_LENGTH),
      );
    if (at >= 0) history.splice(at, 2);
  }

  forgetAll() {
    this.#engine?.resetHistory();
    this.#history = [];
  }
}

const REMEMBERED_MESSAGES = 6;
const REMEMBERED_LENGTH = 600;
const cut = (text, most) => (text.length > most ? `${text.slice(0, most)}…` : text);

/** Only the end of a long conversation goes out with the next message. */
export const theEndOf = (history) =>
  history
    .slice(-REMEMBERED_MESSAGES)
    .map((message) => ({ ...message, content: cut(message.content, REMEMBERED_LENGTH) }));

/**
 * What our agents read next time of a message for which somebody else's website was asked: that it was, and not what it
 * said. `told` is what the visitor has been told in that turn.
 */
export function withoutStrangers(history, told) {
  if (!told.some(({ isTheirs }) => isTheirs)) return history;
  const content = joined(told.map(({ text, lead = "", isTheirs }) => (isTheirs ? `${lead} …`.trim() : text)));
  return [...history.slice(0, -1), { ...history.at(-1), content }];
}
