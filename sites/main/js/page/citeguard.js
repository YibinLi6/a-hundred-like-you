// Asks CiteGuard, another team's website, whether the studies behind our cards have been withdrawn. Code asks and code
// answers, so it works without an AI, too. Nothing of that website is loaded before somebody has tapped for it. What
// goes out are the numbers of the studies, their DOIs, and "Who was asked" shows each of them.

/** What the log says of a site without an answer, as for all others. */
const NO_ANSWER = "The site did not answer.";

/** One line of our own for each study, for the log: "10.2522/ptj.20070374: not withdrawn". */
const lineOf = ([doi, { isWithdrawn, isHalf, bad, works }]) => `${doi}: ${isWithdrawn ? "withdrawn" : "not withdrawn"}${bad > 0 ? `, but ${bad} of the ${works} works that it cites` : ""}${isHalf ? ", by one of two registers" : ""}.`;

export function citeGuard(page) {
  const { visit } = page;
  const silent = new Set(); // the links of the studies that it gave no answer about when it was asked last
  const listeners = new Set();
  let round = null; // a promise, as long as it looks something up
  let now = null; // what it is looking up: { studies, doi, done, said }: the number that is out, how many it is through with, and what it said, by link
  const changed = () => listeners.forEach((listener) => listener());

  async function look(studies) {
    now = { studies, doi: null, done: 0, said: new Map() };
    changed();
    const { agents, asked } = page.voice;
    let entry = null, found = new Map(), links = new Map(); // DOI > link
    try {
      const partners = await page.partners(), desks = [...new Set(studies.map(({ desk }) => desk))];
      const [{ lookUp }, one, ...lists] = await Promise.all([import("../../agents/withdrawn.js"), partners.citeGuard(), ...desks.map((desk) => partners.studies(desk))]);
      const numbers = Object.assign({}, ...lists), { site } = one;
      links = new Map(studies.map(({ url }) => [numbers[url], url]));
      found = await lookUp([...links.keys()], {
        address: site.url, label: site.name,
        onSend(doi) { // the log has what has gone out so far, and nothing that has not
          if (entry) entry.what += `, ${doi}`;
          else entry = agents.notes(site, doi);
          entry.size = entry.what.length;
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
    } catch { /* without our own lists nobody can be asked, and that is the same to the visitor */ }
    for (const { url } of studies) silent.add(url);
    for (const doi of found.keys()) silent.delete(links.get(doi));
    if (entry) Object.assign(entry, found.size > 0 ? { reply: { text: [...found].map(lineOf).join(" "), shown: [] } } : { failed: NO_ANSWER });
    asked.update();
    now = null;
    visit.learnOf([...found].map(([doi, said]) => [links.get(doi), said]));
    changed();
  }

  return {
    /** Asks about those of some studies, as studiesBehind() has them, that nobody has looked up yet. It never fails. One round after the other: while it is out for others, this waits. */
    async ask(studies) {
      while (round) await round;
      const open = studies.filter(({ url }) => !visit.saidOf(url));
      if (open.length === 0) return;
      round = look(open).finally(() => { round = null; });
      await round;
    },
    get now() {
      return now;
    },
    /** Whether it was asked about one of these studies and gave no answer. That says nothing about the study. */
    isSilentOn: (studies) => studies.some(({ url }) => silent.has(url)),
    /** Calls `listener` whenever one more study has been looked up, and when it begins and ends. Returns a function that ends that. */
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
