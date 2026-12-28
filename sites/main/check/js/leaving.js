// Writes down everything that leaves this page, from the moment it starts.
//
// Two recorders work side by side. The browser itself reports every file that is loaded for this
// page, whoever asked for it, and what stands behind a "?" in its address counts as words. And at
// each way our scripts have of sending words, those words are noted before they go.

export class Leaving {
  #entries = [];
  #port = "";

  /** :param onEntry: called after each new entry */
  constructor({ onEntry = () => {} } = {}) {
    const note = (address, words, time = performance.now()) => {
      const { host, href } = new URL(address, location.href);
      const text =
        words === undefined || words === null ? null : typeof words === "string" ? words : JSON.stringify(words);
      this.#entries.push({ time, host, address: href, words: text });
      onEntry();
    };
    // The browser reports a file when it is here. On a slow line that is long after the page has asked for it.
    new PerformanceObserver((list) =>
      list.getEntries().forEach(({ name, startTime }) => note(name, new URL(name).search || null, startTime)),
    ).observe({ type: "resource", buffered: true });

    const addresses = new WeakMap();
    listenIn(globalThis, "fetch", (_, address, { body } = {}) => note(address.url ?? address, body));
    listenIn(XMLHttpRequest.prototype, "open", (request, method, address) => addresses.set(request, address));
    listenIn(XMLHttpRequest.prototype, "send", (request, body) => note(addresses.get(request), body));
    listenIn(Navigator.prototype, "sendBeacon", (_, address, body) => note(address, body));
    listenIn(WebSocket.prototype, "send", (socket, words) => note(socket.url, words));
    listenIn(MessagePort.prototype, "postMessage", (_, words) => note(this.#port, words));
  }

  /** A message to a page in a hidden frame has no address of its own, so whoever opens one gives it here. */
  portsLeadTo(address) {
    this.#port = address;
  }

  /** What left since then, one entry for each website: [{ host, files: [address], words: [text] }]. */
  since(time) {
    const left = this.#entries.filter((entry) => entry.time >= time);
    return [...new Set(left.map(({ host }) => host))].map((host) => {
      const entries = left.filter((entry) => entry.host === host);
      return {
        host,
        files: [...new Set(entries.map(({ address }) => address))],
        words: entries.map(({ words }) => words).filter((words) => words !== null),
      };
    });
  }
}

/** Has `hear` listen to every call of a function, before the call goes ahead as always. */
function listenIn(owner, name, hear) {
  const original = owner[name];
  owner[name] = function (...given) {
    hear(this, ...given);
    return original.apply(this, given);
  };
}
