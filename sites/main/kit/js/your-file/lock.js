// The proof that nothing leaves. As soon as somebody opens a file, the page tells the browser to refuse
// every request it makes from then on. A page can add such a rule to itself but can't take it back,
// not even by removing the tag again. Only loading the page anew lifts it.
//
// The rule does not cover everything a page could do: it could still move to another address, look up
// a name, or open a direct line to another browser (WebRTC). So the page also says how to be surer: go
// offline first. All of this works without a network.

const RULE = "default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'";
const PATIENCE = 1500; // how long to wait for the browser's refusal, in milliseconds

export class Lock {
  isClosed = false;
  /** What the browser refused since the lock closed: a list of { address, rule }. */
  refused = [];
  #loaded = []; // addresses the browser loaded, or was about to load when it refused
  #followed = []; // addresses of links the visitor followed
  #changed;
  #fonts;

  /** :param changed: called whenever there is something new to show */
  constructor(changed) {
    this.#changed = changed;
  }

  /** The addresses that were asked for all the same since the lock closed. */
  get wentOut() {
    const refused = new Set(this.refused.map(({ address }) => address));
    return [...this.#loaded.filter((address) => !refused.has(address)), ...this.#followed];
  }

  /**
   * Fetches every font the page knows. In Chrome, fonts named in a stylesheet that is already here slip
   * past the rule, and the letters in a file decide which of them are wanted. Our server would then
   * learn that a file holds Cyrillic letters, say. So all of them come first, whatever is in the file.
   */
  prepare() {
    return (this.#fonts ??= Promise.allSettled([...document.fonts].map((font) => font.load())));
  }

  /** Closes the lock and makes sure that it holds. Returns whether it does. */
  async close() {
    if (this.isClosed) return this.refused.length > 0;
    await this.prepare();
    this.isClosed = true;
    this.#watch(performance.now());
    const rule = document.createElement("meta");
    rule.httpEquiv = "Content-Security-Policy";
    rule.content = RULE;
    document.head.append(rule);
    return this.tryToSend();
  }

  /** :param closed: when the lock closed. What was under way by then knows nothing of the file. */
  #watch(closed) {
    document.addEventListener("securitypolicyviolation", ({ blockedURI, effectiveDirective }) => {
      this.refused.push({ address: blockedURI, rule: effectiveDirective });
      this.#changed();
    });
    new PerformanceObserver((list) => {
      this.#loaded.push(
        ...list
          .getEntries()
          .filter(({ startTime }) => startTime >= closed)
          .map(({ name }) => name),
      );
      this.#changed();
    }).observe({ type: "resource" });
    for (const kind of ["click", "auxclick"]) document.addEventListener(kind, (event) => this.#noteLink(event));
  }

  /** The rule binds the page, not its visitor. A link they follow does load something, so it is on the list. */
  #noteLink({ target, button }) {
    const link = target.closest?.("a[href]"),
      RIGHT = 2;
    if (!link || button === RIGHT || link.protocol === "blob:" || withoutPlace(link) === withoutPlace(location)) return;
    this.#followed.push(link.href);
    this.#changed();
  }

  /**
   * Lets the page try to send the word "hello" to its own server. Never the visitor's file, in case a
   * browser does not know the rule. Returns whether the browser refused.
   */
  async tryToSend() {
    const before = this.refused.length;
    const refusal = new Promise((resolve) => {
      document.addEventListener("securitypolicyviolation", () => resolve(true), { once: true });
      setTimeout(() => resolve(this.refused.length > before), PATIENCE);
    });
    fetch(location.pathname, { method: "POST", body: "hello" }).catch(() => {}); // the refusal arrives as an event
    return refusal;
  }
}

/** An address without the place on the page, such as "#life". */
const withoutPlace = ({ href }) => href.split("#")[0];
