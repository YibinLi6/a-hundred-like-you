// Asks CiteGuard, another team's website, whether the studies behind our cards have been withdrawn. Code asks and code
// answers, so it works without an AI, too. Nothing of that website is loaded before somebody has said yes to
// it: with a button, or to an offer of the guide that names it. What goes out are the numbers of the studies, their DOIs,
// and "Who did what" shows each of them.

/** What the log says of a site without an answer, as for all others. */
const NO_ANSWER = "The site did not answer.",
  STOPPED = "It was stopped before it had answered.";

export function citeGuard(page) {
  const { visit } = page;
  const silent = new Set(); // the links of the studies that it gave no answer about when it was asked last
  /** Whether the number of the study with this link has gone out. The log knows it over a reload, too. */
  const isSent = (url) => page.voice.agents.log.some(({ studies }) => studies?.includes(url));
  const listeners = new Set();
  let round = null, // a promise, as long as it looks something up
    owed = 0; // how many rounds that nobody has pressed a button for wait until it is through with another
  // What it is looking up: { studies, byItself, doi, done, said }. byItself is true when nobody has pressed a button for it.
  // Then come the number that is out, how many it is through with, and what it said, by link.
  let now = null;
  const changed = () => listeners.forEach((listener) => listener());

  async function look(studies, { signal, byItself = false } = {}) {
    now = { studies, byItself, doi: null, done: 0, said: new Map() };
    changed();
    const { agents, asked } = page.voice;
    let entry = null,
      found = new Map(),
      links = new Map(); // DOI > link
    try {
      const partners = await page.partners(),
        desks = [...new Set(studies.map(({ desk }) => desk))];
      const [{ linesOf, lookUp }, one, ...lists] = await Promise.all([
        import("../../agents/withdrawn.js"),
        partners.citeGuard(),
        ...desks.map((desk) => partners.studies(desk)),
      ]);
      const numbers = Object.assign({}, ...lists),
        { site } = one;
      links = new Map(studies.map(({ url }) => [numbers[url], url]));
      found = await lookUp([...links.keys()], {
        address: site.url,
        label: site.name,
        signal,
        onSend(doi) {
          // the log has what has gone out so far, and nothing that has not
          if (entry) entry.what += `, ${doi}`;
          else entry = Object.assign(agents.notes(site, doi), { studies: [] });
          entry.size = entry.what.length;
          entry.studies.push(links.get(doi));
          asked.update();
          now.doi = doi;
          changed();
        },
        onAnswer(doi, said) {
          now.done += 1;
          if (said) now.said.set(links.get(doi), said);
          changed();
        },
      });
      if (entry && found.size > 0) entry.reply = { text: linesOf(found), shown: [] };
    } catch {
      /* without our own lists nobody can be asked, and that is the same to the visitor */
    }
    const isStopped = signal?.aborted; // then nobody was silent, and what has no answer yet is open again
    for (const { url } of studies) silent[isStopped ? "delete" : "add"](url);
    for (const doi of found.keys()) silent.delete(links.get(doi));
    if (entry && !entry.reply) entry.failed = isStopped ? STOPPED : NO_ANSWER;
    asked.update();
    now = null;
    visit.learnOf([...found].map(([doi, said]) => [links.get(doi), said]));
    changed();
  }

  return {
    /** Asks about those of some studies, as studiesBehind() has them, that nobody has looked up yet. It never fails. One round after the other: while it is out for others, this waits. With `signal` the visitor stops it. */
    async ask(studies, options) {
      const mine = options?.byItself ? 1 : 0;
      owed += mine;
      while (round) await round;
      owed -= mine;
      const open = studies.filter(({ url }) => !visit.saidOf(url));
      if (open.length === 0 || options?.signal?.aborted) return changed();
      round = look(open, options).finally(() => {
        round = null;
      });
      await round;
    },
    get now() {
      return now;
    },
    /** Whether it goes on by itself after this round. */
    get goesOn() {
      return owed > 0;
    },
    /** The numbers of how many of these studies it has got, those that it is about to get included. */
    sentOf: (studies) =>
      studies.filter(({ url }) => isSent(url) || visit.saidOf(url) || now?.studies.some((one) => one.url === url))
        .length,
    /** Whether it was asked about one of these studies and gave no answer. That says nothing about the study. */
    isSilentOn: (studies) => studies.some(({ url }) => silent.has(url)),
    /** Calls `listener` whenever one more study has been looked up, and when it begins and ends. Returns a function that ends that. */
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
